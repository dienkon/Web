#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
  env,
  fs::{self, File},
  io::{self, Cursor, Read, Seek, SeekFrom},
  os::windows::process::CommandExt,
  path::{Path, PathBuf},
  process::Command,
  sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
  },
  thread,
};

use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tao::{
  dpi::LogicalSize,
  event::{Event, StartCause, WindowEvent},
  event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy},
  platform::windows::WindowExtWindows,
  window::{Icon, WindowBuilder},
};
use windows::{
  Win32::{
    Foundation::HWND,
    Storage::FileSystem::GetDiskFreeSpaceExW,
    System::Com::{
      CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED, CoCreateInstance, CoInitializeEx,
      IPersistFile,
    },
    UI::{
      Shell::{IShellLinkW, ShellLink},
      WindowsAndMessaging::{
        IDYES, MB_ICONERROR, MB_ICONINFORMATION, MB_ICONQUESTION, MB_OK, MB_YESNO, MessageBoxW,
      },
    },
  },
  core::{HSTRING, Interface, PCWSTR, PWSTR, w},
};
use winreg::{
  RegKey,
  enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE},
};
use wry::{WebContext, WebViewBuilder};
use zip::ZipArchive;

const APP_NAME: &str = "ChemDex";
const APP_VERSION: &str = "2.0.0";
const SFX_MAGIC: &[u8; 8] = b"CHMSFX20";
const UNINSTALL_REG_KEY: &str =
  "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\vn.chemdex.desktop";
const WEBVIEW2_CLIENT_GUID: &str = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const ICON_ICO: &[u8] = include_bytes!("../../../assets/icon/chemdex.ico");

struct SectionReader {
  file: File,
  start: u64,
  len: u64,
  pos: u64,
}

impl SectionReader {
  fn open(path: &Path, start: u64, len: u64) -> io::Result<Self> {
    let mut file = File::open(path)?;
    file.seek(SeekFrom::Start(start))?;
    Ok(Self {
      file,
      start,
      len,
      pos: 0,
    })
  }
}

impl Read for SectionReader {
  fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
    if self.pos >= self.len {
      return Ok(0);
    }
    let rem = (self.len - self.pos) as usize;
    let to_read = buf.len().min(rem);
    let n = self.file.read(&mut buf[..to_read])?;
    self.pos += n as u64;
    Ok(n)
  }
}

impl Seek for SectionReader {
  fn seek(&mut self, style: SeekFrom) -> io::Result<u64> {
    let next: i64 = match style {
      SeekFrom::Start(o) => o as i64,
      SeekFrom::End(o) => self.len as i64 + o,
      SeekFrom::Current(o) => self.pos as i64 + o,
    };
    if next < 0 {
      return Err(io::Error::new(io::ErrorKind::InvalidInput, "seek < 0"));
    }
    let clamped = (next as u64).min(self.len);
    self.file.seek(SeekFrom::Start(self.start + clamped))?;
    self.pos = clamped;
    Ok(self.pos)
  }
}

