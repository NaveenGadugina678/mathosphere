import {
  el,
  prefersReducedMotion,
  reducedMotionMQ,
  createButtonGroup
} from './dom.js';
import { loadThree } from './loaders.js';

/**
 * Shared lazy Three.js WebGL stage with pointer-drag, arrow-key rotation,
 * ResizeObserver, IntersectionObserver, visibility pause, reduced-motion guard,
 * and automatic resource cleanup.
 */
export async function mountStage3D(stage, controls, {
  ariaLabel,
  initScene,
  getBoundRadius,
  initialRotX = 0.55,
  initialRotY = 0.65
}) {
  const loading = el('div', { className: 'stage-status', textContent: 'Loading 3D scene…' });
  stage.appendChild(loading);

  let THREE;
  try {
    THREE = await loadThree();
  } catch (_) {
    if (!stage.isConnected) return () => {};
    loading.textContent =
      '3D graphics could not be loaded (three.js is unavailable offline or blocked). The formula and 2D topics remain available.';
    return () => {};
  }

  if (!stage.isConnected) return () => {};

  const testCanvas = document.createElement('canvas');
  const hasGL = !!(
    window.WebGLRenderingContext &&
    (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl'))
  );
  if (!hasGL) {
    loading.textContent = '3D graphics aren’t available in this browser (WebGL is disabled or unsupported).';
    return () => {};
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  } catch (_) {
    loading.textContent = '3D graphics aren’t available in this browser (WebGL context could not be created).';
    return () => {};
  }

  let autoRotate = false;
  let rotX = initialRotX;
  let rotY = initialRotY;
  let needsRender = true;
  let isVisible = true;
  let rafId = null;
  let disposed = false;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const wrap = el('div', {
    className: 'canvas-3d-wrap',
    tabindex: '0',
    role: 'img',
    'aria-label': ariaLabel
  });
  wrap.appendChild(renderer.domElement);
  wrap.appendChild(el('span', { className: 'stage-hint', textContent: 'Drag or arrow keys to rotate' }));
  loading.replaceWith(wrap);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const group = new THREE.Group();
  scene.add(group);

  const l1 = new THREE.AmbientLight(0xffffff, 0.88);
  const l2 = new THREE.DirectionalLight(0xffffff, 0.58);
  l2.position.set(4, 6, 5);
  const l3 = new THREE.DirectionalLight(0xb1f8f2, 0.35);
  l3.position.set(-4, -3, 2);
  scene.add(l1, l2, l3);

  function updateCameraFit() {
    const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const effectiveTan = Math.tan(halfFov) * Math.min(1, camera.aspect || 1);
    const radius = getBoundRadius();
    camera.position.set(0, 0, Math.max(5.4, (radius * 1.24) / effectiveTan));
  }

  function requestRender() {
    updateCameraFit();
    needsRender = true;
  }

  function setRotation(rx, ry) {
    rotX = rx;
    rotY = ry;
    needsRender = true;
  }

  const sceneHandle = initScene({ THREE, scene, group, requestRender, setRotation });

  function resize() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
    renderer.setSize(w, h, false);
  }

  const [autoBtn] = createButtonGroup(controls, [
    {
      label: 'Auto-rotate: Off',
      pressed: false,
      onClick(btn) {
        if (prefersReducedMotion()) {
          autoRotate = false;
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = 'Auto-rotate: Off (reduced motion)';
          return;
        }
        autoRotate = !autoRotate;
        btn.setAttribute('aria-pressed', autoRotate ? 'true' : 'false');
        btn.textContent = autoRotate ? 'Auto-rotate: On' : 'Auto-rotate: Off';
        needsRender = true;
      }
    }
  ]);

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function onPointerDown(e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    wrap.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    rotY += (e.clientX - lastX) * 0.01;
    rotX = Math.max(-1.45, Math.min(1.45, rotX + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    needsRender = true;
  }
  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
  }
  function onKeyDown(e) {
    const step = 0.12;
    if (e.key === 'ArrowLeft') { rotY -= step; needsRender = true; e.preventDefault(); }
    else if (e.key === 'ArrowRight') { rotY += step; needsRender = true; e.preventDefault(); }
    else if (e.key === 'ArrowUp') { rotX = Math.max(-1.45, rotX - step); needsRender = true; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { rotX = Math.min(1.45, rotX + step); needsRender = true; e.preventDefault(); }
  }

  wrap.addEventListener('pointerdown', onPointerDown);
  wrap.addEventListener('pointermove', onPointerMove);
  wrap.addEventListener('pointerup', onPointerUp);
  wrap.addEventListener('pointercancel', onPointerUp);
  wrap.addEventListener('keydown', onKeyDown);

  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) needsRender = true;
    },
    { threshold: 0.05 }
  );
  io.observe(stage);

  function onVisibility() {
    if (!document.hidden) needsRender = true;
  }
  function onReducedMotionChange() {
    if (prefersReducedMotion() && autoRotate) {
      autoRotate = false;
      autoBtn.setAttribute('aria-pressed', 'false');
      autoBtn.textContent = 'Auto-rotate: Off';
    }
  }
  document.addEventListener('visibilitychange', onVisibility);
  reducedMotionMQ.addEventListener('change', onReducedMotionChange);

  resize();

  let lastTime = performance.now();
  function frame(now) {
    if (disposed) return;
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (!document.hidden && isVisible) {
      if (autoRotate && !dragging && !prefersReducedMotion()) {
        rotY += dt * 0.35;
        needsRender = true;
      }
      if (needsRender) {
        group.rotation.x = rotX;
        group.rotation.y = rotY;
        renderer.render(scene, camera);
        needsRender = false;
      }
    }
    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  return function cleanup() {
    disposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    reducedMotionMQ.removeEventListener('change', onReducedMotionChange);
    wrap.removeEventListener('pointerdown', onPointerDown);
    wrap.removeEventListener('pointermove', onPointerMove);
    wrap.removeEventListener('pointerup', onPointerUp);
    wrap.removeEventListener('pointercancel', onPointerUp);
    wrap.removeEventListener('keydown', onKeyDown);
    if (sceneHandle && typeof sceneHandle.dispose === 'function') {
      sceneHandle.dispose();
    }
    renderer.dispose();
  };
}
