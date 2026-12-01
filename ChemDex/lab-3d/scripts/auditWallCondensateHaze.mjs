import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && /shader|webgl|VFX event/i.test(message.text())) errors.push(message.text()); });
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => { localStorage.setItem('chemlab_vfx_quality_preference', 'low'); performance.setResourceTimingBufferSize(6000); });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  const report = await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { _roots }, THREE, { vesselLiquidSurfaceY }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/three.js')), import(resource('/src/science/vesselGeometry.ts')),
    ]);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const id = 'wet-glass-audit';
    const wall = { inner_g: 0.003, outer_g: 0.002, innerWall_c: 25, outerWall_c: 25, dewPoint_c: 12,
      returned_g: 0, drainedOutside_g: 0, ambientCollected_g: 0, ambientReleased_g: 0, heatRejected_J: 0, heatTransferredToSample_J: 0,
      innerBeads: [{ mass_g: 0.003, y: 0.55, theta: -Math.PI / 2, sliding: false }],
      outerBeads: [{ mass_g: 0.002, y: -0.5, theta: Math.PI / 2, sliding: false }] };
    const sample = { id, name: 'Wet glass', type: 'beaker', capacity_ml: 100, position: [0, -.135, 0], rotationY: 0,
      isLocked: true, temperature_c: 25, ph: 7, volume_ml: 30, volume: .3, mass_g: 30,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
      hasGas: false, hasPrecipitate: false, isBoiling: false, wallCondensation: wall };
    app.setState({ vessels: { [id]: sample }, vesselIds: [id], burners: {}, burnerIds: [], isSimulationPaused: true });
    let scene, mesh;
    for (let i = 0; i < 180 && !mesh; i++) {
      await frame();
      scene = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene;
      mesh = scene?.getObjectByName('wall_condensate_haze_' + id + '_inner');
    }
    if (!mesh) throw Error('Expected wet glass renderer');
    let uniforms;
    const compile = mesh.material.onBeforeCompile.bind(mesh.material);
    mesh.material.onBeforeCompile = (shader, renderer) => { compile(shader, renderer); uniforms = shader.uniforms; };
    mesh.material.customProgramCacheKey = () => 'wet-glass-browser-audit';
    mesh.material.needsUpdate = true;
    for (let i = 0; i < 180 && !uniforms; i++) await frame();
    if (!uniforms) throw Error('Condensate shader failed to compile');
    const drops = scene.getObjectByName('wall_condensate_droplets_' + id);
    if (!drops) throw Error('Expected finite condensate drops');
    let dropUniforms;
    const compileDrops = drops.material.onBeforeCompile.bind(drops.material);
    drops.material.onBeforeCompile = (shader, renderer) => { compileDrops(shader, renderer); dropUniforms = shader.uniforms; };
    drops.material.customProgramCacheKey = () => 'wet-glass-drops-browser-audit';
    drops.material.needsUpdate = true;
    for (let i = 0; i < 180 && !dropUniforms; i++) await frame();
    if (!dropUniforms) throw Error('Finite drop shader failed to compile');

    // Render the real cap geometry and clipping shader in isolation. Opaque
    // white shading makes alpha coverage measurable without glass/refraction.
    const mask = index => {
      const renderer = _roots.get(document.querySelector('#manual-lab canvas')).store.getState().gl;
      const matrix = new THREE.Matrix4(); drops.getMatrixAt(index, matrix);
      const center = new THREE.Vector3().setFromMatrixPosition(matrix), radius = matrix.getMaxScaleOnAxis();
      const geometry = drops.geometry.clone();
      geometry.getAttribute('aCondensateInner').setX(0, drops.geometry.getAttribute('aCondensateInner').getX(index));
      const material = new THREE.MeshPhysicalMaterial({ color: 'white', roughness: 1, side: THREE.DoubleSide });
      material.onBeforeCompile = drops.material.onBeforeCompile;
      material.customProgramCacheKey = () => 'wet-glass-cap-mask-browser-audit';
      const cap = new THREE.InstancedMesh(geometry, material, 1); cap.setMatrixAt(0, matrix);
      const view = new THREE.Scene(); view.add(cap, new THREE.AmbientLight('white', 2));
      const camera = new THREE.OrthographicCamera(-radius * 1.2, radius * 1.2, radius * 1.2, -radius * 1.2, .01, 10);
      camera.position.copy(center).add(new THREE.Vector3(0, 0, 2)); camera.lookAt(center);
      const target = new THREE.WebGLRenderTarget(128, 128), pixels = new Uint8Array(128 * 128 * 4);
      const previousTarget = renderer.getRenderTarget(), clearColor = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha();
      try {
        renderer.setRenderTarget(target); renderer.setClearColor('black', 0); renderer.clear();
        renderer.render(view, camera); renderer.readRenderTargetPixels(target, 0, 0, 128, 128, pixels);
        let visible = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 20) visible++;
        return visible;
      } finally {
        renderer.setRenderTarget(previousTarget); renderer.setClearColor(clearColor, clearAlpha);
        target.dispose(); cap.dispose(); geometry.dispose(); material.dispose();
      }
    };
    const exposedInner = mask(0), exposedOuter = mask(1), ledger = JSON.stringify(app.getState().vessels[id].wallCondensation);
    const instanceVersion = drops.instanceMatrix.version;
    for (let i = 0; i < 5; i++) await frame();
    const staticInstances = drops.instanceMatrix.version === instanceVersion;
    const unchangedLedger = ledger === JSON.stringify(app.getState().vessels[id].wallCondensation);
    app.setState({ vessels: { [id]: { ...sample, volume_ml: 90, volume: .9, mass_g: 90,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 90, moles: 90 / 18.015 }] } } });
    for (let i = 0; i < 5; i++) await frame();
    const submergedInner = mask(0), filledOuter = mask(1);
    const crossing = { ...sample, wallCondensation: { ...wall,
      innerBeads: [{ ...wall.innerBeads[0], y: vesselLiquidSurfaceY(sample) + .003 }] } };
    app.setState({ vessels: { [id]: crossing } });
    for (let i = 0; i < 5; i++) await frame();
    const crossingInner = mask(0);
    app.setState({ vessels: { [id]: { ...crossing, volume_ml: 0, volume: 0, mass_g: 0, contents: [] } } });
    for (let i = 0; i < 5; i++) await frame();
    const dryInner = mask(0);
    app.setState({ vessels: { [id]: { ...sample,
      liquidMotion: { angularSpeed_rad_s: 48, phase_rad: 1.2, remainder_s: 0 } } } });
    for (let i = 0; i < 5; i++) await frame();
    const carrier = new THREE.Matrix4(); drops.getMatrixAt(0, carrier);
    const center = new THREE.Vector3().setFromMatrixPosition(carrier), r2 = center.x ** 2 + center.z ** 2;
    const vortex = dropUniforms.uCondensateVortex.value.clone(), flatY = dropUniforms.uCondensateHeadspace.value.w;
    const rimY = vortex.z + vortex.y * r2 / (vortex.x + r2);
    const vortexSample = { ...sample, liquidMotion: { angularSpeed_rad_s: 48, phase_rad: 1.2, remainder_s: 0 },
      wallCondensation: { ...wall, inner_g: 1e-7,
        innerBeads: [{ ...wall.innerBeads[0], mass_g: 1e-7, y: (flatY + rimY) / 2 }] } };
    app.setState({ vessels: { [id]: vortexSample } });
    for (let i = 0; i < 5; i++) await frame();
    const vortexInner = mask(0);
    app.setState({ vessels: { [id]: { ...vortexSample, liquidMotion: undefined } } });
    for (let i = 0; i < 5; i++) await frame();
    const flatInner = mask(0);
    app.setState({ vessels: { [id]: sample } });
    for (let i = 0; i < 5; i++) await frame();
    const geometry = mesh.geometry, texture = uniforms.uCondensateCoverage.value;
    const before = [...texture.image.data];
    const plane = uniforms.uCondensateHeadspace.value.toArray();
    for (let i = 0; i < 5; i++) await frame();
    const frozen = before.every((value, i) => value === texture.image.data[i]);
    app.setState({ vessels: { [id]: { ...sample, position: [1, -.135, .4], rotationZ: .65 } } });
    for (let i = 0; i < 5; i++) await frame();
    const tilted = uniforms.uCondensateHeadspace.value.toArray();
    const sharedTiltBoundary = tilted.every((value, i) => Math.abs(value - dropUniforms.uCondensateHeadspace.value.getComponent(i)) < 1e-10);
    const attached = before.every((value, i) => value === texture.image.data[i]);
    app.setState({ vessels: { [id]: { ...app.getState().vessels[id], volume_ml: 60,
      wallCondensation: { ...wall, inner_g: .001, innerBeads: [{ ...wall.innerBeads[0], mass_g: .001, y: -.3, theta: 2 }] } } } });
    for (let i = 0; i < 5; i++) await frame();
    const movedPatch = before.some((value, i) => value !== texture.image.data[i]);
    const fillPlane = uniforms.uCondensateHeadspace.value.toArray();
    const stableGeometry = mesh.geometry === geometry;
    app.setState({ vessels: { [id]: { ...app.getState().vessels[id], wallCondensation: { ...wall, innerBeads: undefined } } } });
    for (let i = 0; i < 5; i++) await frame();
    const legacy = uniforms.uCondensateLegacy.value.x;
    app.setState({ vessels: { [id]: { ...sample, wallCondensation: { ...wall, inner_g: 0, outer_g: 0 } } } });
    for (let i = 0; i < 5; i++) await frame();
    return { exposedInner, exposedOuter, submergedInner, filledOuter, crossingInner, dryInner, vortexInner, flatInner,
      staticInstances, unchangedLedger, sharedTiltBoundary,
      wetPixels: before.filter(value => value > 0).length, totalPixels: before.length,
      frozen, attached, plane, tilted, fillPlane, movedPatch, stableGeometry, legacy,
      dryUnmounted: !scene.getObjectByName('wall_condensate_haze_' + id + '_inner') };
  });
  assert.ok(report.wetPixels > 0 && report.wetPixels < report.totalPixels / 2);
  assert.ok(report.frozen && report.attached && report.movedPatch && report.stableGeometry && report.dryUnmounted);
  assert.ok(Math.abs(report.tilted[0] - Math.sin(.65)) < 1e-6, JSON.stringify(report));
  assert.ok(Math.abs(report.tilted[1] - Math.cos(.65)) < 1e-6);
  assert.ok(report.fillPlane[3] > report.tilted[3]);
  assert.ok(report.legacy > 0);
  assert.ok(report.exposedInner > 0 && report.exposedOuter > 0, JSON.stringify(report));
  assert.equal(report.submergedInner, 0);
  assert.equal(report.filledOuter, report.exposedOuter);
  assert.ok(report.crossingInner > 0 && report.crossingInner < report.dryInner, JSON.stringify(report));
  assert.ok(report.flatInner > 0 && report.vortexInner === 0, JSON.stringify(report));
  assert.ok(report.staticInstances && report.unchangedLedger && report.sharedTiltBoundary);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
