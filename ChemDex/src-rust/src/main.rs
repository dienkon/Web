#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod server;

use std::{
  env,
  fs::{self, OpenOptions},
  io::{Cursor, Write},
  os::windows::process::CommandExt,
  path::{Path, PathBuf},
  process::{Command, Stdio},
  sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
  },
  thread,
  time::{Duration, Instant},
};

use serde_json::json;
use tao::{
  dpi::LogicalSize,
  event::{Event, StartCause, WindowEvent},
  event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy},
  platform::windows::WindowExtWindows,
  window::{Fullscreen, Icon, WindowBuilder},
};
use windows::{
  Win32::{
    Foundation::{ERROR_ALREADY_EXISTS, GetLastError, HWND},
    System::{
      ProcessStatus::{GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS},
      Threading::{CreateMutexW, GetCurrentProcess},
    },
    UI::WindowsAndMessaging::{
      FindWindowW, IDYES, IsIconic, MB_ICONERROR, MB_ICONINFORMATION, MB_OK, MB_YESNO, MessageBoxW,
      SW_RESTORE, SetForegroundWindow, ShowWindow,
    },
  },
  core::{HSTRING, PCWSTR, PWSTR, w},
};
use winreg::{
  RegKey,
  enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE},
};
use wry::{
  NewWindowResponse, PageLoadEvent, WebContext, WebViewBuilder, WebViewBuilderExtWindows,
};

use crate::server::{AssetStore, LocalHttpServer};

const APP_TITLE: &str = "ChemDex — Bảng Tuần Hoàn & Phòng Thí Nghiệm 3D Ngoại Tuyến";
const APP_VERSION: &str = "2.0.0";
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const WEBVIEW2_CLIENT_GUID: &str = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
const WEBVIEW2_BOOTSTRAPPER_URL: &str = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
const ICON_ICO: &[u8] = include_bytes!("../../assets/icon/chemdex.ico");

#[derive(Debug)]
enum UserEvent {
  PageLoaded(String),
  ToggleFullscreen,
  SmokeReport(Result<String, String>),
}

#[link(name = "dwmapi")]
unsafe extern "system" {
  fn DwmSetWindowAttribute(
    hwnd: isize,
    dw_attribute: u32,
    pv_attribute: *const std::ffi::c_void,
    cb_attribute: u32,
  ) -> i32;
}

fn apply_dark_titlebar(hwnd: isize) {
  const DWMWA_USE_IMMERSIVE_DARK_MODE_PRE20H1: u32 = 19;
  const DWMWA_USE_IMMERSIVE_DARK_MODE: u32 = 20;
  const DWMWA_CAPTION_COLOR: u32 = 35;
  let dark: i32 = 1;
  // Slate-900 (#0f172a) in COLORREF (0x00BBGGRR)
  let caption: u32 = 0x002a_170f;
  unsafe {
    let hr = DwmSetWindowAttribute(
      hwnd,
      DWMWA_USE_IMMERSIVE_DARK_MODE,
      (&dark as *const i32).cast(),
      std::mem::size_of::<i32>() as u32,
    );
    if hr < 0 {
      let _ = DwmSetWindowAttribute(
        hwnd,
        DWMWA_USE_IMMERSIVE_DARK_MODE_PRE20H1,
        (&dark as *const i32).cast(),
        std::mem::size_of::<i32>() as u32,
      );
    }
    let _ = DwmSetWindowAttribute(
      hwnd,
      DWMWA_CAPTION_COLOR,
      (&caption as *const u32).cast(),
      std::mem::size_of::<u32>() as u32,
    );
  }
}

fn resolve_profile_dir() -> PathBuf {
  if let Ok(custom) = env::var("CHEMDEX_PROFILE_DIR") {
    let p = PathBuf::from(custom);
    if p.is_absolute() {
      return p;
    }
    return env::current_dir().unwrap_or_default().join(p);
  }
  dirs::data_local_dir()
    .or_else(dirs::data_dir)
    .unwrap_or_else(|| PathBuf::from("."))
    .join("ChemDex")
}