#[derive(Clone)]
struct PayloadInfo {
  exe_path: PathBuf,
  zip_start: u64,
  zip_len: u64,
  uncompressed_bytes: u64,
  file_count: usize,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct InstallProgress {
  running: bool,
  done: bool,
  percent: u8,
  status: String,
  error: Option<String>,
  install_dir: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct InstallRequest {
  install_dir: String,
  desktop_shortcut: bool,
  start_menu_shortcut: bool,
}

#[derive(Debug)]
enum WizardEvent {
  UpdateUi,
  Close { launch: Option<PathBuf> },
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
  let dark: i32 = 1;
  let caption: u32 = 0x002a_170f;
  unsafe {
    let _ = DwmSetWindowAttribute(hwnd, 20, (&dark as *const i32).cast(), 4);
    let _ = DwmSetWindowAttribute(hwnd, 35, (&caption as *const u32).cast(), 4);
  }
}

fn load_window_icon() -> Option<Icon> {
  if ICON_ICO.len() < 22 || ICON_ICO[0..4] != [0, 0, 1, 0] {
    return None;
  }
  let count = u16::from_le_bytes([ICON_ICO[4], ICON_ICO[5]]) as usize;
  for i in (0..count).rev() {
    let base = 6 + i * 16;
    if base + 16 > ICON_ICO.len() {
      continue;
    }
    let size = u32::from_le_bytes(ICON_ICO[base + 8..base + 12].try_into().ok()?) as usize;
    let off = u32::from_le_bytes(ICON_ICO[base + 12..base + 16].try_into().ok()?) as usize;
    if off + size <= ICON_ICO.len() && ICON_ICO[off..].starts_with(b"\x89PNG\r\n\x1a\n") {
      let mut decoder = png::Decoder::new(Cursor::new(&ICON_ICO[off..off + size]));
      decoder.set_transformations(png::Transformations::EXPAND | png::Transformations::ALPHA);
      if let Ok(mut reader) = decoder.read_info() {
        if let Some(cap) = reader.output_buffer_size() {
          let mut buf = vec![0u8; cap];
          if let Ok(info) = reader.next_frame(&mut buf) {
            buf.truncate(info.buffer_size());
            if let Ok(icon) = Icon::from_rgba(buf, info.width, info.height) {
              return Some(icon);
            }
          }
        }
      }
    }
  }
  None
}

fn inspect_payload() -> Result<PayloadInfo, String> {
  let exe_path = env::current_exe().map_err(|e| format!("current_exe: {e}"))?;
  let mut file = File::open(&exe_path).map_err(|e| format!("open installer: {e}"))?;
  let file_len = file.metadata().map_err(|e| format!("stat: {e}"))?.len();
  if file_len < 16 {
    return Err("Gói cài đặt bị lỗi hoặc thiếu dữ liệu.".into());
  }
  file.seek(SeekFrom::End(-16)).map_err(|e| e.to_string())?;
  let mut trailer = [0u8; 16];
  file.read_exact(&mut trailer).map_err(|e| e.to_string())?;
  if &trailer[8..16] != SFX_MAGIC {
    return Err("Không tìm thấy gói dữ liệu ChemDex bên trong trình cài đặt.".into());
  }
  let zip_len = u64::from_le_bytes(trailer[0..8].try_into().unwrap());
  if zip_len == 0 || zip_len + 16 > file_len {
    return Err("Kích thước gói dữ liệu không hợp lệ.".into());
  }
  let zip_start = file_len - 16 - zip_len;
  let reader = SectionReader::open(&exe_path, zip_start, zip_len).map_err(|e| e.to_string())?;
  let mut archive = ZipArchive::new(reader).map_err(|e| format!("Đọc gói nén thất bại: {e}"))?;
  let mut uncompressed = 0u64;
  let mut count = 0usize;
  for i in 0..archive.len() {
    if let Ok(f) = archive.by_index_raw(i) {
      if !f.is_dir() {
        uncompressed = uncompressed.saturating_add(f.size());
        count += 1;
      }
    }
  }
  Ok(PayloadInfo {
    exe_path,
    zip_start,
    zip_len,
    uncompressed_bytes: uncompressed,
    file_count: count,
  })
}

fn default_install_dir() -> PathBuf {
  dirs::data_local_dir()
    .unwrap_or_else(|| PathBuf::from("C:\\Program Files"))
    .join("ChemDex")
}

fn free_disk_bytes(dir: &Path) -> u64 {
  let mut probe = dir.to_path_buf();
  while !probe.exists() {
    if let Some(p) = probe.parent() {
      probe = p.to_path_buf();
    } else {
      break;
    }
  }
  let wide = HSTRING::from(probe.to_string_lossy().as_ref());
  let mut avail = 0u64;
  unsafe {
    let _ = GetDiskFreeSpaceExW(PCWSTR(wide.as_ptr()), Some(&mut avail), None, None);
  }
  avail
}

fn create_shortcut(target: &Path, link_path: &Path, description: &str) -> Result<(), String> {
  if let Some(parent) = link_path.parent() {
    fs::create_dir_all(parent).map_err(|e| format!("mkdir shortcut dir: {e}"))?;
  }
  unsafe {
    let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
    let shell_link: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)
      .map_err(|e| format!("CoCreateInstance IShellLinkW: {e}"))?;
    let target_w = HSTRING::from(target.to_string_lossy().as_ref());
    let dir_w = HSTRING::from(
      target
        .parent()
        .unwrap_or_else(|| Path::new("."))
        .to_string_lossy()
        .as_ref(),
    );
    let desc_w = HSTRING::from(description);
    shell_link
      .SetPath(PCWSTR(target_w.as_ptr()))
      .map_err(|e| e.to_string())?;
    shell_link
      .SetWorkingDirectory(PCWSTR(dir_w.as_ptr()))
      .map_err(|e| e.to_string())?;
    shell_link
      .SetDescription(PCWSTR(desc_w.as_ptr()))
      .map_err(|e| e.to_string())?;
    shell_link
      .SetIconLocation(PCWSTR(target_w.as_ptr()), 0)
      .map_err(|e| e.to_string())?;
    let persist: IPersistFile = shell_link.cast().map_err(|e| e.to_string())?;
    let link_w = HSTRING::from(link_path.to_string_lossy().as_ref());
    persist
      .Save(PCWSTR(link_w.as_ptr()), true)
      .map_err(|e| format!("Save .lnk: {e}"))?;
  }
  Ok(())
}

fn register_uninstall(install_dir: &Path, uninstaller_exe: &Path, estimated_kb: u32) {
  let hkcu = RegKey::predef(HKEY_CURRENT_USER);
  if let Ok((key, _)) = hkcu.create_subkey(UNINSTALL_REG_KEY) {
    let app_exe = install_dir.join("ChemDex.exe");
    let _ = key.set_value("DisplayName", &"ChemDex — Phòng Thí Nghiệm Hóa Học 3D Ngoại Tuyến");
    let _ = key.set_value("DisplayVersion", &APP_VERSION);
    let _ = key.set_value("Publisher", &"ChemDex");
    let _ = key.set_value("InstallLocation", &install_dir.to_string_lossy().to_string());
    let _ = key.set_value("DisplayIcon", &app_exe.to_string_lossy().to_string());
    let _ = key.set_value(
      "UninstallString",
      &format!("\"{}\" --uninstall --dir \"{}\"", uninstaller_exe.display(), install_dir.display()),
    );
    let _ = key.set_value("EstimatedSize", &estimated_kb);
    let _ = key.set_value("NoModify", &1u32);
    let _ = key.set_value("NoRepair", &1u32);
  }
}

fn perform_install(
  payload: &PayloadInfo,
  install_dir: &Path,
  desktop_shortcut: bool,
  start_menu_shortcut: bool,
  no_registry: bool,
  mut on_progress: impl FnMut(u8, &str),
) -> Result<PathBuf, String> {
  on_progress(5, "Đang kiểm tra ổ đĩa và thư mục cài đặt...");
  let need = payload.uncompressed_bytes.saturating_add(10 * 1024 * 1024);
  let avail = free_disk_bytes(install_dir);
  if avail > 0 && avail < need {
    return Err(format!(
      "Không đủ dung lượng trống (cần ~{} MB).",
      need / (1024 * 1024)
    ));
  }

  fs::create_dir_all(install_dir).map_err(|e| format!("Không tạo được thư mục cài đặt: {e}"))?;

  on_progress(12, "Đang giải nén ứng dụng và kho dữ liệu hóa học ngoại tuyến...");
  let reader = SectionReader::open(&payload.exe_path, payload.zip_start, payload.zip_len)
    .map_err(|e| format!("Mở gói cài đặt thất bại: {e}"))?;
  let mut archive = ZipArchive::new(reader).map_err(|e| format!("Đọc gói nén thất bại: {e}"))?;
  let total = archive.len().max(1);

  for i in 0..archive.len() {
    let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
    let Some(rel) = entry.enclosed_name().map(|p| p.to_path_buf()) else {
      continue;
    };
    let dest = install_dir.join(&rel);
    if entry.is_dir() {
      fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
    } else {
      if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
      }
      let mut out = File::create(&dest).map_err(|e| format!("Ghi tệp {}: {e}", dest.display()))?;
      io::copy(&mut entry, &mut out).map_err(|e| format!("Giải nén {}: {e}", dest.display()))?;
    }
    let pct = 12 + (((i + 1) * 72) / total) as u8;
    on_progress(pct.min(85), &format!("Đang cài đặt ({}/{})...", i + 1, total));
  }

