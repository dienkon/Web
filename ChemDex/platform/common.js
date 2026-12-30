import { mountSidebar } from './sidebar.js';
export const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .replaceAll("Đ", "D")
    .toLowerCase()
    .trim();
export const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const display = (value) =>
  value === null || value === undefined || value === ""
    ? "Chưa có dữ liệu"
    : String(value);
export function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(`chemdex:${key}`));
    if (
      value === null ||
      typeof value !== typeof fallback ||
      (Array.isArray(fallback) && !Array.isArray(value))
    )
      return fallback;
    return Array.isArray(fallback)
      ? value.filter((item) => typeof item === "string")
      : value;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    localStorage.setItem(`chemdex:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function download(name, data, type = "application/json") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("chemdex-platform", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("sessions", { keyPath: "id" });
      request.result.createObjectStore("structures");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function storage(store, method, ...args) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        store,
        method === "get" || method === "getAll" ? "readonly" : "readwrite",
      );
      const request = transaction.objectStore(store)[method](...args);
      let value;
      request.onsuccess = () => (value = request.result);
      transaction.oncomplete = () => resolve(value);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Storage aborted"));
    });
  } finally {
    db.close();
  }
}
const toastEntries = new Map();
function ensureToastStack() {
  let stack = document.querySelector("#toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toast-stack";
    stack.className = "cd-toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.append(stack);
  }
  return stack;
}
function dismissToast(key) {
  const entry = toastEntries.get(key);
  if (!entry) return;
  clearTimeout(entry.timer);
  toastEntries.delete(key);
  entry.el.classList.remove("visible");
  setTimeout(() => entry.el.remove(), 220);
}
export function toast(message, { duration = 4000, type = "info", retry = null } = {}) {
  const text = String(message ?? "").trim();
  if (!text) return;
  const stack = ensureToastStack();
  const key = `${type}::${text}`;
  const existing = toastEntries.get(key);
  if (existing) {
    clearTimeout(existing.timer);
    existing.el.classList.add("visible");
    existing.timer = setTimeout(() => dismissToast(key), duration);
    return;
  }
  while (toastEntries.size >= 2) {
    const oldestKey = toastEntries.keys().next().value;
    dismissToast(oldestKey);
  }
  const el = document.createElement("div");
  el.id = "toast";
  el.className = `cd-toast-item cd-toast-${type}`;
  el.setAttribute("role", type === "error" ? "alert" : "status");
  const span = document.createElement("span");
  span.textContent = text;
  el.append(span);
  if (typeof retry === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cd-toast-retry";
    btn.textContent = "Thử lại";
    btn.onclick = () => {
      dismissToast(key);
      retry();
    };
    el.append(btn);
  }
  for (const prev of stack.querySelectorAll("#toast")) prev.removeAttribute("id");
  stack.append(el);
  requestAnimationFrame(() => el.classList.add("visible"));
  const timer = setTimeout(() => dismissToast(key), duration);
  toastEntries.set(key, { el, timer });
}
export function shell(active) {
  mountSidebar();
  document.body.dataset.page = active;
  const header = document.querySelector("#site-header");
  if (!header) return;
  if (active === "structures") {
    let parentHref = "/tien-ich/";
    try {
      const saved = sessionStorage.getItem("cd-tools-search");
      if (saved && saved.startsWith("?")) parentHref += saved;
    } catch {}
    header.innerHTML = `<span class="shell-breadcrumb"><a class="cd-tool-back" href="${parentHref}" aria-label="Quay lại tiện ích"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg><span>Tiện ích</span></a><span>/</span> Cấu trúc 3D</span><a class="shell-home" href="/">Bảng tuần hoàn ↗</a>`;
    return;
  }
  header.innerHTML = `<span class="shell-breadcrumb">ChemDex <span>/</span> ${{ tools: "Tiện ích học tập", elements: "Bảng tuần hoàn" }[active] ?? "Khám phá"}</span><a class="shell-home" href="/">Bảng tuần hoàn ↗</a>`;
}
export function focusDialog(dialog, previous = document.activeElement) {
  dialog.showModal();
  const handler = (event) => {
    if (event.key !== "Tab") return;
    const items = [
      ...dialog.querySelectorAll(
        'button,a[href],input,select,textarea,[tabindex="0"]',
      ),
    ].filter((e) => !e.disabled && e.getClientRects().length);
    const first = items[0],
      last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };
  dialog.addEventListener("keydown", handler);
  dialog.addEventListener(
    "close",
    () => {
      dialog.removeEventListener("keydown", handler);
      if (!dialog.open) previous?.focus();
    },
    { once: true },
  );
}
