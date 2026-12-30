import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export function packageTools(dir) {
  const files = ["index.html", "nguyen-to.html", "manifest.webmanifest"];
  for (const root of [
    "tien-ich",
    "dau-truong",
    "assets/periodic-table/minerals",
    "web",
    "vendor",
    "css",
    "platform",
    "shared",
    "assets/fonts",
    "assets/icon",
    "data",
    "js",
  ]) {
    for (const file of fs.globSync(root + "/**/*", { cwd: dir })) {
      if (
        !/\.(html|m?js|css|json|woff2?|ttf|png|svg|ico|webp|sdf|mol|xyz|cif|gz|wasm)$/i.test(
          file,
        ) ||
        /study-|library-|audit|editor|\.test\./.test(file)
      )
        continue;
      if (fs.statSync(path.join(dir, file)).isFile())
        files.push(file.replaceAll("\\", "/"));
    }
  }
  const hash = createHash("sha256");
  const checksums = {};
  let bytes = 0;
  const urls = files.sort().map((file) => {
    const data = fs.readFileSync(path.join(dir, file));
    hash.update(file).update(data);
    bytes += data.length;
    const url = "/" + file.replace(/index\.html$/, "");
    checksums[url] = createHash("sha256").update(data).digest("hex");
    return url;
  });
  const source = fs.readFileSync("sw.js", "utf8");
  const version = hash.update(source).digest("hex").slice(0, 20);
  fs.writeFileSync(
    path.join(dir, "sw.js"),
    "self.bundle=" + JSON.stringify({ version, bytes, urls, checksums }) + ";\n" + source,
  );
  console.log("Offline tools", urls.length, bytes, "bytes");
}
