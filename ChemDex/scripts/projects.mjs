import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";

export const root = path.resolve(import.meta.dirname, "..");
export const apps = {
  "lab-2d": "lab-2d",
  "lab-3d": "lab-3d",
  safety: "lab-safety",
  library: "trung-tam",
  arena: "dau-truong",
  ocr: "tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh",
  chain: "tien-ich/phuong-trinh/chuoi-phan-ung",
};
const cache = path.join(root, ".cache/build");
// Only visit the input trees chosen by the caller. Nested docs/ includes
// actual lessons in trung-tam/src/data/docs, not project documentation.
const ignore = new Set(["node_modules", ".git", ".cache"]);
export function fingerprint(paths, metadataOnly = false) {
  const hash = createHash("sha256");
  function visit(file) {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    hash.update(file + "\0");
    if (!stat) return hash.update("missing");
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(file).sort()) {
        if (!ignore.has(name) && !name.endsWith(".log"))
          visit(path.join(file, name));
      }
    } else {
      hash.update(
        metadataOnly ? stat.size + ":" + stat.mtimeMs : fs.readFileSync(file),
      );
    }
  }
  paths.forEach(visit);
  return hash.digest("hex");
}

export async function cachedBuild(name, key, output, task, force = false) {
  const stamp = path.join(cache, name + ".json");
  let previous;
  try {
    previous = JSON.parse(fs.readFileSync(stamp, "utf8"));
  } catch {
    /* first run or interrupted write */
  }
  const intact =
    !force &&
    previous &&
    fs.existsSync(output) &&
    previous.output === fingerprint([output], true);
  if (intact && previous.key === key) {
    console.log("[reuse] " + name);
    return;
  }
  const start = Date.now();
  await task(intact ? previous.key : null);
  if (!fs.existsSync(output)) throw new Error("Missing output for " + name);
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(
    stamp,
    JSON.stringify({ key, output: fingerprint([output], true) }),
  );
  console.log(
    "[built] " + name + " " + ((Date.now() - start) / 1000).toFixed(1) + "s",
  );
}

function npm(dir, args) {
  return new Promise((resolve, reject) => {
    const cli = process.env.npm_execpath;
    const child = spawn(
      cli ? process.execPath : "npm",
      cli ? [cli, ...args] : args,
      {
        cwd: dir,
        stdio: "inherit",
        shell: !cli && process.platform === "win32",
      },
    );
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              dir + " npm " + args.join(" ") + " failed (" + code + ")",
            ),
          ),
    );
  });
}

export async function buildApps({ force, only, install } = {}) {
  if (only && !Object.hasOwn(apps, only))
    throw new Error("Unknown app: " + only);
  const queue = only ? [only] : Object.keys(apps);
  const shared = fingerprint([
    "shared",
    "scripts/chemical-names.mjs",
    "scripts/projects.mjs",
    "package-lock.json",
  ]);
  const env = Object.entries(process.env)
    .filter(([name]) => name.startsWith("VITE_"))
    .sort();
  const concurrency = Number(process.env.CHEMDEX_JOBS || 2);
  if (!Number.isInteger(concurrency) || concurrency < 1)
    throw new Error("Invalid CHEMDEX_JOBS");
  async function worker() {
    while (queue.length) {
      const name = queue.shift();
      const dir = apps[name];
      const lock = fingerprint([
        dir + "/package.json",
        dir + "/package-lock.json",
      ]);
      const marker = path.join(cache, name + ".lock");
      fs.mkdirSync(cache, { recursive: true });
      if (
        install ||
        (process.env.CI && !fs.existsSync(marker)) ||
        !fs.existsSync(dir + "/node_modules/vite/package.json") ||
        (fs.existsSync(marker) && fs.readFileSync(marker, "utf8") !== lock)
      ) {
        await npm(dir, ["ci", "--no-audit", "--no-fund"]);
      }
      if (!fs.existsSync(marker) || fs.readFileSync(marker, "utf8") !== lock)
        fs.writeFileSync(marker, lock);
      if (install) continue;
      const inputs = fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((e) =>
          e.isDirectory()
            ? [
                "src",
                "public",
                "server",
                "lib",
                "components",
                "services",
                "utils",
              ].includes(e.name)
            : /\.(?:[cm]?[tj]sx?|json|css|html)$|^\.env/.test(e.name),
        )
        .map((e) => path.join(dir, e.name));
      const key =
        fingerprint(inputs.sort()) +
        shared +
        process.version +
        createHash("sha256").update(JSON.stringify(env)).digest("hex");
      await cachedBuild(
        name,
        key,
        dir + "/dist",
        async () => {
          await npm(dir, ["run", "build"]);
          if (
            !["index.html", "index.source.html"].some((f) =>
              fs.existsSync(dir + "/dist/" + f),
            )
          )
            throw new Error("Missing HTML: " + dir);
        },
        force,
      );
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, worker),
  );
}
