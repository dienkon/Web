import { packageTools } from "./offline.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
import { buildViewer } from "./build-viewer.mjs";
import {
  chemicalSource,
  chemicalData,
  chemicalText,
  chemicalHtml,
} from "./chemical-names.mjs";
const root = path.resolve(import.meta.dirname, "..");
process.chdir(root);

import { apps, buildApps, cachedBuild, fingerprint } from "./projects.mjs";
import { auditLibrary } from "./audit-library.mjs";

const projects = Object.values(apps);
const force = process.argv.includes("--force");
const web = path.resolve(".cache/build/web");
const dist = path.resolve("dist");
const output = path.resolve(".cache/build/staging");
const start = Date.now();
function run(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: "inherit",
  });
  if (result.status !== 0)
    throw result.error ?? new Error("Failed: " + args.join(" "));
}
if (!process.argv.includes("--static-only")) await buildApps({ force });
for (const app of projects) {
  if (
    !["index.html", "index.source.html"].some((f) =>
      fs.existsSync(path.join(app, "dist", f)),
    )
  ) {
    throw new Error("Missing build: " + app + ". Run npm run build first.");
  }
}
const inputs = [
  "index.html",
  "src",
  "js",
  "data",
  "shared",
  "platform",
  "vite.config.mjs",
  "scripts/chemical-names.mjs",
  "package-lock.json",
  "tien-ich/index.html",
  "tien-ich/cau-truc-3d",
  ...fs.globSync("tien-ich/*/*/Page.jsx").map((f) => path.dirname(f)),
];
const webKey = fingerprint(inputs) + process.version;
await cachedBuild(
  "web",
  webKey,
  web,
  () => run(["node_modules/vite/bin/vite.js", "build"]),
  force,
);
const files = fs
  .readdirSync(root)
  .filter((f) => /\.(html|mp3|ico|svg|png|webmanifest)$/.test(f));
function buildStyles(output) {
  run([
    "node_modules/tailwindcss/lib/cli.js",
    "-c",
    "tailwind.config.cjs",
    "-i",
    "platform/tailwind.css",
    "-o",
    path.join(output, "css/utilities.css"),
    "--minify",
  ]);
}
const baseKey =
  fingerprint([
    "js",
    "data",
    "shared",
    "platform",
    "package-lock.json",
    "scripts/chemical-names.mjs",
    "trung-tam/src/data",
  ]) +
  fingerprint([
    "scripts/build-platform.mjs",
    "scripts/projects.mjs",
    "scripts/build-viewer.mjs",
    "scripts/3dmol-lifecycle.mjs",
    "scripts/audit-library.mjs",
    "sw.js",
    "scripts/offline.mjs",
    "tailwind.config.cjs",
    "css",
    "tien-ich/tat-ca.html",
  ]) +
  fingerprint(
    [
      ...files,
      "assets",
      "ket-qua-khao-sat",
      "vendor",
      "trung-tam/public/assets/library",
      ...projects.map((p) => p + "/dist"),
    ],
    true,
  );
