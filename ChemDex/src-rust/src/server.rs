use std::{
  collections::HashMap,
  fs::{self, File},
  io::{self, BufRead, BufReader, Read, Seek, SeekFrom, Write},
  net::{SocketAddr, TcpListener, TcpStream},
  path::{Path, PathBuf},
  sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
  },
  thread,
  time::Duration,
};

use parking_lot::Mutex;
use zip::ZipArchive;

/// Trailer magic appended to standalone ChemDex.exe when bundling offline dist archive.
pub const DATA_TRAILER_MAGIC: &[u8; 8] = b"CHMDATA1";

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
    let remaining = (self.len - self.pos) as usize;
    let to_read = buf.len().min(remaining);
    let n = self.file.read(&mut buf[..to_read])?;
    self.pos += n as u64;
    Ok(n)
  }
}

impl Seek for SectionReader {
  fn seek(&mut self, style: SeekFrom) -> io::Result<u64> {
    let new_pos: i64 = match style {
      SeekFrom::Start(offset) => offset as i64,
      SeekFrom::End(offset) => self.len as i64 + offset,
      SeekFrom::Current(offset) => self.pos as i64 + offset,
    };
    if new_pos < 0 {
      return Err(io::Error::new(
        io::ErrorKind::InvalidInput,
        "invalid seek before section start",
      ));
    }
    let clamped = (new_pos as u64).min(self.len);
    self.file.seek(SeekFrom::Start(self.start + clamped))?;
    self.pos = clamped;
    Ok(self.pos)
  }
}

enum AssetSource {
  ZipSection {
    /// Map lowercase normalized path -> exact entry index in ZIP archive
    index: HashMap<String, usize>,
    /// Shared open archive protected by fast parking_lot mutex for thread-safe random reads
    archive: Mutex<ZipArchive<SectionReader>>,
  },
  Directory(PathBuf),
}

pub struct AssetStore {
  source: AssetSource,
  /// Lightweight in-memory LRU-like cache for frequently accessed static files (< 512 KB)
  cache: Mutex<HashMap<String, Arc<Vec<u8>>>>,
}

impl AssetStore {
  pub fn open_auto() -> Result<Self, String> {
    let exe_path = std::env::current_exe().map_err(|e| format!("current_exe: {e}"))?;
    let exe_dir = exe_path.parent().unwrap_or_else(|| Path::new("."));

    // 1. Check for embedded ZIP payload appended to ChemDex.exe (magic CHMDATA1)
    if let Ok(Some((start, len))) = find_appended_zip(&exe_path) {
      return Self::open_zip_section(exe_path, start, len);
    }

    // 2. Check for adjacent chemdex-assets.pak (ZIP archive)
    let pak_path = exe_dir.join("chemdex-assets.pak");
    if pak_path.is_file() {
      let len = fs::metadata(&pak_path)
        .map_err(|e| format!("stat pak: {e}"))?
        .len();
      return Self::open_zip_section(pak_path, 0, len);
    }

    // 3. Fallback: adjacent www/ or ../dist/ directory (development / unpacked)
    for candidate in [
      exe_dir.join("www"),
      exe_dir.join("dist"),
      exe_dir.join("..\\..\\dist"),
      PathBuf::from("dist"),
    ] {
      if candidate.join("index.html").is_file() {
        return Ok(Self {
          source: AssetSource::Directory(candidate),
          cache: Mutex::new(HashMap::new()),
        });
      }
    }

    Err("Không tìm thấy gói dữ liệu ngoại tuyến của ChemDex (chemdex-assets.pak / dist).".into())
  }

  fn open_zip_section(path: PathBuf, start: u64, len: u64) -> Result<Self, String> {
    let reader = SectionReader::open(&path, start, len).map_err(|e| format!("open archive: {e}"))?;
    let mut archive = ZipArchive::new(reader).map_err(|e| format!("parse zip: {e}"))?;
    let mut index = HashMap::with_capacity(archive.len());
    for i in 0..archive.len() {
      if let Ok(entry) = archive.by_index_raw(i) {
        if !entry.is_dir() {
          let norm = normalize_key(entry.name());
          index.insert(norm, i);
        }
      }
    }
    Ok(Self {
      source: AssetSource::ZipSection {
        index,
        archive: Mutex::new(archive),
      },
      cache: Mutex::new(HashMap::new()),
    })
  }

