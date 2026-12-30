import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { specimenEnvironment } from "./three/specimen-environment.js";
import { mountPublishedCrystal } from "./three/published-crystal.js";
import { SmoothOrbitControls } from "./three/smooth-controls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import mineralCatalog from "../data/mineral-models.json" with { type: "json" };
import mineralPhotoProvenance from "../data/mineral-image-provenance.json" with { type: "json" };
import {
  escapeHtml,
  resolveModelPath,
  getDetailMediaBlocks,
  getReactionMediaBlocks,
  createVideoQuizBlock,
  mediaToCards,
} from "./core.js";

const mineralModelById = new Map(
  (mineralCatalog?.models || []).map((m) => [m.id, m]),
);
const mineralPhotoById = new Map(
  (mineralPhotoProvenance?.minerals || []).map((m) => [m.id, m]),
);

function extractMineralId(modelPath = "") {
  const m = String(modelPath).match(
    /\/assets\/periodic-table\/minerals\/([a-z0-9-]+)\.(?:glb|gltf)$/i,
  );
  return m ? m[1].toLowerCase() : null;
}

function buildRealPhotoMarkup(mineral, photo, block, reasonText = "") {
  const photoSrc = photo?.file || "";
  const title = mineral?.name || block?.title || "Mẫu khoáng vật thực tế";
  const formula = mineral?.formula || "";
  const system = mineral?.crystalSystem || "";
  const habit = mineral?.habit || "";
  const author = photo?.author || "Nguồn tham khảo khoáng vật";
  const license = photo?.license || "";
  const sourceUrl = photo?.source || mineral?.source || "";

  return `
    <div class="mineral-real-card">
      <div class="detail-media-note flex flex-wrap items-center gap-2 mb-3">
        <span class="visual-badge"><i class="fa-solid fa-camera"></i> Ảnh mẫu khoáng vật thực tế</span>
        ${formula ? `<span class="visual-badge">${escapeHtml(formula)}</span>` : ""}
        ${system ? `<span class="visual-badge">Hệ tinh thể: ${escapeHtml(system)}</span>` : ""}
      </div>
      ${
        photoSrc
          ? `<figure class="mineral-photo-figure">
              <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(title)} — ảnh mẫu khoáng vật thực tế" loading="lazy" />
              <figcaption class="mineral-provenance">
                <span><strong>${escapeHtml(title)}</strong>${formula ? ` (${escapeHtml(formula)})` : ""}</span>
                <span>Tác giả: ${escapeHtml(author)}${license ? ` · Giấy phép: ${escapeHtml(license)}` : ""}${
                  sourceUrl
                    ? ` · <a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Nguồn ảnh gốc ↗</a>`
                    : ""
                }</span>
              </figcaption>
            </figure>`
          : `<div class="mineral-photo-empty">Chưa có ảnh mẫu khoáng vật thực tế khả dụng.</div>`
      }
      <div class="mineral-real-meta">
        ${mineral?.relation ? `<p>${escapeHtml(mineral.relation)}</p>` : ""}
        ${habit ? `<p class="text-xs opacity-80">Dạng tồn tại đặc trưng: <strong>${escapeHtml(habit)}</strong>${mineral?.surfaceNotes ? ` · ${escapeHtml(mineral.surfaceNotes)}` : ""}</p>` : ""}
        ${reasonText ? `<p class="mineral-status-note">${escapeHtml(reasonText)}</p>` : ""}
      </div>
    </div>
  `;
}