  let app_exe = install_dir.join("ChemDex.exe");
  if !app_exe.is_file() {
    return Err("Không tìm thấy ChemDex.exe sau khi giải nén.".into());
  }

  on_progress(88, "Đang tạo lối tắt và đăng ký hệ thống...");
  let uninstaller_exe = install_dir.join("Uninstall-ChemDex.exe");
  // Copy ONLY the lightweight ~1.1 MB native Rust stub (excluding the ~189 MB SFX payload)
  // so Uninstall-ChemDex.exe stays tiny and installs instantaneously.
  if let (Ok(src), Ok(mut dst)) = (File::open(&payload.exe_path), File::create(&uninstaller_exe)) {
    let mut limited = src.take(payload.zip_start);
    let _ = io::copy(&mut limited, &mut dst);
  }

  if desktop_shortcut {
    if let Some(desk) = dirs::desktop_dir() {
      let _ = create_shortcut(
        &app_exe,
        &desk.join("ChemDex.lnk"),
        "ChemDex — Phòng Thí Nghiệm Hóa Học 3D & Thư Viện Ngoại Tuyến",
      );
    }
  }
  if start_menu_shortcut {
    if let Some(roaming) = dirs::data_dir() {
      let start_dir = roaming
        .join("Microsoft\\Windows\\Start Menu\\Programs\\ChemDex");
      let _ = create_shortcut(
        &app_exe,
        &start_dir.join("ChemDex.lnk"),
        "ChemDex — Phòng Thí Nghiệm Hóa Học 3D & Thư Viện Ngoại Tuyến",
      );
    }
  }
  if !no_registry {
    let kb = ((payload.uncompressed_bytes / 1024).max(1024)) as u32;
    register_uninstall(install_dir, &uninstaller_exe, kb);
  }