const packageKey = baseKey + ":" + fingerprint([web], true);
await cachedBuild(
  "platform",
  packageKey,
  dist,
  async (previous) => {
    if (previous?.startsWith(baseKey + ":")) {
      // Write new hashed assets before their HTML entry points.
      buildStyles(dist);
      const oldFiles = fs.readdirSync(path.join(dist, "web"));
      fs.cpSync(path.join(web, "web"), path.join(dist, "web"), {
        recursive: true,
      });
      fs.cpSync(web, dist, {
        recursive: true,
        filter: (file) => file !== path.join(web, "web"),
      });
      fs.copyFileSync(
        path.join(dist, "index.html"),
        path.join(dist, "nguyen-to.html"),
      );
      for (const name of oldFiles)
        if (!fs.existsSync(path.join(web, "web", name)))
          fs.unlinkSync(path.join(dist, "web", name));
      packageTools(dist);
      console.log("[updated] React pages and utilities.css");
      return;
    }
    const audit = auditLibrary();
    if (audit.errors.length) throw Error(audit.errors.join("\n"));
    fs.rmSync(output, { recursive: true, force: true });
    fs.mkdirSync(output, { recursive: true });
    for (const project of projects) {
      const source = path.join(root, project, "dist");
      if (!fs.existsSync(source)) throw new Error(`Missing build: ${project}`);
      fs.cpSync(source, path.join(output, project), {
        recursive: true,
        filter: (p) => !/(?:\.map$|server\.cjs$|server\.js$)/.test(p),
      });
      const entry = path.join(output, project, "index.source.html");
      if (fs.existsSync(entry))
        fs.copyFileSync(entry, path.join(output, project, "index.html"));
      if (!fs.existsSync(path.join(output, project, "index.html")))
        throw new Error(`Missing HTML: ${project}`);
    }
    for (const folder of ["assets", "css", "js", "data", "shared"]) {
      if (fs.existsSync(folder))
        fs.cpSync(folder, path.join(output, folder), {
          recursive: true,
          filter: (p) => !/\.(?:ts|tsx|map)$/.test(p),
        });
    }
    // Normalize copied data and unbundled modules too, using the same rules as all
    // React builds. Source IDs, URLs, document routes and search aliases stay stable.
    function normalizeStatic(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          normalizeStatic(file);
          continue;
        }
        if (!/\.(?:json|m?js)$/.test(file)) continue;
        const text = fs.readFileSync(file, "utf8");
        const next = file.endsWith(".json")
          ? JSON.stringify(chemicalData(JSON.parse(text)), null, file.endsWith(".generated.json") ? undefined : 2) + "\n"
          : chemicalSource(text, file);
        if (next !== text) fs.writeFileSync(file, next);
      }
    }
    for (const folder of ["js", "data", "shared"])
      normalizeStatic(path.join(output, folder));
    fs.mkdirSync(path.join(output, "vendor/katex"), { recursive: true });
    fs.copyFileSync(
      "node_modules/katex/dist/katex.min.css",
      path.join(output, "vendor/katex/katex.min.css"),
    );
    fs.cpSync(
      "node_modules/katex/dist/fonts",
      path.join(output, "vendor/katex/fonts"),
      { recursive: true },
    );
    fs.copyFileSync(
      "node_modules/katex/dist/katex.mjs",
      path.join(output, "vendor/katex/katex.mjs"),
    );
    fs.copyFileSync(
      "node_modules/katex/dist/katex.min.js",
      path.join(output, "vendor/katex/katex.min.js"),
    );
    fs.mkdirSync(path.join(output, "vendor/katex/contrib"), {
      recursive: true,
    });
    fs.copyFileSync(
      "node_modules/katex/dist/contrib/mhchem.mjs",
      path.join(output, "vendor/katex/contrib/mhchem.mjs"),
    );
    fs.copyFileSync(
      "node_modules/katex/dist/contrib/mhchem.min.js",
      path.join(output, "vendor/katex/contrib/mhchem.min.js"),
    );
    // Bundle local FontAwesome & Lucide icons so desktop & Android builds work 100% offline
    if (fs.existsSync(path.join(root, "vendor/fontawesome"))) {
      fs.cpSync(
        path.join(root, "vendor/fontawesome"),
        path.join(output, "vendor/fontawesome"),
        { recursive: true },
      );
    }
    if (fs.existsSync(path.join(root, "vendor/lucide.min.js"))) {
      fs.copyFileSync(
        path.join(root, "vendor/lucide.min.js"),
        path.join(output, "vendor/lucide.min.js"),
      );
    }
    fs.mkdirSync(path.join(output, "css"), { recursive: true });
    fs.writeFileSync(
      path.join(output, "css/offline-fonts.css"),
      `/* Local offline-safe font fallbacks (zero external network fetches) */
:root {
  --font-sans: "Inter", "Segoe UI", "Roboto", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Mono", "Consolas", ui-monospace, monospace;
}
body {
  font-family: var(--font-sans);
}
code, pre, .font-mono {
  font-family: var(--font-mono);
}
`,
    );
    // Publish the library artwork without writing back into the source tree.
    const librarySrc = path.join(root, "trung-tam/public/assets/library");
    if (fs.existsSync(librarySrc)) {
      fs.cpSync(librarySrc, path.join(output, "assets/library"), {
        recursive: true,
      });
    }
    function copyStatic(directory, relative = "") {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const rel = path.posix.join(relative, entry.name),
          full = path.join(directory, entry.name);
        if (
          projects.includes(rel) ||
          (entry.isFile() && fs.existsSync(path.join(web, rel))) ||
          [
            "node_modules",
            "dist",
            ".git",
            "scripts",
            "docs",
            "api",
            "tests",
            "shared",
            "assets",
            "data",
            "js",
            "css",
          ].includes(entry.name)
        )
          continue;
        if (entry.isDirectory()) {
          if (
            relative === "tien-ich" ||
            rel === "tien-ich" ||
            relative.startsWith("tien-ich/") ||
            rel === "ket-qua-khao-sat"
          )
            copyStatic(full, rel);
        } else if (
          /\.(html|mp3|ico|svg|png|webmanifest)$/.test(entry.name) &&
          !/legacy|source|thi-nghiem/.test(entry.name)
        ) {
          fs.mkdirSync(path.dirname(path.join(output, rel)), {
            recursive: true,
          });
          fs.copyFileSync(full, path.join(output, rel));
        }
      }
    }
    copyStatic(root);
    if (fs.existsSync(path.join(root, "sw.js"))) {
      fs.copyFileSync(path.join(root, "sw.js"), path.join(output, "sw.js"));
    }
    if (fs.existsSync(path.join(root, "manifest.webmanifest"))) {
      fs.copyFileSync(
        path.join(root, "manifest.webmanifest"),
        path.join(output, "manifest.webmanifest"),
      );
    }
    fs.mkdirSync(path.join(output, "vendor"), { recursive: true });
    fs.copyFileSync(
      "node_modules/three/build/three.module.js",
      path.join(output, "vendor/three.module.js"),
    );
    await build({
      entryPoints: [
        "controls/OrbitControls",
        "loaders/GLTFLoader",
        "loaders/OBJLoader",
        "loaders/FBXLoader",
        "loaders/MTLLoader",
      ].map((name) => `node_modules/three/examples/jsm/${name}.js`),
      bundle: true,
      format: "esm",
      external: ["three"],
      outdir: path.join(output, "vendor"),
      minify: true,
    });
    await buildViewer(output);
    fs.copyFileSync(
      "platform/styles.css",
      path.join(output, "platform/styles.css"),
    );
    fs.copyFileSync(
      "platform/sidebar.css",
      path.join(output, "platform/sidebar.css"),
    );
    fs.mkdirSync(path.join(output, "licenses"), { recursive: true });
    fs.copyFileSync(
      "node_modules/three/LICENSE",
      path.join(output, "licenses/three.txt"),
    );
    fs.copyFileSync(
      "node_modules/katex/LICENSE",
      path.join(output, "licenses/katex.txt"),
    );
    fs.copyFileSync(
      "node_modules/3dmol/LICENSE",
      path.join(output, "licenses/3dmol.txt"),
    );
    fs.copyFileSync(
      "shared/element-properties.json",
      path.join(output, "licenses/element-property-attribution.json"),
    );
    buildStyles(output);
    function cleanHtml(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== "ket-qua-khao-sat") cleanHtml(p);
        } else if (e.name.endsWith(".html")) {
          let s = fs.readFileSync(p, "utf8");
          s = s
            .replace(
              /<script[^>]*src=["']https:\/\/cdn\.tailwindcss\.com[^"']*["'][^>]*><\/script>/g,
              '<link rel="stylesheet" href="/css/utilities.css">',
            )
            .replace(/<script>\s*(?:if \(window\.tailwind\) )?tailwind\.config\s*=[\s\S]*?<\/script>/g, "")
            // Rewrite external CDN assets to local bundled offline assets
            .replace(
              /https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/[^"']+\/css\/all\.min\.css/g,
              "/vendor/fontawesome/css/all.min.css",
            )
            .replace(
              /https:\/\/cdn\.jsdelivr\.net\/npm\/katex@[^"']+\/dist\/katex\.min\.css/g,
              "/vendor/katex/katex.min.css",
            )
            .replace(
              /https:\/\/cdn\.jsdelivr\.net\/npm\/katex@[^"']+\/dist\/katex\.min\.js/g,
              "/vendor/katex/katex.min.js",
            )
            .replace(
              /https:\/\/cdn\.jsdelivr\.net\/npm\/katex@[^"']+\/dist\/contrib\/mhchem\.min\.js/g,
              "/vendor/katex/contrib/mhchem.min.js",
            )
            .replace(
              /https:\/\/unpkg\.com\/lucide@[^"']*/g,
              "/vendor/lucide.min.js",
            )
            .replace(
              /<link[^>]*href=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"']*["'][^>]*>/g,
              "",
            )
            .replace(
              /<script[^>]*src=["']https:\/\/cdn\.jsdelivr\.net\/npm\/mathjax@[^"']*["'][^>]*><\/script>/g,
              "",
            );
          // Sub-apps can supply their own development icons, including inline SVG.
          s = s.replace(/<link\s+rel=["'](?:shortcut icon|icon|apple-touch-icon)["'](?:[^>"']|"[^"]*"|'[^']*')*>/gi, "")
            .replace("</head>", '<link rel="icon" type="image/png" sizes="32x32" href="/assets/icon/chemdex-32.png"><link rel="apple-touch-icon" sizes="180x180" href="/assets/icon/chemdex-180.png"></head>');
          if (!s.includes('href="/css/offline-fonts.css"')) {
            s = s.replace(
              "</head>",
              '<link rel="stylesheet" href="/css/offline-fonts.css"></head>',
            );
          }
          if (!/404|test-3d/.test(e.name)) {
            if (!s.includes('chemdex-theme-boot')) {
              // Set a usable initial palette even with blocked storage or a malformed preference.
              // Arena defaults to bright classroom light mode unless user explicitly chose dark.
              const themeBoot = `<script id="chemdex-theme-boot">(()=>{let theme=location.pathname.startsWith("/dau-truong")?"light":"dark";try{for(const key of ["chemdex:theme","chemdex_doc_theme","chem_theme"]){const raw=localStorage.getItem(key);if(raw==="light"||raw==='"light"'){theme="light";break}if(raw==="dark"||raw==='"dark"'){theme="dark";break}}}catch{}const el=document.documentElement;el.dataset.theme=theme;el.classList.toggle("dark",theme==="dark");el.classList.toggle("cd-light-mode",theme==="light");el.classList.toggle("light-mode",theme==="light")})()</script>`;
              s = s.replace("<head>", "<head>" + themeBoot);
            }
            if (
              p.includes(`${path.sep}tien-ich${path.sep}`) &&
              !s.includes('id="app"') &&
              !s.includes('id="root"')
            )
              s = s.replace("<body", '<body data-cd-standalone="true"');
            if (!s.includes('href="/platform/sidebar.css"'))
              s = s.replace(
                "</head>",
                '<link rel="stylesheet" href="/platform/sidebar.css"></head>',
              );
            if (!s.includes('rel="manifest"'))
              s = s.replace(
                "</head>",
                '<link rel="manifest" href="/manifest.webmanifest"></head>',
              );
            if (!s.includes('src="/platform/sidebar.js"'))
              s = s.replace(
                "</body>",
                '<script type="module" src="/platform/sidebar.js"></script></body>',
              );
          }
          fs.writeFileSync(p, chemicalHtml(s));
        } else if (e.name.endsWith(".css")) {
          const original = fs.readFileSync(p, "utf8");
          const cleaned = original.replace(
            /@import\s+url\(["']?https:\/\/fonts\.googleapis\.com[^)]*\)\s*;?/g,
            "",
          );
          if (cleaned !== original) fs.writeFileSync(p, cleaned);
        } else if (e.name.endsWith(".svg")) {
          const original = fs.readFileSync(p, "utf8"),
            normalized = chemicalText(original);
          if (normalized !== original) fs.writeFileSync(p, normalized);
        }
      }
    }
    cleanHtml(output);

    fs.cpSync(web, output, { recursive: true });
    fs.copyFileSync(
      path.join(output, "index.html"),
      path.join(output, "nguyen-to.html"),
    );
    packageTools(output);
    // Publish only after all compilers and validation have succeeded.
    const backup = path.join(root, ".cache/build/previous");
    const pauseBuf = new Int32Array(new SharedArrayBuffer(4));
    function renameWithRetry(from, to) {
      for (let attempt = 0; attempt < 6; attempt++) {
        try {
          fs.renameSync(from, to);
          return;
        } catch (err) {
          if (attempt === 5 || !["EPERM", "EBUSY", "EACCES"].includes(err?.code)) {
            if (["EPERM", "EBUSY", "EACCES"].includes(err?.code)) {
              err.message += " (stop any running scripts/preview.mjs or file watcher holding dist)";
            }
            throw err;
          }
          Atomics.wait(pauseBuf, 0, 0, 150 * (attempt + 1));
        }
      }
    }
    fs.rmSync(backup, { recursive: true, force: true });
    let swapped = false;
    if (fs.existsSync(dist)) {
      try {
        renameWithRetry(dist, backup);
        try {
          renameWithRetry(output, dist);
          swapped = true;
        } catch (error) {
          if (fs.existsSync(backup)) renameWithRetry(backup, dist);
          throw error;
        }
      } catch (err) {
        if (!["EPERM", "EBUSY", "EACCES"].includes(err?.code)) throw err;
        // Windows file watchers (IDE/AV) often hold the top-level `dist` directory handle
        // so renaming `dist` fails with EPERM while syncing inside `dist` succeeds cleanly.
        for (const entry of fs.readdirSync(dist)) {
          fs.rmSync(path.join(dist, entry), { recursive: true, force: true });
        }
        fs.cpSync(output, dist, { recursive: true, force: true });
        fs.rmSync(output, { recursive: true, force: true });
        swapped = true;
      }
    }
    if (!swapped) {
      renameWithRetry(output, dist);
    }
    fs.rmSync(backup, { recursive: true, force: true });
  },
  force,
);
console.log("ChemDex dist • " + ((Date.now() - start) / 1000).toFixed(1) + "s");