fn log_line(profile_dir: &Path, msg: &str) {
  let _ = fs::create_dir_all(profile_dir);
  if let Ok(mut f) = OpenOptions::new()
    .create(true)
    .append(true)
    .open(profile_dir.join("chemdex-desktop.log"))
  {
    let _ = writeln!(f, "{msg}");
  }
}

fn show_error(msg: &str) {
  let body = HSTRING::from(msg);
  unsafe {
    MessageBoxW(
      Some(HWND::default()),
      PCWSTR(body.as_ptr()),
      w!("ChemDex — Lỗi khởi động"),
      MB_ICONERROR | MB_OK,
    );
  }
}

fn load_window_icon() -> Option<Icon> {
  // Parse embedded PNG-compressed ICO frames and pick the crispest 64x64 or 48x48 frame
  if ICON_ICO.len() < 22 || ICON_ICO[0..4] != [0, 0, 1, 0] {
    return None;
  }
  let count = u16::from_le_bytes([ICON_ICO[4], ICON_ICO[5]]) as usize;
  let mut best_slice: Option<&[u8]> = None;
  let mut best_dim: usize = 0;
  for i in 0..count {
    let base = 6 + i * 16;
    if base + 16 > ICON_ICO.len() {
      break;
    }
    let w = if ICON_ICO[base] == 0 {
      256
    } else {
      ICON_ICO[base] as usize
    };
    let size = u32::from_le_bytes(ICON_ICO[base + 8..base + 12].try_into().ok()?) as usize;
    let off = u32::from_le_bytes(ICON_ICO[base + 12..base + 16].try_into().ok()?) as usize;
    if off + size <= ICON_ICO.len() && ICON_ICO[off..].starts_with(b"\x89PNG\r\n\x1a\n") {
      if w >= best_dim && w <= 256 {
        best_dim = w;
        best_slice = Some(&ICON_ICO[off..off + size]);
      }
    }
  }
  let png_bytes = best_slice?;
  let mut decoder = png::Decoder::new(Cursor::new(png_bytes));
  decoder.set_transformations(png::Transformations::EXPAND | png::Transformations::ALPHA);
  let mut reader = decoder.read_info().ok()?;
  let mut buf = vec![0u8; reader.output_buffer_size()?];
  let info = reader.next_frame(&mut buf).ok()?;
  buf.truncate(info.buffer_size());
  Icon::from_rgba(buf, info.width, info.height).ok()
}

fn detect_webview2_version() -> Option<String> {
  let mut versioninfo = PWSTR::null();
  if unsafe {
    webview2_com::Microsoft::Web::WebView2::Win32::GetAvailableCoreWebView2BrowserVersionString(
      PCWSTR::null(),
      &mut versioninfo,
    )
  }
  .is_ok()
  {
    let v = webview2_com::take_pwstr(versioninfo);
    let trimmed = v.trim().to_string();
    if !trimmed.is_empty() && trimmed != "0.0.0.0" {
      return Some(trimmed);
    }
  }
  for (root, sub) in [
    (
      HKEY_LOCAL_MACHINE,
      format!("SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_CLIENT_GUID}"),
    ),
    (
      HKEY_LOCAL_MACHINE,
      format!("SOFTWARE\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_CLIENT_GUID}"),
    ),
    (
      HKEY_CURRENT_USER,
      format!("Software\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_CLIENT_GUID}"),
    ),
  ] {
    if let Ok(key) = RegKey::predef(root).open_subkey(&sub) {
      if let Ok(pv) = key.get_value::<String, _>("pv") {
        let t = pv.trim().to_string();
        if !t.is_empty() && t != "0.0.0.0" {
          return Some(t);
        }
      }
    }
  }
  None
}

