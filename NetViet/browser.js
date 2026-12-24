const isBuiltIn = (name) => Object.hasOwn(bundled, name);
const localSuffix = " (máy)";
const isSample = (name) => ["Mali", "Patrick Hand"].includes(name);
window.netViet = (() => {
  const typedName = "Đánh máy";
  const defaults = {
    size: 3.15,
    step: 10,
    margin: 22,
    darkness: 1.08,
    lined: true,
    allowed: [],
    title: false,
    justify: true,
    indent: 10,
    seed: 152,
    variation: 1,
    color: "#073085",
    bleed: 0,
    ink_spread: 0,
    ink_blur: 0,
  };
  const canvas = () => document.createElement("canvas");
  const blob = (c, mime = "image/png") =>
    new Promise((resolve, reject) =>
      c.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Không thể tạo ảnh."))),
        mime,
        0.96,
      ),
    );
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open("netviet-web", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("profiles", { keyPath: "name" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  async function store(method, ...args) {
    const connection = await db;
    return new Promise((resolve, reject) => {
      const tx = connection.transaction(
        "profiles",
        method === "add" ? "readwrite" : "readonly",
      );
      const req = tx.objectStore("profiles")[method](...args);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () =>
        reject(
          Error("Không lưu được hồ sơ. Kiểm tra dung lượng và tên hồ sơ."),
        );
    });
  }
  async function profileFiles(name) {
    if (isBuiltIn(name)) return { name, path: bundled[name].path };
    const key = name.endsWith(localSuffix)
      ? name.slice(0, -localSuffix.length)
      : name;
    const files = await store("get", key);
    if (!files) throw Error("Không có hồ sơ này.");
    return { ...files, name };
  }
  let worker,
    seq = 0,
    loaded,
    active;
  const calls = new Map();
  function engine(op, args, files, scans) {
    if (!worker) {
      toast("Đang chuẩn bị nét chữ lần đầu…");
      worker = new Worker("./worker.js?v=6");
      worker.onmessage = ({ data: { id, result, error } }) => {
        const cb = calls.get(id);
        calls.delete(id);
        if (error) cb.reject(Error(error));
        else cb.resolve(result);
      };
      worker.onerror = () => {
        for (const cb of calls.values())
          cb.reject(Error("Không mở được bộ học chữ. Hãy tải lại trang."));
        calls.clear();
        worker.terminate();
        worker = null;
        loaded = null;
      };
    }
    return new Promise((resolve, reject) => {
      calls.set(++seq, { resolve, reject });
      worker.postMessage({ id: seq, op, args, files, scans });
    });
  }
  async function scan(data) {
    const pdf = await import("./lib/pdf.min.mjs");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "./lib/pdf.worker.min.mjs",
      location.href,
    ).href;
    const doc = await pdf.getDocument({
      data: bytes(data),
      isEvalSupported: false,
    }).promise;
    try {
      if (doc.numPages > 4) throw Error("Phiếu NV4 tối đa 4 trang.");
      const scans = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i),
          c = canvas(),
          v = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({
          scale: 2673 / Math.max(v.width, v.height),
        });
        c.width = viewport.width;
        c.height = viewport.height;
        await p.render({ canvasContext: c.getContext("2d"), viewport }).promise;
        scans.push(new Uint8Array(await (await blob(c)).arrayBuffer()));
        c.width = 0;
      }
      return engine("scan", { count: scans.length }, null, scans);
    } finally {
      await doc.destroy();
    }
  }
  function docx(data) {
    const xml = fflate.unzipSync(bytes(data), {
      filter: (f) => f.name === "word/document.xml" && f.originalSize < 32e6,
    })["word/document.xml"];
    if (!xml) throw Error("Tệp Word không hợp lệ hoặc quá lớn.");
    const doc = new DOMParser().parseFromString(
      fflate.strFromU8(xml),
      "application/xml",
    );
    return {
      text: Array.from(doc.getElementsByTagNameNS("*", "p"), (p) => {
        const style =
          p.getElementsByTagNameNS("*", "pStyle")[0]?.getAttribute("w:val") ||
          "";
        return (
          (/^(Title|Heading)/i.test(style) ? "# " : "") +
          Array.from(
            p.getElementsByTagNameNS("*", "t"),
            (n) => n.textContent,
          ).join("")
        );
      }).join("\n"),
    };
  }
  function download(url, name) {
    const a = document.createElement("a");
    a.download = name;
    a.href = url;
    a.click();
    if (url.startsWith("blob:"))
      setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function random(seed) {
    return () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 - 0.5;
  }
  async function layout(d) {
    const c = d.cfg,
      type = d.profile === typedName;
    const family = type
      ? { times: "Times New Roman", arial: "Arial", calibri: "Calibri" }[c.font]
      : d.profile;
    const em = type
      ? (c.pt * 25.4) / 72
      : c.size * (family === "Mali" ? 1.68 : 1.95);
    if (!type)
      await document.fonts.load('64px "' + family + '"', "Nét Việt ăâêôơưđấớỳ");
    const ctx = canvas().getContext("2d");
    const step = Math.max(c.step, type ? em * 1.42 : c.size * 3.05),
      pages = [[]],
      rand = random(c.seed);
    let y = 23,
      lines = 0;
    for (let block of d.text.normalize("NFC").split(/\r?\n/)) {
      block = block.trim();
      if (!block) {
        if (lines) y += step;
        continue;
      }
      const head = block.startsWith("# ") || (!lines && c.title);
      const size = em * (head ? 1.12 : 1);
      ctx.font = (head && type ? "bold " : "") + '100px "' + family + '"';
      const gap =
        ((ctx.measureText(" ").width * size) / 100) * (type ? 1 : 1.28);
      const words = block
        .replace(/^# /, "")
        .split(/\s+/)
        .map((text) => ({
          text,
          w: (ctx.measureText(text).width * size) / 100,
        }));
      let index = 0;
      while (index < words.length) {
        if (y > 277) {
          pages.push([]);
          y = 23;
        }
        const indent = head || index ? 0 : c.indent,
          avail = 194 - c.margin - indent;
        let width = 0,
          row = [];
        while (index < words.length) {
          const word = words[index],
            next = width + (row.length ? gap : 0) + word.w;
          if (next > avail && row.length) break;
          word.sx = Math.min(1, avail / Math.max(word.w, 0.001));
          word.w *= word.sx;
          width = Math.min(avail, next);
          row.push(word);
          index++;
        }
        let x = c.margin + indent + (head ? (avail - width) / 2 : 0);
        const spacing =
          gap +
          (c.justify && !head && index < words.length && row.length > 1
            ? Math.min(gap * 0.65, (avail - width) / (row.length - 1))
            : 0);
        for (const word of row) {
          Object.assign(word, {
            x,
            y,
            size,
            head,
            zoom: 1,
            angle: rand(),
            tilt: rand(),
          });
          x += word.w + spacing;
        }
        pages.at(-1).push(row);
        lines++;
        y += step;
      }
    }
    return {
      id:
        crypto.randomUUID?.() ??
        crypto.getRandomValues(new Uint32Array(4)).join("-"),
      pages,
      c,
      family,
      type,
      step,
      lines,
      history: [],
      count: pages.length,
      abbr: 0,
    };
  }
  function fontWord(ctx, j, t) {
    ctx.font = (j.type && t.head ? "bold " : "") + '100px "' + j.family + '"';
    ctx.textAlign = "center";
    if (t.patch) {
      ctx.drawImage(
        t.patch,
        (-t.w * 50) / (t.sx * t.size),
        -82,
        (t.w * 100) / (t.sx * t.size),
        100,
      );
    } else {
      ctx.fillText(t.text, 0, 0);
      if (ctx.lineWidth > 1) ctx.strokeText(t.text, 0, 0);
    }
  }
  async function paint(j, n, dpi) {
    if (j.personal) return engine("page", { page: n, id: j.id, dpi });
    const { c, family, type, step } = j,
      k = dpi / 25.4,
      s = canvas();
    s.width = Math.round(210 * k);
    s.height = Math.round(297 * k);
    const ctx = s.getContext("2d");
    ctx.scale(k, k);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 211, 298);
    if (c.lined) {
      ctx.fillStyle = "#ceddec";
      for (let y = 23; y <= 277; y += step)
        ctx.fillRect(c.margin - 3, y, 199 - c.margin, 0.12);
    }
    ctx.fillStyle = ctx.strokeStyle = c.color;
    ctx.globalAlpha = type ? 1 : Math.min(1, c.darkness * 0.93);
    ctx.lineJoin = "round";
    const thick = type
      ? 0
      : Math.max(0, c.darkness - 1) * 0.13 +
        c.ink_spread * 0.066 +
        c.bleed * 0.46;
    if (!type && c.ink_blur)
      ctx.filter = "blur(" + c.ink_blur * k * 0.058 + "px)";
    for (const row of j.pages[n])
      for (const t of row) {
        ctx.save();
        const v = type ? 0 : c.variation;
        ctx.translate(t.x + t.w / 2, t.y);
        ctx.rotate(t.angle * v * 0.038);
        ctx.transform(
          t.zoom * t.sx,
          0,
          t.tilt * v * 0.11,
          t.zoom * (1 + t.angle * v * 0.055),
          0,
          0,
        );
        ctx.scale(t.size / 100, t.size / 100);
        ctx.lineWidth = thick ? (thick * 100) / t.size : 1;
        if (!t.erased) fontWord(ctx, j, t);
        ctx.restore();
      }
    const result = await blob(s, dpi === 301 ? "image/jpeg" : "image/png");
    s.width = 0;
    return result;
  }
  async function edit(j, op, d) {
    if (op === "revert") {
      const last = j.history.pop();
      if (!last) throw Error("Không còn thao tác để hoàn tác.");
      for (const [t, old] of last.items) Object.assign(t, old);
      return { page: last.page };
    }
    let selected = d.items.map(([i, k]) => j.pages[d.page][i][k]);
    const first = selected[0];
    if (op === "ink") {
      const layer = canvas();
      layer.width = Math.min(
        3000,
        Math.ceil((first.w * 300) / first.size / first.sx),
      );
      layer.height = 300;
      const ctx = layer.getContext("2d");
      ctx.translate(layer.width / 2, 246);
      ctx.scale((layer.width * first.size * first.sx) / (first.w * 100), 3);
      ctx.fillStyle = j.c.color;
      if (!first.erased) fontWord(ctx, j, first);
      return { src: layer.toDataURL(), label: first.text, base: 0.82 };
    }
    let patch;
    if (op === "retouch") {
      if (d.repeat)
        selected = j.pages.flat(2).filter((t) => t.text === first.text);
      if (!d.erase) {
        const im = new Image();
        im.src = "data:image/png;base64," + d.png;
        await im.decode();
        patch = canvas();
        patch.width = im.width;
        patch.height = im.height;
        const ctx = patch.getContext("2d");
        ctx.drawImage(im, 0, 0);
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = j.c.color;
        ctx.fillRect(0, 0, im.width, im.height);
      }
    }
    const items = selected.map((t) => [
      t,
      { patch: undefined, erased: false, ...t },
    ]);
    j.history.push({ items, page: d.page });
    if (j.history.length > 25) j.history.shift();
    for (const [t] of items) {
      if (op === "resize") t.zoom = d.scale;
      else if (op === "retouch") Object.assign(t, { patch, erased: !!d.erase });
      else {
        t.patch = undefined;
        t.erased = false;
        t.angle = Math.random() - 0.5;
        t.tilt = Math.random() - 0.5;
      }
    }
    return { page: d.page, changed: items.length };
  }
  async function save(j, d) {
    if (d.kind === "image") {
      download(URL.createObjectURL(await paint(j, d.page, 300)), d.filename);
      return { saved: true };
    }
    if (!window.jspdf)
      await new Promise((ok, fail) => {
        const script = document.createElement("script");
        script.onload = ok;
        script.onerror = () => fail(Error("Không tải được bộ xuất PDF."));
        script.src = "./lib/jspdf.umd.min.js";
        document.head.append(script);
      });
    const pdf = new jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    for (let i = 0; i < j.count; i++) {
      if (active !== j) throw Error("Bản thảo đã thay đổi, hãy xuất lại.");
      $("export").textContent = "Trang " + (i + 1) + " / " + j.count;
      if (i) pdf.addPage();
      const page = await paint(j, i, 300);
      const image = await createImageBitmap(page),
        s = canvas();
      s.width = image.width;
      s.height = image.height;
      s.getContext("2d").drawImage(image, 0, 0);
      image.close();
      const jpg = await blob(s, "image/jpeg");
      s.width = 0;
      pdf.addImage(
        new Uint8Array(await jpg.arrayBuffer()),
        "JPEG",
        0,
        0,
        210,
        297,
      );
    }
    download(URL.createObjectURL(pdf.output("blob")), d.filename);
    return { saved: true };
  }
  return async function api(op, d = {}) {
    if (op === "sample")
      return { text: (await (await fetch("./bep-lua.txt")).text()).trim() };
    if (op === "open") return docx(d.data);
    if (op === "save" && d.kind === "form")
      return download("./NetViet-NV4.pdf?v=3", d.filename);
    if (op === "scan") return scan(d.data);
    if (op === "photos")
      return engine(
        "scan",
        { count: d.images.length, corners: d.corners },
        null,
        d.images,
      );
    if (op === "handwriting" || op === "repair") return engine(op, d);
    if (op === "discard") return engine(op, d);
    if (op === "list")
      return {
        names: [
          ...Object.keys(bundled),
          "Patrick Hand",
          "Mali",
          ...(await store("getAllKeys").catch(() => [])).map((n) =>
            isBuiltIn(n) ? n + localSuffix : n,
          ),
          typedName,
        ],
      };
    if (op === "train" || op === "install") {
      if (
        Object.keys(bundled).some(
          (n) => n.toLowerCase() === d.name.trim().toLowerCase(),
        )
      )
        throw Error("Tên hồ sơ có sẵn. Hãy chọn tên khác.");
      if (await store("get", d.name)) throw Error("Tên hồ sơ đã tồn tại.");
      const result = await engine(op, d);
      await store("add", result.files);
      delete result.files;
      loaded = result.name;
      return result;
    }
    const personal = !isSample(d.profile) && d.profile !== typedName;
    if (op === "config") {
      let result;
      if (isBuiltIn(d.profile)) result = structuredClone(bundled[d.profile]);
      else if (personal) {
        const files = await profileFiles(d.profile);
        if (!files) throw Error("Không có hồ sơ này.");
        result = await engine(op, d, files);
        loaded = result.name;
      } else
        result = {
          name: d.profile,
          shorts: {},
          prefs: {
            ...defaults,
            ...(d.profile === typedName
              ? {
                  font: "times",
                  pt: 14,
                  step: 8,
                  lined: false,
                  color: "#19252d",
                }
              : {}),
          },
        };
      const prefs = localStorage.getItem("netviet.prefs." + d.profile);
      if (prefs) Object.assign(result.prefs, JSON.parse(prefs));
      return result;
    }
    if (op === "layout") {
      const version = revision;
      if (d.text.length > 80000)
        throw Error("Hãy chia văn bản thành các phần dưới 80.000 ký tự.");
      d = structuredClone(d);
      localStorage.setItem("netviet.prefs." + d.profile, JSON.stringify(d.cfg));
      if (personal) {
        const files =
          loaded === d.profile ? null : await profileFiles(d.profile);
        const result = await engine(op, d, files);
        if (meta.name !== d.profile || revision !== version) return result;
        active = { ...result, personal: true };
        loaded = d.profile;
      } else active = await layout(d);
      return active;
    }
    if (!active || active.id !== d.id)
      throw Error("Vui lòng đợi bản xem trước cập nhật.");
    if (op === "save") return save(active, d);
    if (op === "page") return paint(active, d.page, 144);
    if (active.personal) return engine(op, d);
    if (op === "positions")
      return {
        undo: active.history.length,
        boxes: active.pages[d.page].flatMap((row, i) =>
          row.map((t, k) => [
            i,
            k,
            (t.x + (t.w * (1 - t.zoom)) / 2) / 210,
            (t.y - t.size * t.zoom * 0.82) / 297,
            (t.w * t.zoom) / 210,
            (t.size * t.zoom) / 297,
          ]),
        ),
      };
    return edit(active, op, d);
  };
})();