  on_progress(100, "Cài đặt ChemDex hoàn tất!");
  Ok(app_exe)
}

fn registered_here(target: &Path) -> bool {
  let Ok(key) = RegKey::predef(HKEY_CURRENT_USER).open_subkey(UNINSTALL_REG_KEY) else {
    return false;
  };
  let Ok(location) = key.get_value::<String, _>("InstallLocation") else {
    return false;
  };
  matches!((fs::canonicalize(location), fs::canonicalize(target)), (Ok(a), Ok(b)) if a == b)
}

fn remove_installed_files(target: &Path, running: &Path) -> Result<(), String> {
  let app = target.join("ChemDex.exe");
  let uninstaller = target.join("Uninstall-ChemDex.exe");
  if !app.is_file() || !uninstaller.is_file() {
    return Err("Thư mục không chứa đủ tệp cài đặt ChemDex.".into());
  }
  let self_uninstall = fs::canonicalize(&uninstaller).map_err(|e| e.to_string())?
    == fs::canonicalize(running).map_err(|e| e.to_string())?;
  fs::remove_file(&app).map_err(|e| format!("Không thể gỡ ChemDex.exe: {e}"))?;
  // Installed packages embed their assets. Preserve all other files, including user work.
  if self_uninstall {
    // The running executable remains locked until exit. Pass the path as data,
    // never as shell source. Directory.Delete without recursion preserves nonempty folders.
    let system = env::var_os("SystemRoot").ok_or("Không tìm thấy SystemRoot.")?;
    Command::new(PathBuf::from(system).join(r"System32\WindowsPowerShell\v1.0\powershell.exe"))
      .creation_flags(CREATE_NO_WINDOW)
      .env("CHEMDEX_OWN_STUB", &uninstaller)
      .env("CHEMDEX_UNINSTALL_PID", std::process::id().to_string())
      .args(["-NoProfile", "-NonInteractive", "-Command", r#"
        Wait-Process -Id ([int]$env:CHEMDEX_UNINSTALL_PID) -Timeout 60 -ErrorAction SilentlyContinue
        $stub = $env:CHEMDEX_OWN_STUB
        if ([IO.Path]::GetFileName($stub) -ne 'Uninstall-ChemDex.exe') { exit 1 }
        $folder = [IO.Path]::GetDirectoryName($stub)
        if (Test-Path -LiteralPath ([IO.Path]::Combine($folder, 'ChemDex.exe'))) { exit 1 }
        Remove-Item -LiteralPath $stub -ErrorAction Stop
        try { [IO.Directory]::Delete($folder) } catch [IO.IOException] {}
      "#])
      .spawn().map_err(|e| format!("Không thể hoàn tất gỡ cài đặt: {e}"))?;
  } else {
    fs::remove_file(&uninstaller).map_err(|e| e.to_string())?;
    if let Err(e) = fs::remove_dir(target) {
      if e.kind() != io::ErrorKind::DirectoryNotEmpty { return Err(e.to_string()); }
    }
  }
  Ok(())
}

fn perform_uninstall(target_dir: &Path, silent: bool, no_shortcuts: bool, no_registry: bool) -> Result<(), String> {
  if !silent {
    let msg = HSTRING::from(format!(
      "Bạn có chắc chắn muốn gỡ cài đặt ChemDex khỏi:\n{}\nkhông?",
      target_dir.display()
    ));
    let ans = unsafe {
      MessageBoxW(
        Some(HWND::default()),
        PCWSTR(msg.as_ptr()),
        w!("Gỡ cài đặt ChemDex"),
        MB_ICONQUESTION | MB_YESNO,
      )
    };
    if ans != IDYES {
      return Ok(());
    }
  }

  let registered = !no_registry && registered_here(target_dir);
  let current = env::current_exe().map_err(|e| e.to_string())?;
  remove_installed_files(target_dir, &current)?;
  if registered {
    if !no_shortcuts {
      if let Some(desk) = dirs::desktop_dir() {
        let _ = fs::remove_file(desk.join("ChemDex.lnk"));
      }
      if let Some(roaming) = dirs::data_dir() {
        let menu = roaming.join(r"Microsoft\Windows\Start Menu\Programs\ChemDex");
        let _ = fs::remove_file(menu.join("ChemDex.lnk"));
        let _ = fs::remove_dir(menu);
      }
    }
    let _ = RegKey::predef(HKEY_CURRENT_USER).delete_subkey_all(UNINSTALL_REG_KEY);
  }

  if !silent {
    unsafe {
      MessageBoxW(
        Some(HWND::default()),
        w!("Đã gỡ cài đặt ChemDex thành công."),
        w!("ChemDex"),
        MB_ICONINFORMATION | MB_OK,
      );
    }
  }
  Ok(())
}

fn detect_webview2_present() -> bool {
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
    if !v.trim().is_empty() && v.trim() != "0.0.0.0" {
      return true;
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
    if RegKey::predef(root).open_subkey(&sub).is_ok() {
      return true;
    }
  }
  false
}

fn wizard_html(default_dir: &str, size_mb: f64, file_count: usize) -> String {
  let escaped_dir = serde_json::to_string(default_dir).unwrap_or_else(|_| "\"\"".into());
  format!(
    r#"<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cài đặt {APP_NAME} {APP_VERSION}</title>
<style>
  * {{ box-sizing: border-box; font-family: "Segoe UI", system-ui, sans-serif; }}
  html, body {{ margin: 0; height: 100%; background: linear-gradient(145deg, #0b1120 0%, #0f172a 55%, #111827 100%); color: #f1f5f9; user-select: none; overflow: hidden; }}
  .wrap {{ display: flex; flex-direction: column; height: 100%; padding: 26px 28px 22px; }}
  .hero {{ display: flex; align-items: center; gap: 16px; margin-bottom: 18px; }}
  .badge {{ width: 56px; height: 56px; border-radius: 14px; background: linear-gradient(135deg,#0284c7,#2563eb 55%,#7c3aed); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 22px; color: #fff; box-shadow: 0 10px 28px rgba(37,99,235,.4); }}
  h1 {{ margin: 0; font-size: 22px; letter-spacing: -0.02em; }}
  .sub {{ margin: 4px 0 0; font-size: 13px; color: #94a3b8; }}
  .card {{ background: rgba(30,41,59,.76); border: 1px solid rgba(148,163,184,.18); border-radius: 14px; padding: 16px 18px; margin-bottom: 14px; }}
  .features {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; font-size: 12.5px; color: #cbd5e1; }}
  .feat {{ display: flex; align-items: center; gap: 8px; }}
  .dot {{ width: 7px; height: 7px; border-radius: 50%; background: #38bdf8; flex-shrink: 0; }}
  label.lbl {{ display: block; font-size: 12px; font-weight: 600; color: #94a3b8; margin-bottom: 6px; text-transform: uppercase; letter-spacing: .04em; }}
  .row {{ display: flex; gap: 8px; }}
  input[type=text] {{ flex: 1; background: #0b1220; color: #f8fafc; border: 1px solid #334155; border-radius: 9px; padding: 9px 12px; font-size: 13px; outline: none; }}
  input[type=text]:focus {{ border-color: #38bdf8; }}
  .btn {{ border: 0; border-radius: 9px; padding: 9px 16px; font-size: 13px; font-weight: 600; cursor: pointer; transition: .15s; }}
  .btn-sec {{ background: #1e293b; color: #e2e8f0; border: 1px solid #334155; }}
  .btn-sec:hover {{ background: #334155; }}
  .btn-pri {{ background: linear-gradient(135deg,#0ea5e9,#2563eb); color: #fff; box-shadow: 0 6px 20px rgba(14,165,233,.32); }}
  .btn-pri:hover {{ filter: brightness(1.08); }}
  .btn:disabled {{ opacity: .5; cursor: not-allowed; }}
  .checks {{ display: flex; gap: 20px; margin-top: 12px; font-size: 13px; color: #cbd5e1; }}
  .checks label {{ display: flex; align-items: center; gap: 7px; cursor: pointer; }}
  .progress-wrap {{ margin-top: 8px; }}
  .bar-bg {{ height: 9px; border-radius: 99px; background: #0b1220; border: 1px solid #334155; overflow: hidden; }}
  .bar {{ height: 100%; width: 0%; background: linear-gradient(90deg,#38bdf8,#3b82f6,#8b5cf6); transition: width .2s ease; }}
  .status {{ margin-top: 8px; font-size: 12.5px; color: #94a3b8; min-height: 18px; }}
  .err {{ color: #f87171; font-weight: 600; }}
  .ok {{ color: #4ade80; font-weight: 600; }}
  .footer {{ margin-top: auto; display: flex; align-items: center; justify-content: space-between; }}
  .meta {{ font-size: 11.5px; color: #64748b; }}
  .actions {{ display: flex; gap: 10px; }}
</style>
</head>
<body>
<div class="wrap">
  <div class="hero">
    <div class="badge">Cx</div>
    <div>
      <h1>Cài đặt {APP_NAME} v{APP_VERSION}</h1>
      <p class="sub">Phòng Thí Nghiệm Hóa Học 3D &amp; Thư Viện Hóa Chất — 100% Ngoại Tuyến (Rust Engine)</p>
    </div>
  </div>

  <div class="card">
    <div class="features">
      <div class="feat"><span class="dot"></span><span>Hoạt động 100% không cần Internet</span></div>
      <div class="feat"><span class="dot"></span><span>Phòng Lab 3D mượt mà + 204+ phản ứng</span></div>
      <div class="feat"><span class="dot"></span><span>Bảng tuần hoàn &amp; 490+ bài thư viện</span></div>
      <div class="feat"><span class="dot"></span><span>Động cơ Native Rust siêu nhẹ, mở tức thì</span></div>
    </div>
  </div>

  <div class="card">
    <label class="lbl">Thư mục cài đặt</label>
    <div class="row">
      <input id="dir" type="text" />
      <button id="browse" class="btn btn-sec" type="button">Chọn thư mục...</button>
    </div>
    <div class="checks">
      <label><input id="desk" type="checkbox" checked /> Tạo biểu tượng trên Desktop</label>
      <label><input id="menu" type="checkbox" checked /> Thêm vào Start Menu</label>
    </div>
  </div>

  <div class="progress-wrap">
    <div class="bar-bg"><div id="bar" class="bar"></div></div>
    <div id="status" class="status">Sẵn sàng cài đặt ({size_mb:.1} MB · {file_count} gói thành phần).</div>
  </div>

  <div class="footer">
    <div class="meta">Phiên bản PC x64 · Native Rust</div>
    <div class="actions">
      <button id="cancel" class="btn btn-sec" type="button">Hủy</button>
      <button id="install" class="btn btn-pri" type="button">Cài đặt ngay</button>
      <button id="launch" class="btn btn-pri" type="button" style="display:none">Mở ChemDex</button>
    </div>
  </div>
</div>
<script>
  const dirEl = document.getElementById('dir');
  dirEl.value = {escaped_dir};
  function send(type, payload) {{
    window.ipc.postMessage(JSON.stringify({{ type, payload }}));
  }}
  document.getElementById('browse').onclick = () => send('browse', {{ current: dirEl.value }});
  document.getElementById('cancel').onclick = () => send('close', {{ launch: false }});
  document.getElementById('install').onclick = () => {{
    document.getElementById('install').disabled = true;
    document.getElementById('browse').disabled = true;
    send('install', {{
      installDir: dirEl.value,
      desktopShortcut: document.getElementById('desk').checked,
      startMenuShortcut: document.getElementById('menu').checked
    }});
  }};
  document.getElementById('launch').onclick = () => send('close', {{ launch: true }});
  window.__setDir = (p) => {{ if (p) dirEl.value = p; }};
  window.__updateProgress = (s) => {{
    document.getElementById('bar').style.width = s.percent + '%';
    const st = document.getElementById('status');
    if (s.error) {{
      st.className = 'status err';
      st.textContent = 'Lỗi: ' + s.error;
      document.getElementById('install').disabled = false;
      document.getElementById('browse').disabled = false;
    }} else if (s.done) {{
      st.className = 'status ok';
      st.textContent = s.status;
      document.getElementById('install').style.display = 'none';
      document.getElementById('cancel').textContent = 'Đóng';
      document.getElementById('launch').style.display = 'inline-block';
    }} else {{
      st.className = 'status';
      st.textContent = s.status + ' (' + s.percent + '%)';
    }}
  }};
</script>
</body>
</html>"#
  )
}

fn main() {
  let args: Vec<String> = env::args().collect();
  let silent = args.iter().any(|a| a == "--silent" || a == "/S");
  let uninstall = args.iter().any(|a| a == "--uninstall");
  let no_shortcuts = args.iter().any(|a| a == "--no-shortcuts");
  let no_registry = args.iter().any(|a| a == "--no-registry");
  let custom_dir = args
    .windows(2)
    .find(|w| w[0] == "--dir")
    .map(|w| PathBuf::from(&w[1]));

  if uninstall {
    let dir = custom_dir.unwrap_or_else(|| {
      env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .unwrap_or_else(default_install_dir)
    });
    if let Err(e) = perform_uninstall(&dir, silent, no_shortcuts, no_registry) {
      if !silent {
        let m = HSTRING::from(e);
        unsafe {
          MessageBoxW(
            Some(HWND::default()),
            PCWSTR(m.as_ptr()),
            w!("Lỗi gỡ cài đặt ChemDex"),
            MB_ICONERROR | MB_OK,
          );
        }
      }
      std::process::exit(1);
    }
    return;
  }

  let payload = match inspect_payload() {
    Ok(p) => p,
    Err(e) => {
      if !silent {
        let m = HSTRING::from(e);
        unsafe {
          MessageBoxW(
            Some(HWND::default()),
            PCWSTR(m.as_ptr()),
            w!("ChemDex Setup — Lỗi"),
            MB_ICONERROR | MB_OK,
          );
        }
      }
      std::process::exit(1);
    }
  };

  let target_dir = custom_dir.unwrap_or_else(default_install_dir);

  if silent || !detect_webview2_present() {
    if !silent {
      let msg = HSTRING::from(format!(
        "Cài đặt ChemDex v{APP_VERSION} (100% Ngoại Tuyến) vào thư mục:\n{}\n\nNhấn Yes để bắt đầu cài đặt ngay.",
        target_dir.display()
      ));
      let ans = unsafe {
        MessageBoxW(
          Some(HWND::default()),
          PCWSTR(msg.as_ptr()),
          w!("Cài đặt ChemDex"),
          MB_ICONINFORMATION | MB_YESNO,
        )
      };
      if ans != IDYES {
        return;
      }
    }
    match perform_install(
      &payload,
      &target_dir,
      !no_shortcuts,
      !no_shortcuts,
      no_registry,
      |_, _| {},
    ) {
      Ok(app_exe) => {
        if !silent {
          let done_msg = HSTRING::from(format!(
            "Đã cài đặt ChemDex thành công!\n\nMở ChemDex ngay bây giờ?"
          ));
          let ans = unsafe {
            MessageBoxW(
              Some(HWND::default()),
              PCWSTR(done_msg.as_ptr()),
              w!("Cài đặt hoàn tất — ChemDex"),
              MB_ICONINFORMATION | MB_YESNO,
            )
          };
          if ans == IDYES {
            let _ = Command::new(&app_exe).spawn();
          }
        }
      }
      Err(e) => {
        if !silent {
          let m = HSTRING::from(e);
          unsafe {
            MessageBoxW(
              Some(HWND::default()),
              PCWSTR(m.as_ptr()),
              w!("Lỗi cài đặt ChemDex"),
              MB_ICONERROR | MB_OK,
            );
          }
        }
        std::process::exit(1);
      }
    }
    return;
  }

  // Modern WebView2 GUI Setup Wizard
  let event_loop = EventLoopBuilder::<WizardEvent>::with_user_event().build();
  let proxy: EventLoopProxy<WizardEvent> = event_loop.create_proxy();

  let window = WindowBuilder::new()
    .with_title(format!("Cài đặt {APP_NAME} {APP_VERSION}"))
    .with_inner_size(LogicalSize::new(620.0, 440.0))
    .with_resizable(false)
    .with_window_icon(load_window_icon())
    .build(&event_loop)
    .expect("create installer window");

  apply_dark_titlebar(window.hwnd());

  let tmp_wv2 = env::temp_dir().join("ChemDexSetupWV2");
  let _ = fs::create_dir_all(&tmp_wv2);
  let mut web_ctx = WebContext::new(Some(tmp_wv2));

  let size_mb = (payload.uncompressed_bytes as f64) / (1024.0 * 1024.0);
  let html = wizard_html(&target_dir.to_string_lossy(), size_mb, payload.file_count);

  let progress = Arc::new(Mutex::new(InstallProgress {
    running: false,
    done: false,
    percent: 0,
    status: String::new(),
    error: None,
    install_dir: target_dir.to_string_lossy().to_string(),
  }));
  let installing = Arc::new(AtomicBool::new(false));
  let installed_exe = Arc::new(Mutex::new(None::<PathBuf>));
  let pending_dir = Arc::new(Mutex::new(None::<String>));

  let ipc_payload = payload.clone();
  let ipc_progress = Arc::clone(&progress);
  let ipc_installing = Arc::clone(&installing);
  let ipc_exe = Arc::clone(&installed_exe);
  let ipc_pending_dir = Arc::clone(&pending_dir);
  let ipc_proxy = proxy.clone();

  let webview = WebViewBuilder::new_with_web_context(&mut web_ctx)
    .with_html(&html)
    .with_ipc_handler(move |req| {
      if let Ok(val) = serde_json::from_str::<Value>(req.body()) {
        let kind = val.get("type").and_then(|v| v.as_str()).unwrap_or("");
        let data = val.get("payload").cloned().unwrap_or(Value::Null);
        match kind {
          "browse" => {
            let cur = data.get("current").and_then(|v| v.as_str()).unwrap_or("");
            let mut dlg = rfd::FileDialog::new().set_title("Chọn thư mục cài đặt ChemDex");
            if !cur.is_empty() {
              dlg = dlg.set_directory(cur);
            }
            if let Some(chosen) = dlg.pick_folder() {
              let next = if chosen
                .file_name()
                .map(|n| n.to_string_lossy().eq_ignore_ascii_case("ChemDex"))
                .unwrap_or(false)
              {
                chosen
              } else {
                chosen.join("ChemDex")
              };
              *ipc_pending_dir.lock() = Some(next.to_string_lossy().to_string());
              let _ = ipc_proxy.send_event(WizardEvent::UpdateUi);
            }
          }
          "install" => {
            if ipc_installing.swap(true, Ordering::SeqCst) {
              return;
            }
            let Ok(req_cfg) = serde_json::from_value::<InstallRequest>(data) else {
              ipc_installing.store(false, Ordering::SeqCst);
              return;
            };
            let p_clone = ipc_payload.clone();
            let prog_clone = Arc::clone(&ipc_progress);
            let inst_flag = Arc::clone(&ipc_installing);
            let exe_slot = Arc::clone(&ipc_exe);
            let pxy = ipc_proxy.clone();
            thread::spawn(move || {
              let dir = PathBuf::from(&req_cfg.install_dir);
              let res = perform_install(
                &p_clone,
                &dir,
                req_cfg.desktop_shortcut,
                req_cfg.start_menu_shortcut,
                no_registry,
                |pct, msg| {
                  let mut g = prog_clone.lock();
                  g.running = true;
                  g.percent = pct;
                  g.status = msg.to_string();
                  g.error = None;
                  drop(g);
                  let _ = pxy.send_event(WizardEvent::UpdateUi);
                },
              );
              let mut g = prog_clone.lock();
              g.running = false;
              match res {
                Ok(exe) => {
                  g.done = true;
                  g.percent = 100;
                  g.status = "Cài đặt ChemDex hoàn tất! Sẵn sàng sử dụng 100% ngoại tuyến.".into();
                  *exe_slot.lock() = Some(exe);
                }
                Err(err) => {
                  g.error = Some(err);
                  inst_flag.store(false, Ordering::SeqCst);
                }
              }
              drop(g);
              let _ = pxy.send_event(WizardEvent::UpdateUi);
            });
          }
          "close" => {
            let launch = data.get("launch").and_then(|v| v.as_bool()).unwrap_or(false);
            let target = if launch {
              ipc_exe.lock().clone()
            } else {
              None
            };
            let _ = ipc_proxy.send_event(WizardEvent::Close { launch: target });
          }
          _ => {}
        }
      }
    })
    .build(&window)
    .expect("build installer webview");

  event_loop.run(move |event, _, control_flow| {
    *control_flow = ControlFlow::Wait;
    match event {
      Event::NewEvents(StartCause::Init) => {}
      Event::WindowEvent {
        event: WindowEvent::CloseRequested,
        ..
      } => {
        if !installing.load(Ordering::SeqCst) || progress.lock().done {
          *control_flow = ControlFlow::Exit;
        }
      }
      Event::UserEvent(WizardEvent::UpdateUi) => {
        if let Some(dir) = pending_dir.lock().take() {
          let js = format!(
            "window.__setDir({});",
            serde_json::to_string(&dir).unwrap_or_else(|_| "\"\"".into())
          );
          let _ = webview.evaluate_script(&js);
        }
        let snap = progress.lock().clone();
        if snap.running || snap.done || snap.error.is_some() {
          let js = format!(
            "window.__updateProgress({});",
            serde_json::to_string(&json!(snap)).unwrap_or_else(|_| "{}".into())
          );
          let _ = webview.evaluate_script(&js);
        }
      }
      Event::UserEvent(WizardEvent::Close { launch }) => {
        if let Some(exe) = launch {
          let _ = Command::new(&exe).spawn();
        }
        *control_flow = ControlFlow::Exit;
      }
      _ => {}
    }
  });
}
