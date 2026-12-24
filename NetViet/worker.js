importScripts("./py/pyodide.js");
const ready = (async () => {
  const py = await loadPyodide({
    indexURL: new URL("./py/", location.href).href,
  });
  await py.loadPackage(["numpy", "pillow"]);
  py.FS.mkdirTree("/nv/data/profiles");
  py.FS.mkdirTree("/nv/engine");
  await Promise.all(
    ["host", "writer", "learn", "trainer", "bridge"].map(async (name) => {
      const res = await fetch("./py/" + name + ".py?v=6");
      if (!res.ok) throw Error("Thiếu bộ xử lý chữ viết.");
      py.FS.writeFile("/nv/engine/" + name + ".py", await res.text());
    }),
  );
  py.runPython(
    "import sys;sys.path.insert(0,'/nv/engine');from bridge import request",
  );
  return py;
})();
let queue = Promise.resolve();
onmessage = ({ data: { id, op, args, files, scans } }) => {
  queue = queue.then(async () => {
    try {
      const py = await ready,
        fs = py.FS;
      if (files) {
        const dir = "/nv/data/profiles/" + files.name;
        if (!fs.analyzePath(dir).exists) {
          if (files.path) {
            const load = async (file) => {
              const response = await fetch(files.path + file);
              if (!response.ok)
                throw Error(
                  "Không tải được hồ sơ " + files.name + ". Hãy thử lại.",
                );
              return new Uint8Array(await response.arrayBuffer());
            };
            [files.model, files.ink] = await Promise.all([
              load("model.json"),
              load("ink.npz"),
            ]);
          }
          fs.mkdir(dir);
          fs.writeFile(dir + "/model.json", files.model);
          fs.writeFile(dir + "/ink.npz", files.ink);
        }
      }
      if (scans)
        scans.forEach((bytes, i) => fs.writeFile("/scan" + i + ".png", bytes));
      let result;
      try {
        py.globals.set("raw", JSON.stringify([op, args]));
        result = JSON.parse(py.runPython("request(raw)"));
      } finally {
        py.globals.delete("raw");
        scans?.forEach((_, i) => fs.unlink("/scan" + i + ".png"));
      }
      if (op === "install" || op === "train") {
        const dir = "/nv/data/profiles/" + result.name;
        result.files = {
          name: result.name,
          model: fs.readFile(dir + "/model.json"),
          ink: fs.readFile(dir + "/ink.npz"),
        };
      }
      if (op === "page")
        result = new Blob([fs.readFile("/page.png")], { type: "image/png" });
      postMessage({ id, result });
    } catch (err) {
      postMessage({
        id,
        error: err.message
          .trim()
          .split("\n")
          .pop()
          .replace(/^\w+Error: /, ""),
      });
    }
  });
};