  pub fn file_count(&self) -> usize {
    match &self.source {
      AssetSource::ZipSection { index, .. } => index.len(),
      AssetSource::Directory(_) => 0,
    }
  }

  fn read_exact(&self, key: &str) -> Option<Arc<Vec<u8>>> {
    if let Some(hit) = self.cache.lock().get(key) {
      return Some(Arc::clone(hit));
    }

    let bytes = match &self.source {
      AssetSource::ZipSection { index, archive, .. } => {
        let &idx = index.get(key)?;
        let mut guard = archive.lock();
        let mut file = guard.by_index(idx).ok()?;
        let mut buf = Vec::with_capacity(file.size().min(16 * 1024 * 1024) as usize);
        file.read_to_end(&mut buf).ok()?;
        buf
      }
      AssetSource::Directory(root) => {
        let joined = root.join(key.replace('/', "\\"));
        if !joined.is_file() {
          return None;
        }
        fs::read(&joined).ok()?
      }
    };

    let arc = Arc::new(bytes);
    if arc.len() <= 512 * 1024 {
      let mut c = self.cache.lock();
      if c.len() > 256 {
        c.clear();
      }
      c.insert(key.to_string(), Arc::clone(&arc));
    }
    Some(arc)
  }

  pub fn resolve(&self, raw_path: &str) -> Option<(String, &'static str, Arc<Vec<u8>>)> {
    let decoded = percent_decode(raw_path);
    let clean = normalize_key(&decoded);

    // Prevent path traversal
    if clean.split('/').any(|seg| seg == "..") {
      return None;
    }

    // Deduplicated library assets: serve /trung-tam/assets/library/* from /assets/library/*
    if let Some(rest) = clean.strip_prefix("trung-tam/assets/library/") {
      let dedup = format!("assets/library/{rest}");
      if let Some(bytes) = self.read_exact(&dedup) {
        let mime = mime_for(&dedup);
        return Some((dedup, mime, bytes));
      }
    }

    let candidates: Vec<String> = if clean.is_empty() {
      vec!["index.html".into()]
    } else {
      let mut v = vec![clean.clone(), format!("{clean}/index.html")];
      if !clean.contains('.') {
        v.push(format!("{clean}.html"));
      }
      // SPA fallbacks for React sub-apps
      for spa in [
        "trung-tam",
        "lab-3d",
        "lab-2d",
        "lab-safety",
        "dau-truong",
        "tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh",
        "tien-ich/phuong-trinh/chuoi-phan-ung",
      ] {
        if clean == spa || clean.starts_with(&format!("{spa}/")) {
          v.push(format!("{spa}/index.html"));
        }
      }
      v
    };

    for cand in candidates {
      if let Some(bytes) = self.read_exact(&cand) {
        let mime = mime_for(&cand);
        return Some((cand, mime, bytes));
      }
    }
    None
  }
}

fn find_appended_zip(path: &Path) -> io::Result<Option<(u64, u64)>> {
  let mut file = File::open(path)?;
  let file_len = file.metadata()?.len();
  if file_len < 16 {
    return Ok(None);
  }
  file.seek(SeekFrom::End(-16))?;
  let mut trailer = [0u8; 16];
  file.read_exact(&mut trailer)?;
  if &trailer[8..16] != DATA_TRAILER_MAGIC {
    return Ok(None);
  }
  let zip_len = u64::from_le_bytes(trailer[0..8].try_into().unwrap());
  if zip_len == 0 || zip_len + 16 > file_len {
    return Ok(None);
  }
  let zip_start = file_len - 16 - zip_len;
  Ok(Some((zip_start, zip_len)))
}

fn normalize_key(path: &str) -> String {
  path
    .replace('\\', "/")
    .trim_matches('/')
    .to_ascii_lowercase()
}

