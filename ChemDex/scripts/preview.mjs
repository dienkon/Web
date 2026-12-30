import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { loadEnvFile } from 'node:process';
for (const filename of ['.env.local', '.env']) {
  const target = path.resolve(import.meta.dirname, '..', filename);
  if (fs.existsSync(target)) loadEnvFile(target);
}
const root = path.resolve(import.meta.dirname, ".."),
  output = path.resolve(root, process.env.CHEMDEX_PREVIEW_DIR || "dist"),
  port = Number(process.env.PORT) || 4173;
const standalone = process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename;
if (standalone && (
  process.argv.includes("--rebuild") ||
  !fs.existsSync(path.join(output, "index.html"))
)) {
  const res = spawnSync(
    process.execPath,
    [path.join(root, "scripts/build-platform.mjs")],
    { cwd: root, stdio: "inherit" },
  );
  if (res.status !== 0) process.exit(res.status ?? 1);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".glb": "model/gltf-binary",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".sdf": "chemical/x-mdl-sdfile",
  ".cif": "chemical/x-cif",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".m4v": "video/mp4",
};
let api;
async function apiHandler() {
  if (!api) {
    const file = path.join(root, ".cache", "api", "preview.mjs");
    await build({
      entryPoints: [path.join(root, "api/dispatch.ts")],
      bundle: true,
      platform: "node",
      format: "esm",
      packages: "external",
      outfile: file,
    });
    api = (await import(pathToFileURL(file).href)).default;
  }
  return api;
}
export async function servePreview(req, res) {
  try {
    const url = new URL(req.url, "http://localhost");
    let pathname = decodeURIComponent(url.pathname);
    if (/^\/tien-ich\/phuong-trinh\/(?:index\.html)?$/.test(pathname)) {
      res.writeHead(307, {Location:"/tien-ich/"});
      return res.end();
    }
    if (pathname.startsWith("/api/")) {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > (/^\/api\/gemini\/(verify|community)\/?$/.test(pathname) ? 3048000 : 48000)) {
          res.writeHead(413);
          res.end("Payload too large");
          return;
        }
      }
      req.query = Object.fromEntries(url.searchParams);
      req.body = body ? JSON.parse(body) : {};
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (value) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(value));
        return res;
      };
      return await (
        await apiHandler()
      )(req, res);
    }
    if (["/thi-nghiem", "/thi-nghiem/", "/thi-nghiem.html"].includes(pathname)) {
      res.writeHead(302, { Location: "/lab-2d/" });
      return res.end();
    }
    if (pathname === "/lab" || pathname.startsWith("/lab/")) {
      res.writeHead(307, { Location: pathname === "/lab" ? "/lab-3d/" : pathname.replace(/^\/lab/, "/lab-3d") });
      return res.end();
    }
    if (pathname === "/tai-lieu-so" || pathname.startsWith("/tai-lieu-so/")) {
      const target = pathname.replace(/^\/tai-lieu-so\/?/, "/trung-tam/tai-lieu-so/") + (new URL(req.url, "http://localhost").search);
      res.writeHead(302, { Location: target });
      return res.end();
    }
    if (pathname.startsWith("/assets/library/")) {
      const rel = pathname.replace(/^\/assets\/library\//, "");
      const candidates = [
        path.join(output, "." + pathname),
        path.join(output, "assets/library", rel),
        path.join(root, "assets/library", rel),
        path.join(root, "public/assets/library", rel),
        path.join(root, "trung-tam/public/assets/library", rel),
        path.join(root, "trung-tam/dist/assets/library", rel),
        path.join(output, "trung-tam/assets/library", rel),
      ];
      for (const cand of candidates) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
          res.writeHead(200, {
            "Content-Type": mime[path.extname(cand)] ?? "image/svg+xml",
            "X-Content-Type-Options": "nosniff",
          });
          return fs.createReadStream(cand).pipe(res);
        }
      }
      // Guaranteed fallback for missing library/substance SVGs
      const fallback = path.join(root, "trung-tam/public/assets/library/covalent-bonds.svg");
      if (fs.existsSync(fallback)) {
        res.writeHead(200, {
          "Content-Type": "image/svg+xml",
          "X-Content-Type-Options": "nosniff",
        });
        return fs.createReadStream(fallback).pipe(res);
      }
    }
    let file = path.resolve(output, "." + pathname);
    if (file !== output && !file.startsWith(output + path.sep)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    if (/^\/dau-truong\/[^.]+$/.test(pathname))
      file = path.join(output,'dau-truong/index.html');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, "index.html");
    if (
      !fs.existsSync(file) &&
      /^\/trung-tam\/(tai-lieu-so|cong-dong)(\/|$)/.test(pathname)
    )
      file = path.join(output, "trung-tam/index.html");
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    const stat = fs.statSync(file);
    const contentType =
      mime[path.extname(file).toLowerCase()] ?? "application/octet-stream";
    const range = req.headers?.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (m) {
        const start = m[1] ? Number(m[1]) : Math.max(0, stat.size - Number(m[2]));
        const end = m[2] ? Math.min(stat.size - 1, Number(m[2])) : stat.size - 1;
        if (start >= 0 && start <= end && end < stat.size) {
          res.writeHead(206, {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${stat.size}`,
            "Accept-Ranges": "bytes",
            "Content-Length": end - start + 1,
            "X-Content-Type-Options": "nosniff",
          });
          if (req.method === "HEAD") return res.end();
          return fs.createReadStream(file, { start, end }).pipe(res);
        }
      }
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      return res.end();
    }
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Preview request failed" }));
  }
}
if(standalone) http.createServer(servePreview).listen(port, "127.0.0.1", () => {
  console.log(`ChemDex preview http://127.0.0.1:${port}`);
  console.log(`  • Bảng tuần hoàn : http://127.0.0.1:${port}/`);
  console.log(`  • Trung tâm Tiện ích : http://127.0.0.1:${port}/tien-ich/`);
  console.log(`  • Cấu trúc 3D : http://127.0.0.1:${port}/tien-ich/cau-truc-3d/`);
  console.log(`  • Tài liệu số : http://127.0.0.1:${port}/trung-tam/tai-lieu-so/`);
  console.log(`  • Phòng lab 2D / 3D : http://127.0.0.1:${port}/lab-2d/ | http://127.0.0.1:${port}/lab-3d/`);
});
