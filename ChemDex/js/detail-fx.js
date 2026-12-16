// Interactive visual FX & micro-interactions for ChemDex Element Detail profiles.
// Respects prefers-reduced-motion, pauses offscreen canvases, and cleans up cleanly on element switch.

function hexToRgb(color = "#38bdf8") {
  const s = String(color || "").trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!hex) return { r: 56, g: 189, b: 248 };
  let h = hex[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const num = parseInt(h, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mountHeroQuantumCanvas(hero, el, catColor) {
  if (!hero) return null;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.id = "detail-hero-fx";
  canvas.className = "detail-hero-fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return { destroy() { canvas.remove(); } };

  const { r, g, b } = hexToRgb(catColor);
  const z = Math.max(1, Number(el?.number) || 6);
  const electronCount = Math.min(9, Math.max(3, Math.ceil(Math.log2(z + 1)) + 2));

  // Build 3 tilted elliptical orbital tracks
  const orbits = [
    { rxRatio: 0.24, ryRatio: 0.11, tilt: -0.34, speed: 0.42, phase: 0.4 },
    { rxRatio: 0.31, ryRatio: 0.145, tilt: 0.38, speed: -0.31, phase: 2.2 },
    { rxRatio: 0.39, ryRatio: 0.18, tilt: -0.06, speed: 0.23, phase: 4.5 },
  ];

  // Ambient floating quantum motes
  const motes = Array.from({ length: 24 }, (_, idx) => ({
    x: ((idx * 47.3) % 100) / 100,
    y: ((idx * 73.1) % 100) / 100,
    size: 1.4 + (idx % 4) * 0.75,
    speedY: 0.008 + (idx % 5) * 0.0035,
    drift: (idx % 2 === 0 ? 1 : -1) * (0.004 + (idx % 3) * 0.002),
    alpha: 0.22 + (idx % 5) * 0.09,
    phase: idx * 0.9,
  }));

  let width = 1;
  let height = 1;
  let rafId = 0;
  let visible = true;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let smoothX = 0.5;
  let smoothY = 0.5;
  let t0 = performance.now();

  const resize = () => {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(200, Math.round(rect.width || 800));
    height = Math.max(180, Math.round(rect.height || 300));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const onPointerMove = (ev) => {
    const rect = hero.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    mouseY = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
  };
  const onPointerLeave = () => {
    mouseX = 0.5;
    mouseY = 0.5;
  };
  hero.addEventListener("pointermove", onPointerMove, { passive: true });
  hero.addEventListener("pointerleave", onPointerLeave, { passive: true });

  const drawFrame = (now) => {
    const elapsed = (now - t0) / 1000;
    smoothX += (mouseX - smoothX) * 0.06;
    smoothY += (mouseY - smoothY) * 0.06;

    const isLight = document.documentElement.dataset.theme === "light";
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.76 + (smoothX - 0.5) * 28;
    const cy = height * 0.5 + (smoothY - 0.5) * 20;
    const scale = Math.min(width, height * 2.1);

    // Subtle atomic nucleus glow
    const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, scale * 0.24);
    if (isLight) {
      coreGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.22)`);
      coreGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.08)`);
      coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    } else {
      coreGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.34)`);
      coreGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.1)`);
      coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    }
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Draw orbital rings and glowing orbiting electrons
    orbits.forEach((orb, idx) => {
      const rx = scale * orb.rxRatio;
      const ry = scale * orb.ryRatio;
      const tilt = orb.tilt + (smoothX - 0.5) * 0.14;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isLight
        ? `rgba(${r}, ${g}, ${b}, ${0.24 - idx * 0.04})`
        : `rgba(${r}, ${g}, ${b}, ${0.32 - idx * 0.05})`;
      ctx.lineWidth = isLight ? 1.25 : 1.35;
      ctx.stroke();

      // Electrons along this orbital
      const count = idx === 0 ? 1 : idx === 1 ? Math.min(3, Math.floor(electronCount / 2)) : Math.max(1, electronCount - 4);
      for (let i = 0; i < count; i++) {
        const angle = orb.phase + elapsed * orb.speed + (i * Math.PI * 2) / count;
        const ex = Math.cos(angle) * rx;
        const ey = Math.sin(angle) * ry;

        // Subtle comet trail
        const trailSteps = 6;
        for (let s = 1; s <= trailSteps; s++) {
          const ta = angle - Math.sign(orb.speed) * s * 0.08;
          const tx = Math.cos(ta) * rx;
          const ty = Math.sin(ta) * ry;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${((trailSteps - s) / trailSteps) * (isLight ? 0.22 : 0.34)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 2.3 - s * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing electron bead
        const eGlow = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 9);
        eGlow.addColorStop(0, isLight ? `rgba(${r}, ${g}, ${b}, 0.95)` : "rgba(255, 255, 255, 0.96)");
        eGlow.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${isLight ? 0.45 : 0.65})`);
        eGlow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = eGlow;
        ctx.beginPath();
        ctx.arc(ex, ey, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Ambient quantum motes
    for (const m of motes) {
      const mx = ((m.x + elapsed * m.drift + 10) % 1) * width + (smoothX - 0.5) * 16;
      const my = ((m.y - elapsed * m.speedY + 10) % 1) * height + (smoothY - 0.5) * 12;
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + m.phase);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(m.alpha * pulse * (isLight ? 0.72 : 0.95)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = (now) => {
    if (visible) drawFrame(now);
    rafId = requestAnimationFrame(loop);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(hero);
  resize();

  const io = new IntersectionObserver(
    (entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
    },
    { threshold: 0.01 },
  );
  io.observe(hero);

  if (reduce) {
    drawFrame(performance.now());
  } else {
    rafId = requestAnimationFrame(loop);
  }

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
      canvas.remove();
    },
  };
}

function mountHeroFoilTilt(hero, el, iupacName) {
  const tile = hero?.querySelector(".detail-hero-tile");
  if (!tile) return null;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

  tile.classList.add("has-foil-fx");
  tile.setAttribute("role", "button");
  tile.setAttribute("tabindex", "0");
  tile.title = `Bấm để nghe phát âm IUPAC (${iupacName || el.symbol})`;

  const onMove = (ev) => {
    if (reduce || !finePointer) return;
    const rect = tile.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (ev.clientX - rect.left) / rect.width;
    const py = (ev.clientY - rect.top) / rect.height;
    const rotY = ((px - 0.5) * 20).toFixed(2);
    const rotX = ((0.5 - py) * 20).toFixed(2);
    const angle = (Math.atan2(py - 0.5, px - 0.5) * (180 / Math.PI) + 135).toFixed(1);
    tile.style.setProperty("--foil-x", `${(px * 100).toFixed(1)}%`);
    tile.style.setProperty("--foil-y", `${(py * 100).toFixed(1)}%`);
    tile.style.setProperty("--foil-angle", `${angle}deg`);
    tile.style.transform = `perspective(760px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.045, 1.045, 1.045)`;
  };

  const onLeave = () => {
    tile.style.transform = "";
  };

  const triggerBurst = () => {
    tile.classList.remove("is-pulsing");
    void tile.offsetWidth;
    tile.classList.add("is-pulsing");
    setTimeout(() => tile.classList.remove("is-pulsing"), 720);
    if (typeof window.speakElementIUPAC === "function") {
      window.speakElementIUPAC(iupacName || el.nameVi, el.symbol);
    }
  };

  const onKeyDown = (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      triggerBurst();
    }
  };

  tile.addEventListener("pointermove", onMove, { passive: true });
  tile.addEventListener("pointerleave", onLeave, { passive: true });
  tile.addEventListener("click", triggerBurst);
  tile.addEventListener("keydown", onKeyDown);

  return {
    destroy() {
      tile.removeEventListener("pointermove", onMove);
      tile.removeEventListener("pointerleave", onLeave);
      tile.removeEventListener("click", triggerBurst);
      tile.removeEventListener("keydown", onKeyDown);
    },
  };
}

function animateCountUpMetrics(article) {
  if (!article) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const nodes = article.querySelectorAll("[data-count-target]");
  if (!nodes.length) return;

  const duration = 560;
  const start = performance.now();

  const items = [...nodes]
    .map((node) => {
      const raw = String(node.dataset.countTarget || "").trim();
      const match = raw.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
      if (!match) return null;
      const num = Number(match[1]);
      if (!Number.isFinite(num)) return null;
      const decimals = (match[1].split(".")[1] || "").length;
      return { node, num, decimals, suffix: match[2] || "", finalText: raw };
    })
    .filter(Boolean);

  if (!items.length) return;

  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    for (const item of items) {
      if (!item.node.isConnected) continue;
      if (p >= 1) {
        item.node.textContent = item.finalText;
      } else {
        const val = item.num * eased;
        item.node.textContent =
          (item.decimals ? val.toFixed(item.decimals) : String(Math.round(val))) + item.suffix;
      }
    }
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function enhanceEquationCopyButtons(article) {
  if (!article) return;
  article.querySelectorAll(".equation-latex").forEach((box) => {
    if (box.dataset.copyEnhanced) return;
    box.dataset.copyEnhanced = "1";
    const wrapper = box.parentElement;
    if (!wrapper) return;
    // Wrap box cleanly or inject subtle copy button inside container
    box.classList.add("has-eq-fx");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "eq-copy-btn";
    btn.title = "Sao chép phương trình hóa học";
    btn.setAttribute("aria-label", "Sao chép phương trình hóa học");
    btn.innerHTML = '<i class="fa-regular fa-copy"></i><span>Chép</span>';

    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      // Extract clean equation text excluding button/lab-link text
      const clone = box.cloneNode(true);
      clone.querySelectorAll(".eq-copy-btn, .equation-lab-link").forEach((n) => n.remove());
      const clean = clone.textContent.replace(/\s+/g, " ").trim();
      try {
        await navigator.clipboard.writeText(clean);
      } catch {
        const tmp = document.createElement("textarea");
        tmp.value = clean;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      }
      btn.classList.add("is-copied");
      btn.innerHTML = '<i class="fa-solid fa-check"></i><span>Đã chép</span>';
      setTimeout(() => {
        if (!btn.isConnected) return;
        btn.classList.remove("is-copied");
        btn.innerHTML = '<i class="fa-regular fa-copy"></i><span>Chép</span>';
      }, 1700);
    });

    box.appendChild(btn);
  });
}

function mountTocScrollSpy(catColor) {
  const container = document.getElementById("content-container");
  const toc = document.getElementById("article-toc");
  const summary = document.querySelector("#element-contents > summary");
  if (!container || !toc) return null;

  toc.style.setProperty("--toc-accent", catColor || "#38bdf8");
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const sections = links
    .map((a) => {
      const id = a.getAttribute("href")?.slice(1);
      const sec = id ? document.getElementById(id) : null;
      return sec ? { id, sec, link: a, label: a.textContent.trim() } : null;
    })
    .filter(Boolean);

  if (!sections.length) return null;

  let badge = summary?.querySelector(".toc-active-badge");
  if (summary && !badge) {
    badge = document.createElement("span");
    badge.className = "toc-active-badge";
    summary.appendChild(badge);
  }

  let activeId = "";
  const setActive = (id) => {
    if (!id || id === activeId) return;
    activeId = id;
    for (const item of sections) {
      const on = item.id === id;
      item.link.classList.toggle("is-toc-active", on);
      if (on && badge) badge.textContent = item.label;
    }
  };

  let raf = 0;
  const compute = () => {
    raf = 0;
    const topRef = container.getBoundingClientRect().top + 150;
    let current = sections[0];
    for (const item of sections) {
      const rect = item.sec.getBoundingClientRect();
      if (rect.top <= topRef) current = item;
    }
    if (current) setActive(current.id);
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(compute);
  };
  container.addEventListener("scroll", onScroll, { passive: true });
  compute();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      container.removeEventListener("scroll", onScroll);
      links.forEach((a) => a.classList.remove("is-toc-active"));
      if (badge) badge.textContent = "";
    },
  };
}

function mountFloatingDetailDock(el, prevEl, nextEl, catColor) {
  const container = document.getElementById("content-container");
  if (!container) return null;

  let dock = document.getElementById("cd-detail-dock");
  if (!dock) {
    dock = document.createElement("nav");
    dock.id = "cd-detail-dock";
    dock.setAttribute("aria-label", "Điều hướng nhanh hồ sơ nguyên tố");
    document.body.appendChild(dock);
  }
  dock.style.setProperty("--dock-accent", catColor || "#38bdf8");
  dock.classList.remove("is-visible");

  dock.innerHTML = `
    ${
      prevEl
        ? `<button type="button" class="cd-dock-btn" data-dock-el="${prevEl.symbol}" title="Nguyên tố trước: ${prevEl.nameVi}"><i class="fa-solid fa-arrow-left"></i><span>${prevEl.symbol}</span></button>`
        : ""
    }
    <button type="button" class="cd-dock-btn cd-dock-top" data-dock-top title="Lên đầu hồ sơ"><i class="fa-solid fa-arrow-up"></i><span>${el.symbol} · Z=${el.number}</span></button>
    <button type="button" class="cd-dock-btn" data-dock-table title="Về bảng tuần hoàn"><i class="fa-solid fa-table-cells"></i></button>
    ${
      nextEl
        ? `<button type="button" class="cd-dock-btn" data-dock-el="${nextEl.symbol}" title="Nguyên tố tiếp theo: ${nextEl.nameVi}"><span>${nextEl.symbol}</span><i class="fa-solid fa-arrow-right"></i></button>`
        : ""
    }
  `;

  dock.querySelectorAll("[data-dock-el]").forEach((btn) => {
    btn.onclick = () => window.interlinkElement?.(btn.getAttribute("data-dock-el"));
  });
  const topBtn = dock.querySelector("[data-dock-top]");
  if (topBtn) topBtn.onclick = () => container.scrollTo({ top: 0, behavior: "smooth" });
  const tableBtn = dock.querySelector("[data-dock-table]");
  if (tableBtn) tableBtn.onclick = () => window.nav?.("view-periodic");

  let raf = 0;
  const syncDock = () => {
    raf = 0;
    const detailsHidden = document.getElementById("view-details")?.classList.contains("hidden");
    const show = !detailsHidden && container.scrollTop > 340;
    dock.classList.toggle("is-visible", show);
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(syncDock);
  };
  container.addEventListener("scroll", onScroll, { passive: true });
  syncDock();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      container.removeEventListener("scroll", onScroll);
      dock.classList.remove("is-visible");
    },
  };
}

function mountSpotlightCards(article) {
  if (!article) return null;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  if (reduce || !finePointer) return null;

  const cards = article.querySelectorAll(".detail-stat-card, .application-card, .element-fact-strip");
  cards.forEach((card) => card.classList.add("cd-spotlight-card"));

  const onMove = (ev) => {
    const card = ev.target?.closest?.(".cd-spotlight-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    card.style.setProperty("--cd-mx", `${(((ev.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
    card.style.setProperty("--cd-my", `${(((ev.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
  };
  article.addEventListener("pointermove", onMove, { passive: true });

  return {
    destroy() {
      article.removeEventListener("pointermove", onMove);
    },
  };
}

export function mountElementProfileFX({ el, catColor, iupacName, prevEl, nextEl }) {
  destroyElementProfileFX();

  const hero = document.getElementById("detail-hero");
  const article = document.getElementById("article-content");

  const cleanups = [
    mountHeroQuantumCanvas(hero, el, catColor),
    mountHeroFoilTilt(hero, el, iupacName),
    mountTocScrollSpy(catColor),
    mountFloatingDetailDock(el, prevEl, nextEl, catColor),
    mountSpotlightCards(article),
  ].filter(Boolean);

  animateCountUpMetrics(article);
  enhanceEquationCopyButtons(article);

  window.__elementProfileFXCleanup = () => {
    cleanups.forEach((item) => {
      try { item.destroy?.(); } catch {}
    });
  };
}

export function destroyElementProfileFX() {
  if (typeof window.__elementProfileFXCleanup === "function") {
    try { window.__elementProfileFXCleanup(); } catch {}
    window.__elementProfileFXCleanup = null;
  }
  const dock = document.getElementById("cd-detail-dock");
  if (dock) dock.classList.remove("is-visible");
}

export function triggerIupacWaveAnimation(durationMs = 1500) {
  const btn = document.getElementById("detail-iupac-btn");
  if (!btn) return;
  btn.classList.add("is-speaking");
  clearTimeout(window.__iupacWaveTimer);
  window.__iupacWaveTimer = setTimeout(() => {
    btn.classList.remove("is-speaking");
  }, durationMs);
}