fn percent_decode(input: &str) -> String {
  let bytes = input.as_bytes();
  let mut out = Vec::with_capacity(bytes.len());
  let mut i = 0;
  while i < bytes.len() {
    if bytes[i] == b'%' && i + 2 < bytes.len() {
      if let (Some(hi), Some(lo)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2])) {
        out.push((hi << 4) | lo);
        i += 3;
        continue;
      }
    }
    out.push(bytes[i]);
    i += 1;
  }
  String::from_utf8_lossy(&out).into_owned()
}

fn hex_val(b: u8) -> Option<u8> {
  match b {
    b'0'..=b'9' => Some(b - b'0'),
    b'a'..=b'f' => Some(b - b'a' + 10),
    b'A'..=b'F' => Some(b - b'A' + 10),
    _ => None,
  }
}

pub fn mime_for(path: &str) -> &'static str {
  let lower = path.to_ascii_lowercase();
  if lower.ends_with(".html") || lower.ends_with(".htm") {
    "text/html; charset=utf-8"
  } else if lower.ends_with(".js") || lower.ends_with(".mjs") {
    "text/javascript; charset=utf-8"
  } else if lower.ends_with(".css") {
    "text/css; charset=utf-8"
  } else if lower.ends_with(".json") || lower.ends_with(".webmanifest") {
    "application/json; charset=utf-8"
  } else if lower.ends_with(".wasm") {
    "application/wasm"
  } else if lower.ends_with(".svg") {
    "image/svg+xml"
  } else if lower.ends_with(".png") {
    "image/png"
  } else if lower.ends_with(".jpg") || lower.ends_with(".jpeg") {
    "image/jpeg"
  } else if lower.ends_with(".webp") {
    "image/webp"
  } else if lower.ends_with(".ico") {
    "image/x-icon"
  } else if lower.ends_with(".woff2") {
    "font/woff2"
  } else if lower.ends_with(".woff") {
    "font/woff"
  } else if lower.ends_with(".ttf") {
    "font/ttf"
  } else if lower.ends_with(".mp3") {
    "audio/mpeg"
  } else if lower.ends_with(".mp4") || lower.ends_with(".m4v") {
    "video/mp4"
  } else if lower.ends_with(".webm") {
    "video/webm"
  } else if lower.ends_with(".wav") {
    "audio/wav"
  } else if lower.ends_with(".glb") {
    "model/gltf-binary"
  } else if lower.ends_with(".gltf") {
    "model/gltf+json"
  } else if lower.ends_with(".obj") || lower.ends_with(".mtl") || lower.ends_with(".sdf") || lower.ends_with(".mol") || lower.ends_with(".xyz") || lower.ends_with(".cif") {
    "text/plain; charset=utf-8"
  } else if lower.ends_with(".txt") || lower.ends_with(".md") {
    "text/plain; charset=utf-8"
  } else {
    "application/octet-stream"
  }
}

pub struct LocalHttpServer {
  pub port: u16,
  stop: Arc<AtomicBool>,
}

impl LocalHttpServer {
  pub fn start(store: Arc<AssetStore>) -> Result<Self, String> {
    // Prefer deterministic port 47129 so localStorage/IndexedDB persist across launches;
    // gracefully fall back to OS-assigned ephemeral port if already taken.
    let listener = TcpListener::bind(SocketAddr::from(([127, 0, 0, 1], 47129)))
      .or_else(|_| TcpListener::bind(SocketAddr::from(([127, 0, 0, 1], 0))))
      .map_err(|e| format!("bind local HTTP server: {e}"))?;
    let port = listener
      .local_addr()
      .map_err(|e| format!("local_addr: {e}"))?
      .port();
    let _ = listener.set_nonblocking(true);

    let stop = Arc::new(AtomicBool::new(false));
    let stop_bg = Arc::clone(&stop);

    thread::spawn(move || {
      while !stop_bg.load(Ordering::Relaxed) {
        match listener.accept() {
          Ok((stream, _)) => {
            let store_clone = Arc::clone(&store);
            thread::spawn(move || handle_connection(stream, store_clone));
          }
          Err(ref e) if e.kind() == io::ErrorKind::WouldBlock => {
            thread::sleep(Duration::from_millis(2));
          }
          Err(_) => {
            thread::sleep(Duration::from_millis(10));
          }
        }
      }
    });

    Ok(Self { port, stop })
  }