fn ensure_webview2_ready(is_smoke: bool) -> bool {
  if detect_webview2_version().is_some() {
    return true;
  }
  if is_smoke {
    return false;
  }
  let prompt = HSTRING::from(
    "Máy tính chưa cài đặt Microsoft Edge WebView2 Runtime (thành phần nền để chạy giao diện 3D ChemDex).\n\n\
     Bạn có muốn tự động tải và cài đặt WebView2 Runtime chính hãng từ Microsoft ngay bây giờ không?",
  );
  let ans = unsafe {
    MessageBoxW(
      Some(HWND::default()),
      PCWSTR(prompt.as_ptr()),
      w!("ChemDex — Cài đặt WebView2 Runtime"),
      MB_ICONINFORMATION | MB_YESNO,
    )
  };
  if ans != IDYES {
    return false;
  }
  let bootstrapper = env::temp_dir().join("MicrosoftEdgeWebview2Setup.exe");
  let dl_ok = Command::new("curl.exe")
    .creation_flags(CREATE_NO_WINDOW)
    .stdin(Stdio::null())
    .stdout(Stdio::null())
    .stderr(Stdio::null())
    .args([
      "-fsSL",
      "--connect-timeout",
      "15",
      "--max-time",
      "90",
      "-o",
      bootstrapper.to_str().unwrap_or(""),
      WEBVIEW2_BOOTSTRAPPER_URL,
    ])
    .status()
    .map(|s| s.success())
    .unwrap_or(false);
  if dl_ok && bootstrapper.is_file() {
    let _ = Command::new(&bootstrapper).arg("/install").status();
    let _ = fs::remove_file(&bootstrapper);
    if detect_webview2_version().is_some() {
      return true;
    }
  }
  show_error(&format!(
    "Không thể tự động cài WebView2 Runtime.\nVui lòng tải tại:\n{WEBVIEW2_BOOTSTRAPPER_URL}"
  ));
  false
}

fn acquire_single_instance(is_smoke: bool) -> bool {
  if is_smoke {
    return true;
  }
  let name = HSTRING::from("Local\\ChemDexDesktopAppSingletonV2");
  unsafe {
    let handle = CreateMutexW(None, false, PCWSTR(name.as_ptr()));
    if handle.is_ok() && GetLastError() == ERROR_ALREADY_EXISTS {
      let title = HSTRING::from(APP_TITLE);
      if let Ok(hwnd) = FindWindowW(PCWSTR::null(), PCWSTR(title.as_ptr())) {
        if !hwnd.0.is_null() {
          if IsIconic(hwnd).as_bool() {
            let _ = ShowWindow(hwnd, SW_RESTORE);
          }
          let _ = SetForegroundWindow(hwnd);
        }
      }
      return false;
    }
  }
  true
}

fn process_working_set_mb() -> f64 {
  unsafe {
    let mut pmc = PROCESS_MEMORY_COUNTERS::default();
    let sz = std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32;
    if GetProcessMemoryInfo(GetCurrentProcess(), &mut pmc, sz).is_ok() {
      return (pmc.WorkingSetSize as f64) / (1024.0 * 1024.0);
    }
  }
  0.0
}