function createModelViewerBlock(container, block, el) {
  const modelPath = resolveModelPath(el, block);
  const mineralId = extractMineralId(modelPath);
  const mineral = mineralId ? mineralModelById.get(mineralId) : null;
  const photo = mineralId ? mineralPhotoById.get(mineralId) : null;

  // Quality Gate (Phase A5): Only 'approved' mineral models show the 3D viewer, poster, or GLB link.
  // Pending/rejected models show verified real photography + geological metadata only.
  if (mineral && mineral.status !== "approved") {
    const statusReason =
      mineral.status === "rejected"
        ? "Mẫu 3D không đạt tiêu chuẩn hình thái kiểm định nên không công khai; hệ thống hiển thị ảnh mẫu thật và dữ liệu khoáng vật đã đối chiếu."
        : "Mô hình 3D đang trong quá trình dựng riêng và kiểm định 6 góc nhìn; hiển thị ảnh mẫu khoáng vật thật đã xác thực nguồn.";
    container.innerHTML = buildRealPhotoMarkup(mineral, photo, block, statusReason);
    return {
      destroy() {
        container.innerHTML = "";
      },
    };
  }

  const uid = `${el.symbol}-${block._idx}`;
  const hasRealPhoto = Boolean(photo?.file);

  container.innerHTML = `
    <div class="grid gap-3 mineral-viewer-wrap" data-mineral-id="${escapeHtml(mineralId || "")}">
      <div class="detail-media-note flex flex-wrap items-center gap-2">
        <span class="visual-badge"><i class="fa-solid fa-cube"></i> Mô hình hình thái 3D · Đã kiểm định 6 góc nhìn</span>
        ${mineral?.formula ? `<span class="visual-badge">${escapeHtml(mineral.formula)}</span>` : ""}
        <span class="visual-badge">${escapeHtml(el?.symbol || "")} • ${el?.general?.group ? `Nhóm ${escapeHtml(el.general.group)}` : escapeHtml(el?.general?.series || "")} • Chu kì ${escapeHtml(el?.general?.period || "?")}</span>
      </div>
      <div class="mineral-compare-stage" id="mineral-stage-${uid}">
        <div class="model-shell mineral-shell-studio group relative cursor-pointer rounded-xl overflow-hidden" id="model-shell-${uid}">
          ${block.preview ? `<img class="mineral-poster" src="${escapeHtml(block.preview)}" alt="${escapeHtml(block.title)} — hình render minh họa" loading="lazy">` : ""}
          <button type="button" class="mineral-start-overlay absolute inset-0 w-full flex flex-col items-center justify-center transition-colors z-10" id="model-overlay-${uid}">
            <span class="mineral-start-pill">
              <i class="fa-solid fa-cube"></i>
              <span>Nhấn để xoay mẫu khoáng vật 3D</span>
            </span>
            <span class="mineral-start-sub">Phòng chụp khoáng vật 3D · Tải GLB khi cần để tối ưu hiệu năng</span>
          </button>
        </div>
        ${
          hasRealPhoto
            ? `<figure class="mineral-photo-pane hidden" id="model-compare-${uid}">
                <div class="mineral-photo-tag">Ảnh mẫu thật đối chiếu</div>
                <img src="${escapeHtml(photo.file)}" alt="${escapeHtml(mineral?.name || block.title)} — ảnh thật" loading="lazy" />
                <figcaption class="mineral-provenance">
                  <span>Tác giả: ${escapeHtml(photo.author || "Wikimedia Commons")}${photo.license ? ` · ${escapeHtml(photo.license)}` : ""}</span>
                  ${photo.source ? `<a href="${escapeHtml(photo.source)}" target="_blank" rel="noopener noreferrer">Nguồn ảnh ↗</a>` : ""}
                </figcaption>
              </figure>`
            : ""
        }
      </div>
      <div class="mineral-toolbar">
        <button type="button" data-model-rotate aria-pressed="true">Tạm dừng xoay</button>
        <button type="button" data-model-reset>Đặt lại góc nhìn</button>
        ${hasRealPhoto ? `<button type="button" data-model-compare aria-pressed="false">So sánh ảnh thật</button>` : ""}
        <button type="button" data-model-fullscreen aria-pressed="false">Toàn màn hình</button>
        <button type="button" data-model-environment aria-pressed="true">Ẩn phông nền</button>
        <a href="${escapeHtml(modelPath)}" download>Tải mô hình GLB</a>
        <span>Kéo để xoay · Cuộn để phóng to · Nhấn đúp để đặt lại</span>
      </div>
      <div class="detail-media-note hidden" id="model-status-${uid}"></div>
    </div>
  `;

  const stage = container.querySelector(`#mineral-stage-${uid}`);
  const shell = container.querySelector(`#model-shell-${uid}`);
  const overlay = container.querySelector(`#model-overlay-${uid}`);
  const status = container.querySelector(`#model-status-${uid}`);
  const comparePane = container.querySelector(`#model-compare-${uid}`);
  const compareBtn = container.querySelector("[data-model-compare]");
  const fullscreenBtn = container.querySelector("[data-model-fullscreen]");
  const envBtn = container.querySelector("[data-model-environment]");
  const rotateButton = container.querySelector("[data-model-rotate]");

  let scene, camera, renderer, controls, environment, pmremGenerator, envRT;
  let showEnvironment = true;
  let comparing = false;
  let current = null;
  let currentURL = null;
  let raf = 0;
  let resizeObserver = null;
  let visibilityObserver = null;
  let isIntersecting = true;
  let isInitialized = false;
  let destroyed = false;
  let autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const updateRotateButton = () => {
    if (!rotateButton) return;
    rotateButton.textContent = autoRotate ? "Tạm dừng xoay" : "Tự động xoay";
    rotateButton.setAttribute("aria-pressed", String(autoRotate));
  };
  updateRotateButton();

  function setStatus(msg) {
    if (status && !destroyed) {
      status.textContent = msg;
      status.classList.remove("hidden");
    }
  }

  function fallbackToRealPhoto(errorMessage) {
    if (destroyed) return;
    cleanupWebGL();
    if (hasRealPhoto) {
      container.innerHTML = buildRealPhotoMarkup(
        mineral,
        photo,
        block,
        `${errorMessage} Hệ thống đã tự động chuyển sang ảnh mẫu khoáng vật thực tế.`,
      );
    } else {
      setStatus(errorMessage);
    }
  }

  envBtn?.addEventListener("click", (event) => {
    showEnvironment = !showEnvironment;
    if (environment) environment.visible = showEnvironment;
    event.currentTarget.textContent = showEnvironment
      ? "Ẩn phông nền"
      : "Hiện phông nền";
    event.currentTarget.setAttribute("aria-pressed", String(showEnvironment));
    wake();
  });

  compareBtn?.addEventListener("click", (event) => {
    comparing = !comparing;
    comparePane?.classList.toggle("hidden", !comparing);
    stage?.classList.toggle("is-comparing", comparing);
    event.currentTarget.textContent = comparing
      ? "Đóng so sánh ảnh thật"
      : "So sánh ảnh thật";
    event.currentTarget.setAttribute("aria-pressed", String(comparing));
    requestAnimationFrame(() => resize());
  });

  const handleFullscreenChange = () => {
    const active = document.fullscreenElement === stage;
    if (fullscreenBtn) {
      fullscreenBtn.textContent = active ? "Thoát toàn màn hình" : "Toàn màn hình";
      fullscreenBtn.setAttribute("aria-pressed", String(active));
    }
    requestAnimationFrame(() => resize());
  };
  document.addEventListener("fullscreenchange", handleFullscreenChange);

  fullscreenBtn?.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === stage) {
        await document.exitFullscreen();
      } else if (stage?.requestFullscreen) {
        await stage.requestFullscreen();
      }
    } catch {
      setStatus("Trình duyệt không cho phép chế độ toàn màn hình tại khung này.");
    }
  });

  rotateButton?.addEventListener("click", () => {
    autoRotate = !autoRotate;
    if (controls) controls.autoRotate = autoRotate;
    updateRotateButton();
    wake();
  });

  container.querySelector("[data-model-reset]")?.addEventListener("click", () => {
    if (current) current.rotation.set(0, 0, 0);
    if (controls) controls.reset(0.35);
    else if (current) fit(current);
  });

  function disposeNode(node) {
    if (!node) return;
    if (node.geometry) node.geometry.dispose?.();
    if (node.material) {
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const mat of materials) {
        for (const key of Object.keys(mat)) {
          const value = mat[key];
          if (value && value.isTexture) value.dispose?.();
        }
        mat.dispose?.();
      }
    }
  }

  function clearModel() {
    if (current && scene) {
      scene.remove(current);
      current.traverse(disposeNode);
      current = null;
    }
    if (currentURL) {
      URL.revokeObjectURL(currentURL);
      currentURL = null;
    }
  }

  // Auto-frame camera so specimen occupies ~68-78% of viewport on any aspect ratio
  function fit(object3d) {
    const box = new THREE.Box3().setFromObject(object3d);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);
    const radius = Math.max(sphere.radius, 0.35);

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect, 0.5));
    const limitingHalfFov = Math.min(vFov, hFov) * 0.5;
    // Target ~72% occupancy -> radius / (dist * sin(halfFov)) ~= 0.72
    const cameraDist = (radius / Math.sin(limitingHalfFov)) * 1.18;

    const direction = new THREE.Vector3(1.15, 0.62, 1.55).normalize();
    camera.position.copy(center).add(direction.multiplyScalar(cameraDist));
    camera.near = Math.max(cameraDist / 100, 0.01);
    camera.far = cameraDist * 60;
    camera.updateProjectionMatrix();

    controls.target.copy(center);
    controls.minDistance = Math.max(0.25, radius * 1.15);
    controls.maxDistance = Math.max(12, radius * 8.5);
    controls.syncFromCamera();
    controls.saveHome();
  }

  function finalize(object3d) {
    if (destroyed) {
      object3d?.traverse(disposeNode);
      return;
    }
    clearModel();
    object3d.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          for (const mat of mats) {
            if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
            if (mat.envMapIntensity == null) mat.envMapIntensity = 1.05;
          }
        }
      }
    });
    scene.add(object3d);
    current = object3d;
    fit(object3d);
    if (environment) {
      scene.remove(environment);
      environment.traverse(disposeNode);
    }
    environment = specimenEnvironment(object3d);
    environment.visible = showEnvironment;
    scene.add(environment);
    setStatus("Mô hình khoáng vật sẵn sàng. Kéo để xoay, cuộn để phóng to.");
    status.dataset.state = "ready";
    shell.querySelector(".mineral-poster")?.remove();
    wake();
  }

  async function loadModel() {
    clearModel();
    setStatus("Đang tải mô hình khoáng vật…");
    const lower = modelPath.toLowerCase();

    try {
      if (lower.endsWith(".glb") || lower.endsWith(".gltf")) {
        const loader = new GLTFLoader();
        loader.load(
          modelPath,
          (gltf) => finalize(gltf.scene || gltf.scenes?.[0]),
          undefined,
          (err) =>
            fallbackToRealPhoto(
              `Không tải được mô hình 3D (${err?.message || "lỗi tệp GLB"}).`,
            ),
        );
      } else if (lower.endsWith(".obj")) {
        const loader = new OBJLoader();
        loader.load(
          modelPath,
          (obj) => finalize(obj),
          undefined,
          (err) =>
            fallbackToRealPhoto(
              `Không tải được mô hình OBJ (${err?.message || err}).`,
            ),
        );
      } else if (lower.endsWith(".fbx")) {
        const loader = new FBXLoader();
        loader.load(
          modelPath,
          (obj) => finalize(obj),
          undefined,
          (err) =>
            fallbackToRealPhoto(
              `Không tải được mô hình FBX (${err?.message || err}).`,
            ),
        );
      } else {
        fallbackToRealPhoto("Định dạng mô hình 3D chưa được hỗ trợ.");
      }
    } catch (err) {
      fallbackToRealPhoto(`Lỗi khởi tạo mô hình 3D: ${err?.message || err}.`);
    }
  }

  const resize = () => {
    if (!isInitialized || !renderer || !camera) return;
    const rect = shell.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    controls?.handleResize();
    if (current) fit(current);
    wake();
  };

  let lastTime = performance.now();
  function wake() {
    if (!raf && isIntersecting && renderer && !destroyed && !document.hidden) {
      raf = requestAnimationFrame(loop);
    }
  }
  function loop(now) {
    raf = 0;
    if (!isIntersecting || destroyed || document.hidden || !renderer) return;
    const moved = controls.update(Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    renderer.render(scene, camera);
    shell.dataset.drawCalls = String(renderer.info.render.calls);
    if (moved || autoRotate) wake();
  }
  document.addEventListener("visibilitychange", wake);

  function cleanupWebGL() {
    cancelAnimationFrame(raf);
    raf = 0;
    resizeObserver?.disconnect();
    resizeObserver = null;
    visibilityObserver?.disconnect();
    visibilityObserver = null;
    if (controls) {
      controls.dispose();
      controls = null;
    }
    clearModel();
    if (environment) {
      scene?.remove(environment);
      environment.traverse(disposeNode);
      environment = null;
    }
    envRT?.dispose?.();
    envRT = null;
    pmremGenerator?.dispose?.();
    pmremGenerator = null;
    if (renderer) {
      renderer.dispose();
      renderer.domElement?.remove();
      renderer = null;
    }
    isInitialized = false;
  }

  overlay?.addEventListener("click", () => {
    if (isInitialized) return;
    overlay.style.display = "none";
    isInitialized = true;

    scene = new THREE.Scene();
    scene.background = new THREE.Color("#e8eef4");

    camera = new THREE.PerspectiveCamera(36, 1, 0.05, 500);
    camera.position.set(0, 1.2, 3.6);

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      fallbackToRealPhoto("Thiết bị hoặc trình duyệt chưa hỗ trợ WebGL.");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.setAttribute(
      "aria-label",
      block.title || "Mô hình khoáng vật 3D",
    );
    shell.appendChild(renderer.domElement);

    // Studio IBL via RoomEnvironment for photorealistic metallic & vitreous mineral reflections
    try {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.82;
      roomEnv.dispose();
    } catch {
      // Fallback safely to analytic 3-point lights if PMREM unavailable
    }

    // Geological studio 3-point lighting: angled key + soft cool fill + crisp rim light
    scene.add(new THREE.HemisphereLight("#f8fbff", "#c7d3e0", 0.58));

    const keyLight = new THREE.DirectionalLight("#fffaf2", 2.15);
    keyLight.position.set(4.5, 6.8, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 3.5;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#dceeff", 0.78);
    fillLight.position.set(-5.2, 2.4, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#ffffff", 1.15);
    rimLight.position.set(-1.8, 4.2, -5.6);
    scene.add(rimLight);

    controls = new SmoothOrbitControls(camera, renderer.domElement, {
      rotateSpeed: 1.02,
      zoomSpeed: 1.05,
      autoRotate,
      autoRotateSpeed: 0.34,
      pauseAutoRotateOnStart: true,
    });
    controls.target.set(0, 0.3, 0);
    controls.addEventListener("change", wake);
    controls.addEventListener("start", () => {
      if (autoRotate) {
        autoRotate = false;
        controls.autoRotate = false;
        updateRotateButton();
      }
    });

    renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      fallbackToRealPhoto("Ngữ cảnh đồ họa WebGL bị gián đoạn.");
    });
    renderer.domElement.addEventListener("webglcontextrestored", () => {
      if (!destroyed) wake();
    });
    renderer.domElement.addEventListener("dblclick", () => {
      controls?.reset(0.35);
    });

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(shell);
    resize();
    loadModel();
    wake();

    visibilityObserver = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        wake();
      },
      { threshold: 0.01 },
    );
    visibilityObserver.observe(shell);
  });

  return {
    destroy() {
      destroyed = true;
      document.removeEventListener("visibilitychange", wake);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      cleanupWebGL();
      container.innerHTML = "";
    },
  };
}