  pub fn base_url(&self) -> String {
    format!("http://127.0.0.1:{}", self.port)
  }
}

impl Drop for LocalHttpServer {
  fn drop(&mut self) {
    self.stop.store(true, Ordering::Relaxed);
  }
}

fn handle_connection(mut stream: TcpStream, store: Arc<AssetStore>) {
  // CRITICAL on Windows: accepted sockets inherit non-blocking mode from listener!
  // Switch back to blocking mode so large JS/WASM assets (>64KB) never fail with WouldBlock.
  let _ = stream.set_nonblocking(false);
  let _ = stream.set_nodelay(true);
  let _ = stream.set_read_timeout(Some(Duration::from_secs(10)));
  let _ = stream.set_write_timeout(Some(Duration::from_secs(30)));

  let mut reader = BufReader::new(match stream.try_clone() {
    Ok(s) => s,
    Err(_) => return,
  });

  // Support HTTP/1.1 keep-alive (up to 64 requests per socket) for ultra-fast asset loading!
  for _ in 0..64 {
    let mut request_line = String::new();
    match reader.read_line(&mut request_line) {
      Ok(0) | Err(_) => return,
      Ok(_) => {}
    }
    let trimmed = request_line.trim();
    if trimmed.is_empty() {
      continue;
    }

    let mut parts = trimmed.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let raw_target = parts.next().unwrap_or("/");

    // Drain request headers & detect Content-Length / Connection
    let mut content_length: usize = 0;
    let mut close_after = false;
    loop {
      let mut line = String::new();
      match reader.read_line(&mut line) {
        Ok(0) | Err(_) => return,
        Ok(_) => {
          let t = line.trim();
          if t.is_empty() {
            break;
          }
          if let Some((k, v)) = t.split_once(':') {
            if k.eq_ignore_ascii_case("content-length") {
              content_length = v.trim().parse().unwrap_or(0);
            } else if k.eq_ignore_ascii_case("connection") && v.to_ascii_lowercase().contains("close") {
              close_after = true;
            }
          }
        }
      }
    }
    if content_length > 0 && content_length <= 2 * 1024 * 1024 {
      let mut discard = vec![0u8; content_length];
      let _ = reader.read_exact(&mut discard);
    }

    let path_only = raw_target.split('?').next().unwrap_or("/");

    // Handle offline /api/* cleanly without stalling
    if path_only.starts_with("/api/") {
      let body = br#"{"offline":true,"error":"ChemDex offline desktop mode"}"#;
      let conn = if close_after { "close" } else { "keep-alive" };
      let header = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: {conn}\r\n\r\n",
        body.len()
      );
      if stream.write_all(header.as_bytes()).is_err() || stream.write_all(body).is_err() {
        return;
      }
      if close_after {
        return;
      }
      continue;
    }

    if method != "GET" && method != "HEAD" {
      let header = "HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
      let _ = stream.write_all(header.as_bytes());
      return;
    }

    let conn = if close_after { "close" } else { "keep-alive" };
    match store.resolve(path_only) {
      Some((_resolved, mime, bytes)) => {
        let cache_ctl = if mime.starts_with("text/html") {
          "no-cache"
        } else {
          "public, max-age=3600"
        };
        let header = format!(
          "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nCache-Control: {cache_ctl}\r\nAccess-Control-Allow-Origin: *\r\nConnection: {conn}\r\n\r\n",
          bytes.len()
        );
        if stream.write_all(header.as_bytes()).is_err() {
          return;
        }
        if method == "GET" && stream.write_all(&bytes).is_err() {
          return;
        }
      }
      None => {
        let body = b"404 Not Found";
        let header = format!(
          "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nConnection: {conn}\r\n\r\n",
          body.len()
        );
        if stream.write_all(header.as_bytes()).is_err()
          || (method == "GET" && stream.write_all(body).is_err())
        {
          return;
        }
      }
    }

    if close_after {
      return;
    }
  }
}