fn build_init_script(is_smoke: bool) -> String {
  let mut script = String::from(
    r#"
(function() {
  window.__CHEMDEX_OFFLINE__ = true;
  window.__CHEMDEX_DESKTOP__ = true;
  window.__CHEMDEX_NATIVE_ENGINE__ = 'rust-webview2';
  // Keyboard shortcuts: F11 toggles fullscreen cleanly
  window.addEventListener('keydown', function(e) {
    if (e.key === 'F11') {
      e.preventDefault();
      if (window.ipc && typeof window.ipc.postMessage === 'function') {
        window.ipc.postMessage(JSON.stringify({ type: 'toggle_fullscreen' }));
      }
    }
  }, true);
})();
"#,
  );

  if is_smoke {
    script.push_str(
      r#"
(function() {
  var path = window.location.pathname || '/';
  function send(payload) {
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ type: 'smoke_step', payload: payload }));
    }
  }
  window.addEventListener('load', function() {
    if (path === '/' || path === '/index.html' || path === '/nguyen-to.html') {
      setTimeout(function() {
        var elements = document.querySelectorAll('.element-card, [data-atomic-number], .periodic-cell, [data-symbol]').length;
        var prior = localStorage.getItem('chemdex:desktop:smoke') === 'saved';
        localStorage.setItem('chemdex:desktop:smoke', 'saved');
        sessionStorage.removeItem('chemdex:smoke:ph');
        send({
          stage: 'home',
          restored: prior,
          origin: location.origin,
          title: document.title,
          offlineFlag: !!window.__CHEMDEX_OFFLINE__,
          bodyTextLen: (document.body && document.body.innerText || '').length,
          elementNodes: elements
        });
        window.location.href = '/tien-ich/hoa-ly/tinh-ph/';
      }, 900);
    } else if (path.indexOf('/tien-ich/hoa-ly/tinh-ph/') === 0) {
      var attempts = 0;
      var poll = setInterval(function() {
        var input = document.querySelector('#ph-strong-c');
        var calculate = document.querySelector('#strong button[data-action]');
        var output = document.querySelector('#res-strong');
        if (input && calculate && output) {
          input.value = '0.01';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          calculate.click();
          if (output.textContent.includes('2.000')) {
            sessionStorage.setItem('chemdex:smoke:ph', 'passed');
          }
        }
        if (sessionStorage.getItem('chemdex:smoke:ph') || ++attempts >= 20) {
          clearInterval(poll);
          window.location.href = '/lab-3d/';
        }
      }, 200);
    } else if (path.indexOf('/lab-3d') === 0) {
      var tries = 0;
      var timer = setInterval(function() {
        tries++;
        var canvas = document.querySelector('canvas[data-engine^="three.js"]');
        var gl = canvas && canvas.getContext('webgl2');
        var hasCanvas = !!(gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 &&
          gl.drawingBufferHeight > 0 && canvas.clientWidth > 0 && canvas.clientHeight > 0);
        if (hasCanvas || tries >= 64) {
          clearInterval(timer);
          send({
            stage: 'lab3d',
            phPassed: sessionStorage.getItem('chemdex:smoke:ph') === 'passed',
            storagePassed: localStorage.getItem('chemdex:desktop:smoke') === 'saved',
            title: document.title,
            hasCanvas: hasCanvas,
            renderer: canvas && canvas.getAttribute('data-engine'),
            webgl2: !!gl && !gl.isContextLost(),
            canvasWidth: canvas ? canvas.width : 0,
            canvasHeight: canvas ? canvas.height : 0,
            offlineFlag: !!window.__CHEMDEX_OFFLINE__
          });
        }
      }, 250);
    }
  });
})();
"#,
    );
  }
  script
}

