"use strict";

// Keep one editor, preview and settings panel across orientation changes.
const jump = el("nav");
jump.className = "jump";
const sidebar = document.querySelector("aside");
const toggle = button("Chỉnh nét và giấy", () => {
  toggle.setAttribute(
    "aria-expanded",
    String(sidebar.classList.toggle("expanded")),
  );
  toggle.textContent = sidebar.classList.contains("expanded")
    ? "Thu gọn"
    : "Chỉnh nét và giấy";
});
toggle.id = "expandOptions";
toggle.setAttribute("aria-expanded", "false");
sidebar.querySelector(".switcher").before(toggle);
for (const [name, selector] of [
  ["Bản thảo", ".editor"],
  ["Nét chữ", "aside"],
  ["Xem trang", ".center"],
]) {
  jump.append(
    button(name, () => document.querySelector(selector).scrollIntoView(), ""),
  );
}
document.querySelector("main").before(jump);
const paging = el("div");
paging.className = "paging";
const go = (delta) => async () => {
  if (!job || busyPick) return;
  await draw(page + delta);
  document.querySelector(".center").scrollIntoView();
};
const older = button("Trang trước", go(-1));
const newer = button("Trang tiếp", go(1));
const currentPage = el("strong");
paging.append(older, currentPage, newer);
$("viewport").after(paging);
// Keep the selected line in place while revealing the actions on a small screen.
const narrow = matchMedia("(max-width: 940px)");
const actionsPanel = $("selectionTools");
function placeActions() {
  if (narrow.matches) paging.after(actionsPanel);
  else document.querySelector(".region").append(actionsPanel);
}
placeActions();
narrow.addEventListener("change", placeActions);
$("hits").addEventListener(
  "touchend",
  (event) => {
    if (event.cancelable) event.preventDefault();
  },
  { passive: false },
);
new MutationObserver(() => {
  paging.hidden = !job || job.count <= 1;
  older.disabled = $("prev").disabled;
  newer.disabled = $("next").disabled;
  currentPage.textContent = $("pnum").textContent;
}).observe($("pnum"), { childList: true });
paging.hidden = true;
$("modal").addEventListener("close", () => {
  $("modal").scrollTop = 0;
});
const handKey = "netviet.trainingDraft";
let fromPad = false;
function trainingView(title) {
  const body = modal(title);
  $("modal").scrollTop = 0;
  return body;
}
window.trainingOptions = (body) => {
  fromPad = false;
  const methods = el("div");
  methods.className = "methods";
  const hand = button("Viết trên màn hình", handwriting, "primary");
  hand.id = "handwriting";
  const photo = button("Quét bằng camera", photos);
  photo.id = "photos";
  methods.append(hand, photo);
  body.append(
    methods,
    el(
      "p",
      "Mẫu chữ được xử lý trên thiết bị này. Bạn cũng có thể dùng phiếu PDF bên dưới.",
    ),
  );
};
function showReview(result) {
  scanId = result.id;
  review(result.cells);
  $("modal").scrollTop = 0;
  if (fromPad) {
    $("trainNow").addEventListener("trained", () =>
      sessionStorage.removeItem(handKey),
    );
    const back = button("Tiếp tục viết", () => {
      discard();
      handwriting();
    });
    $("repair").after(back);
  }
}
function handwriting() {
  fromPad = true;
  let samples = {};
  try {
    samples = JSON.parse(sessionStorage.getItem(handKey) || "{}");
  } catch {}
  const list = [
    ...prompts.filter((c) => c.required),
    ...prompts.filter((c) => !c.required),
  ];
  const required = list.filter((c) => c.required);
  const body = trainingView("Viết trên màn hình");
  const storageWarning = el("div");
  storageWarning.className = "msg bad";
  storageWarning.hidden = true;
  const picker = el("select"),
    progress = el("div"),
    guide = el("p"),
    msg = el("div");
  picker.id = "letter";
  picker.setAttribute("aria-label", "Mẫu cần viết");
  progress.className = "msg";
  msg.className = "msg bad";
  for (const c of list) picker.add(new Option("", c.key));
  body.append(progress, picker, guide);
  const pad = inkPad(body);
  const actions = row();
  const previous = button("Trước", () => open(Math.max(0, index - 1)));
  const next = button(
    "Lưu và tiếp",
    () => {
      if (!save()) return;
      const missing = list.findIndex((c) => c.required && !samples[c.key]);
      open(missing < 0 ? Math.min(index + 1, list.length - 1) : missing);
    },
    "primary",
  );
  next.id = "nextLetter";
  const submit = button(
    "Kiểm tra mẫu",
    async () => {
      if (submit.disabled) return;
      const current = ++run;
      submit.disabled = true;
      msg.textContent = "Đang nhận nét chữ…";
      try {
        const result = await api("handwriting", { samples });
        if (current === run) showReview(result);
      } catch (e) {
        msg.textContent = e.message;
        submit.disabled = false;
      }
    },
    "primary",
  );
  submit.id = "reviewHand";
  const reset = button("Xóa nháp", () => {
    if (!confirm("Xóa các mẫu đang viết trong thẻ này?")) return;
    samples = {};
    sessionStorage.removeItem(handKey);
    open(0);
  });
  actions.append(previous, next);
  body.append(msg, storageWarning);
  row().append(button("Quay lại", window.startTraining), reset, submit);
  body.append(
    el(
      "p",
      "Bấm Lưu và tiếp sau mỗi ô. Mẫu đã lưu còn trong thẻ này đến khi tạo hồ sơ. Có thể viết thêm số, từ và nét nối sau 63 mẫu bắt buộc.",
    ),
  );
  let index = 0;
  function save() {
    const pixels = pad.ctx.getImageData(0, 0, 540, 340).data;
    let count = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 60) count++;
    if (count < 12) {
      msg.textContent = "Hãy viết mẫu vào khung.";
      return false;
    }
    samples[list[index].key] = pad.png();
    try {
      sessionStorage.setItem(handKey, JSON.stringify(samples));
    } catch {
      storageWarning.hidden = false;
      storageWarning.textContent =
        "Hết chỗ lưu nháp. Hãy tạo hồ sơ trước khi đóng.";
    }
    return true;
  }
  async function open(n) {
    index = n;
    const c = list[index];
    const done = required.filter((v) => samples[v.key]).length;
    progress.textContent =
      done +
      " / " +
      required.length +
      " bắt buộc · " +
      (Object.keys(samples).length - done) +
      " bổ sung";
    submit.disabled = done < required.length;
    previous.disabled = !index;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      picker.options[i].text =
        (samples[v.key] ? "✓ " : "") +
        (v.mark ? "Dấu " : v.short ? "Viết tắt · " : "") +
        v.label +
        (v.required ? "" : " · bổ sung " + v.key);
    }
    picker.selectedIndex = index;
    guide.textContent = c.mark
      ? "Chỉ viết dấu thanh, không kèm chữ hay dấu chấm thừa."
      : c.short
        ? "Viết dạng rút gọn của cụm từ này."
        : "Viết mẫu ở giữa khung, chừa chỗ cho dấu và đuôi chữ.";
    msg.textContent = "";
    pad.reset();
    if (samples[c.key]) {
      const im = new Image();
      im.src = "data:image/png;base64," + samples[c.key];
      await im.decode();
      if (index === n) pad.reset(im);
    }
  }
  picker.onchange = () => open(picker.selectedIndex);
  const missing = required.findIndex((c) => !samples[c.key]);
  open(missing < 0 ? required.length : missing);
}
window.repairCell = (cell, onDone) => {
  const body = $("content");
  const prev = document.createDocumentFragment();
  prev.append(...body.childNodes);
  const pos = $("modal").scrollTop;
  const title = $("mtitle").textContent;
  trainingView("Viết lại · " + cell.label);
  const pad = inkPad(body);
  const msg = el("div");
  msg.className = "msg bad";
  body.append(msg);
  const current = run;
  function restore() {
    body.replaceChildren(prev);
    $("mtitle").textContent = title;
    $("modal").scrollTop = pos;
  }
  const save = button(
    "Dùng nét mới",
    async () => {
      save.disabled = true;
      try {
        const png = pad.png();
        const c = await api("repair", { id: scanId, key: cell.key, png });
        if (current !== run) return;
        Object.assign(cell, c);
        if (fromPad) {
          try {
            const samples = JSON.parse(sessionStorage.getItem(handKey) || "{}");
            samples[c.key] = png;
            sessionStorage.setItem(handKey, JSON.stringify(samples));
          } catch {}
        }
        restore();
        onDone();
      } catch (e) {
        msg.textContent = e.message;
        save.disabled = false;
      }
    },
    "primary",
  );
  row().append(button("Hủy", restore), save);
};
function photos() {
  const body = trainingView("Quét phiếu NV4");
  const images = [],
    corners = [],
    urls = [];
  let index = 0;
  const capture = el("input"),
    library = el("input");
  for (const input of [capture, library]) {
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;
    input.onchange = async () => {
      const files = [...input.files];
      input.value = "";
      if (images.length + files.length > 4)
        return (msg.textContent = "Tối đa 4 ảnh.");
      busy(true);
      try {
        for (const f of files) {
          const photo = new Image(),
            url = URL.createObjectURL(f);
          photo.src = url;
          try {
            await photo.decode();
          } finally {
            URL.revokeObjectURL(url);
          }
          const k = Math.min(1, 2673 / Math.max(photo.width, photo.height));
          const c = el("canvas");
          c.width = Math.round(photo.width * k);
          c.height = Math.round(photo.height * k);
          c.getContext("2d").drawImage(photo, 0, 0, c.width, c.height);
          const blob = await new Promise((resolve) =>
            c.toBlob(resolve, "image/jpeg", 0.96),
          );
          c.width = 0;
          images.push(new Uint8Array(await blob.arrayBuffer()));
          urls.push(URL.createObjectURL(blob));
          corners.push([]);
          index = images.length - 1;
        }
        msg.textContent = "";
      } catch {
        msg.textContent = "Không đọc được ảnh. Hãy dùng JPG hoặc PNG.";
      } finally {
        busy(false);
        show();
      }
    };
  }
  capture.setAttribute("capture", "environment");
  library.multiple = true;
  capture.id = "camera";
  library.id = "library";
  const controls = row();
  controls.append(
    button("Chụp ảnh", () => capture.click(), "primary"),
    button("Chọn ảnh", () => library.click()),
  );
  const tabs = el("div"),
    frame = el("div"),
    guide = el("p"),
    msg = el("div");
  tabs.className = "tabs";
  frame.className = "photoFrame";
  msg.className = "msg bad";
  body.append(
    capture,
    library,
    el(
      "p",
      "Chụp thẳng, đủ sáng, trọn 4 mốc đen và mã trang. Bắt đầu với trang 1. Có thể thêm tối đa 3 trang khác.",
    ),
    tabs,
    frame,
    guide,
    msg,
  );
  const reset = button("Đặt lại góc", () => {
    corners[index] = [];
    show();
  });
  const remove = button("Bỏ ảnh", () => {
    images.splice(index, 1);
    URL.revokeObjectURL(urls.splice(index, 1)[0]);
    corners.splice(index, 1);
    index = Math.max(0, index - 1);
    show();
  });
  const scan = button(
    "Đọc phiếu",
    async () => {
      const current = ++run;
      busy(true);
      msg.textContent = "Đang căn ảnh và đọc các ô…";
      try {
        const result = await api("photos", { images, corners });
        if (run === current) {
          cleanup();
          showReview(result);
        }
      } catch (e) {
        msg.textContent = e.message + " Có thể chọn góc thủ công trên ảnh.";
      } finally {
        busy(false);
        if (frame.isConnected) show();
      }
    },
    "primary",
  );
  scan.id = "scanPhotos";
  row().append(reset, remove, scan);
  body.append(
    button("Quay lại", () => {
      cleanup();
      window.startTraining();
    }),
  );
  function cleanup() {
    urls.forEach((url) => URL.revokeObjectURL(url));
    $("modal").removeEventListener("close", cleanup);
  }
  $("modal").addEventListener("close", cleanup);
  function busy(value) {
    body.inert = value;
  }
  function show() {
    tabs.replaceChildren();
    frame.replaceChildren();
    reset.hidden =
      remove.hidden =
      scan.hidden =
      frame.hidden =
      tabs.hidden =
      guide.hidden =
        !images.length;
    if (!images.length) return;
    scan.disabled = corners.some((p) => p.length > 0 && p.length < 4);
    for (let i = 0; i < images.length; i++)
      tabs.append(
        button(
          "Ảnh " + (i + 1),
          () => {
            index = i;
            show();
          },
          index === i ? "active" : "",
        ),
      );
    const points = corners[index],
      img = el("img");
    img.src = urls[index];
    img.alt = "Ảnh phiếu " + (index + 1);
    frame.append(img);
    const names = ["trên trái", "trên phải", "dưới trái", "dưới phải"];
    function mark() {
      reset.disabled = !points.length;
      scan.disabled = corners.some((p) => p.length > 0 && p.length < 4);
      guide.textContent = !points.length
        ? "Tự căn góc khi đọc. Nếu ảnh nghiêng, chạm tâm mốc đen trên trái để tự căn."
        : points.length === 4
          ? "Đã chọn đủ bốn góc."
          : "Chạm tâm mốc " +
            names[points.length] +
            " theo chiều đọc của phiếu.";
    }
    function dot([x, y]) {
      const pin = el("b");
      pin.style.left = 100 * x + "%";
      pin.style.top = 100 * y + "%";
      frame.append(pin);
    }
    points.forEach(dot);
    img.onclick = (e) => {
      if (points.length === 4) return;
      const r = img.getBoundingClientRect();
      points.push([
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      ]);
      dot(points.at(-1));
      mark();
    };
    mark();
  }
  show();
}