document.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) e.preventDefault();
});
document.addEventListener("drop", async (e) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  if ($("modal").open) return;
  const files = [...e.dataTransfer.files];
  const m = files.find((f) => f.name === "model.json"),
    ink = files.find((f) => f.name === "ink.npz");
  if (m && ink) {
    if (m.size > 4000000 || ink.size > 40000000) return toast("Hồ sơ quá lớn.");
    const model = await m.text(),
      body = modal("Nhập hồ sơ chữ viết"),
      name = el("input");
    name.placeholder = "Tên hồ sơ mới";
    name.maxLength = 32;
    name.value = JSON.parse(model).name || "";
    body.append(
      el(
        "p",
        "Hồ sơ sẽ được lưu trong trình duyệt này. Chỉ nhập tệp từ nguồn tin cậy.",
      ),
    );
    const status = el("p");
    const save = button(
      "Thêm và sử dụng",
      async () => {
        if (!name.value.trim()) return name.focus();
        save.disabled = true;
        status.textContent = "Đang mở bộ xử lý và kiểm tra nét chữ…";
        try {
          activate(
            await api("install", {
              name: name.value.trim(),
              model,
              ink: await encoded(ink),
            }),
          );
        } catch (err) {
          status.textContent = err.message;
          save.disabled = false;
        }
      },
      "primary",
    );
    row().append(name, save);
    body.append(status);
    name.focus();
  } else if (files.length === 1 && /\.(docx|txt)$/i.test(files[0].name)) {
    $("file").files = e.dataTransfer.files;
    $("file").dispatchEvent(new Event("change"));
  } else toast("Thả một tệp TXT, DOCX hoặc cả model.json và ink.npz.");
});
document.addEventListener("keydown", (e) => {
  if (!job || $("modal").open || e.target.matches("textarea,input,select"))
    return;
  if (e.key === "PageDown" || e.key === "PageUp") {
    e.preventDefault();
    $(e.key === "PageDown" ? "next" : "prev").click();
  }
});