fn main() {
  let start_time = Instant::now();
  let args: Vec<String> = env::args().collect();
  let smoke_report_path: Option<PathBuf> = args
    .windows(2)
    .find(|w| w[0] == "--smoke-test")
    .map(|w| PathBuf::from(&w[1]));
  let is_smoke = smoke_report_path.is_some();
  let initial_route = args
    .windows(2)
    .find(|w| w[0] == "--route")
    .map(|w| w[1].clone())
    .unwrap_or_else(|| "/".to_string());

  let profile_dir = resolve_profile_dir();
  let _ = fs::create_dir_all(&profile_dir);

  if !ensure_webview2_ready(is_smoke) {
    std::process::exit(1);
  }
  if !acquire_single_instance(is_smoke) {
    return;
  }

  let store = match AssetStore::open_auto() {
    Ok(s) => Arc::new(s),
    Err(e) => {
      log_line(&profile_dir, &format!("AssetStore error: {e}"));
      if !is_smoke {
        show_error(&e);
      }
      std::process::exit(2);
    }
  };
  let asset_count = store.file_count();

  let http_server = match LocalHttpServer::start(Arc::clone(&store)) {
    Ok(s) => s,
    Err(e) => {
      log_line(&profile_dir, &format!("HTTP server error: {e}"));
      if !is_smoke {
        show_error(&format!("Không khởi động được máy chủ ngoại tuyến nội bộ: {e}"));
      }
      std::process::exit(3);
    }
  };
  let start_url = format!("{}{}", http_server.base_url(), initial_route);

  let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
  let proxy: EventLoopProxy<UserEvent> = event_loop.create_proxy();

  let window = match WindowBuilder::new()
    .with_title(APP_TITLE)
    .with_inner_size(LogicalSize::new(1380.0, 880.0))
    .with_min_inner_size(LogicalSize::new(760.0, 520.0))
    .with_window_icon(load_window_icon())
    .with_visible(!is_smoke)
    .build(&event_loop)
  {
    Ok(w) => w,
    Err(e) => {
      log_line(&profile_dir, &format!("Window build error: {e}"));
      if !is_smoke {
        show_error(&format!("Không thể tạo cửa sổ ứng dụng ChemDex: {e}"));
      }
      std::process::exit(4);
    }
  };

  apply_dark_titlebar(window.hwnd());

  let wv2_dir = profile_dir.join("WebView2");
  let _ = fs::create_dir_all(&wv2_dir);
  let mut web_context = WebContext::new(Some(wv2_dir));

  let browser_args = concat!(
    "--enable-gpu-rasterization ",
    "--ignore-gpu-blocklist ",
    "--enable-webgl ",
    "--enable-unsafe-swiftshader ",
    "--disable-background-networking ",
    "--disable-component-update ",
    "--disable-sync ",
    "--disable-domain-reliability ",
    "--no-default-browser-check ",
    "--disk-cache-size=33554432 ",
    "--disable-features=msWebOOUI,msPdfOOUI,TranslateUI,OptimizationHints,MediaRouter"
  );

  let init_script = build_init_script(is_smoke);
  let ipc_proxy = proxy.clone();
  let smoke_home_seen = Arc::new(AtomicBool::new(false));
  let smoke_home_data = Arc::new(parking_lot::Mutex::new(serde_json::Value::Null));
  let smoke_done = Arc::new(AtomicBool::new(false));

  let ipc_home_seen = Arc::clone(&smoke_home_seen);
  let ipc_home_data = Arc::clone(&smoke_home_data);
  let ipc_done = Arc::clone(&smoke_done);
  let load_proxy = proxy.clone();

  let _webview = match WebViewBuilder::new_with_web_context(&mut web_context)
    .with_additional_browser_args(browser_args)
    .with_initialization_script(&init_script)
    .with_url(&start_url)
    .with_devtools(cfg!(debug_assertions))
    .with_new_window_req_handler(|url, _features| {
      if url.starts_with("http://127.0.0.1:") {
        NewWindowResponse::Allow
      } else {
        NewWindowResponse::Deny
      }
    })
    .with_on_page_load_handler(move |ev, url| {
      if let PageLoadEvent::Finished = ev {
        let _ = load_proxy.send_event(UserEvent::PageLoaded(url));
      }
    })
    .with_ipc_handler(move |req| {
      let body = req.body();
      if let Ok(val) = serde_json::from_str::<serde_json::Value>(body) {
        let kind = val.get("type").and_then(|v| v.as_str()).unwrap_or("");
        if kind == "toggle_fullscreen" {
          let _ = ipc_proxy.send_event(UserEvent::ToggleFullscreen);
        } else if is_smoke && kind == "smoke_step" && !ipc_done.load(Ordering::Relaxed) {
          let payload = val.get("payload").cloned().unwrap_or(serde_json::Value::Null);
          let stage = payload.get("stage").and_then(|v| v.as_str()).unwrap_or("");
          if stage == "home" {
            ipc_home_seen.store(true, Ordering::Relaxed);
            *ipc_home_data.lock() = payload;
          } else if stage == "lab3d" {
            ipc_done.store(true, Ordering::Relaxed);
            let home_val = ipc_home_data.lock().clone();
            let has_canvas = payload
              .get("hasCanvas")
              .and_then(|v| v.as_bool())
              .unwrap_or(false);
            let passed = has_canvas && ipc_home_seen.load(Ordering::Relaxed)
              && home_val["offlineFlag"] == true && payload["offlineFlag"] == true
              && home_val["elementNodes"].as_u64().unwrap_or(0) >= 118
              && home_val["bodyTextLen"].as_u64().unwrap_or(0) > 0
              && payload["phPassed"] == true && payload["storagePassed"] == true;
            let report = json!({
              "ok": passed,
              "version": APP_VERSION,
              "engine": "rust-webview2",
              "webview2Version": detect_webview2_version().unwrap_or_default(),
              "assetCount": asset_count,
              "startupMs": start_time.elapsed().as_millis(),
              "rustProcessWorkingSetMB": (process_working_set_mb() * 100.0).round() / 100.0,
              "home": home_val,
              "lab3d": payload,
            });
            let text = serde_json::to_string_pretty(&report).unwrap_or_default();
            if passed {
              let _ = ipc_proxy.send_event(UserEvent::SmokeReport(Ok(text)));
            } else {
              let _ = ipc_proxy.send_event(UserEvent::SmokeReport(Err(text)));
            }
          }
        }
      }
    })
    .build(&window)
  {
    Ok(wv) => wv,
    Err(e) => {
      log_line(&profile_dir, &format!("WebView build error: {e}"));
      if !is_smoke {
        show_error(&format!("Không khởi tạo được WebView2 cho ChemDex: {e}"));
      }
      std::process::exit(5);
    }
  };

  if is_smoke {
    let timeout_proxy = proxy.clone();
    let timeout_done = Arc::clone(&smoke_done);
    thread::spawn(move || {
      thread::sleep(Duration::from_secs(30));
      if !timeout_done.swap(true, Ordering::Relaxed) {
        let _ = timeout_proxy.send_event(UserEvent::SmokeReport(Err(
          r#"{"ok":false,"error":"smoke test timed out after 30s"}"#.to_string(),
        )));
      }
    });
  }

  let mut is_fullscreen = false;
  let _keep_server_alive = http_server;

  event_loop.run(move |event, _, control_flow| {
    *control_flow = ControlFlow::Wait;
    match event {
      Event::NewEvents(StartCause::Init) => {}
      Event::WindowEvent {
        event: WindowEvent::CloseRequested,
        ..
      } => {
        *control_flow = ControlFlow::Exit;
      }
      Event::UserEvent(UserEvent::PageLoaded(_url)) => {}
      Event::UserEvent(UserEvent::ToggleFullscreen) => {
        is_fullscreen = !is_fullscreen;
        if is_fullscreen {
          window.set_fullscreen(Some(Fullscreen::Borderless(None)));
        } else {
          window.set_fullscreen(None);
        }
      }
      Event::UserEvent(UserEvent::SmokeReport(res)) => {
        let (ok, text) = match res {
          Ok(s) => (true, s),
          Err(s) => (false, s),
        };
        if let Some(ref report_path) = smoke_report_path {
          if let Some(parent) = report_path.parent() {
            let _ = fs::create_dir_all(parent);
          }
          let _ = fs::write(report_path, &text);
        }
        *control_flow = ControlFlow::ExitWithCode(if ok { 0 } else { 1 });
      }
      _ => {}
    }
  });
}