function mountMediaBlocks(el) {
  if (window.__detailMediaWidgets) {
    window.__detailMediaWidgets.forEach((item) => {
      try {
        item?.destroy?.();
      } catch {}
    });
  }
  window.__detailMediaWidgets = [];

  const blocks = getDetailMediaBlocks(el);
  blocks.forEach((block) => {
    const id = `detail-media-${el.symbol}-${block._idx}`;
    const container = document.getElementById(id);
    if (!container) return;
    let widget = null;
    if (block.type === "video")
      widget = createVideoQuizBlock(container, block, el);
    else if (block.type === "crystal")
      widget = mountPublishedCrystal(container, block.crystal);
    else if (block.type === "3d" || block.type === "model")
      widget = createModelViewerBlock(container, block, el);
    else if (block.type === "image" || block.type === "gallery") {
      const media = mediaToCards(
        block.items || block.src || block.images || block,
        {
          defaultTitle: block.title,
          emptyText: "Chưa có hình ảnh minh hoạ.",
          kindHint: "image",
        },
      );
      container.innerHTML = media.html || "";
    }
    if (widget) window.__detailMediaWidgets.push(widget);
  });

  const reactions = Array.isArray(el?.reactions) ? el.reactions : [];
  reactions.forEach((reaction, reactionIndex) => {
    getReactionMediaBlocks(reaction, reactionIndex).forEach((block, idx) => {
      const id = `reaction-media-${el.symbol || "el"}-${reactionIndex}-${idx}`;
      const container = document.getElementById(id);
      if (!container) return;
      let widget = null;
      if (block.type === "video")
        widget = createVideoQuizBlock(container, block, el);
      else if (block.type === "3d" || block.type === "model")
        widget = createModelViewerBlock(container, block, el);
      else if (block.type === "image" || block.type === "gallery") {
        const media = mediaToCards(
          block.items || block.src || block.images || block,
          {
            defaultTitle: block.title,
            emptyText: "Chưa có hình ảnh minh họa.",
            kindHint: "image",
          },
        );
        container.innerHTML = media.html || "";
      }
      if (widget) window.__detailMediaWidgets.push(widget);
    });
  });
}

export { createModelViewerBlock, mountMediaBlocks };
