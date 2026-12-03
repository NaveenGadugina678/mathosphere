import {
  mountCanvas,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: 'When a matrix transforms a flat plane, it stretches and tilts almost every arrow away from its original direction. An <strong>eigenvector</strong> is a rare arrow <span class="math" data-tex="\\mathbf{v}">v</span> that refuses to turn — after the matrix acts, the new arrow <span class="math" data-tex="A\\mathbf{v}">Av</span> still sits squarely on the exact same line.'
  },
  {
    type: 'formula',
    tex: 'A\\mathbf{v} = \\lambda\\,\\mathbf{v}',
    fallback: 'Av = λ v'
  },
  {
    type: 'p',
    html: 'On that special line, the matrix behaves just like ordinary number multiplication: it stretches the arrow by <span class="nowrap"><span class="math" data-tex="\\lambda">λ</span>,</span> shrinks it, or flips it backward if <span class="math" data-tex="\\lambda < 0">λ < 0</span>. That scaling number <span class="math" data-tex="\\lambda">λ</span> is its <strong>eigenvalue</strong>.'
  },
  {
    type: 'p',
    html: 'That also explains why a pure rotation has <strong>no</strong> real eigenvectors: if every single arrow turns by <span class="math" data-tex="45^\\circ">45°</span>, not a single direction can stay on its own line.'
  }
];

export const tryThis =
  'Drag around the circle (or slide θ) on Stretch & tilt until the output arrow lands squarely on the dashed line and flashes yellow. Then pick Rotation (45°) and see why alignment is impossible.';

const PRESETS = {
  stretchTilt: {
    label: 'Stretch & tilt',
    m: [1.5, 0.6, 0.2, 1.1],
    /* Exact integer eigenvectors: (3, 1) -> λ=1.7, (1, -1) -> λ=0.9 */
    eigenAngles: [Math.atan2(1, 3), Math.atan2(-1, 1)]
  },
  shear: {
    label: 'Shear',
    m: [1.0, 0.9, 0.0, 1.0],
    /* Single eigendirection along x-axis: (1, 0) -> λ=1.0 */
    eigenAngles: [0]
  },
  flip: {
    label: 'Flip & stretch',
    m: [1.4, 0.0, 0.0, -0.8],
    /* Horizontal λ=+1.4, vertical λ=-0.8 */
    eigenAngles: [0, Math.PI * 0.5]
  },
  rotate: {
    label: 'Rotation (45°)',
    m: [Math.SQRT1_2, -Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2],
    /* Zero real eigenvectors */
    eigenAngles: []
  }
};

function drawArrow(ctx, x0, y0, x1, y1, fill, stroke, width = 2.4) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const headLen = Math.min(13, len * 0.35);
  const headW = 5.5;

  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * headLen * 0.7, y1 - uy * headLen * 0.7);
  ctx.stroke();

  const bx = x1 - ux * headLen;
  const by = y1 - uy * headLen;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx - uy * headW, by + ux * headW);
  ctx.lineTo(bx + uy * headW, by - ux * headW);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function mount(stage, controls) {
  let presetKey = 'stretchTilt';
  let angleDeg = 32;
  let sliderRef = null;

  const canvasView = mountCanvas(stage, {
    height: 310,
    interactive: true,
    ariaLabel: 'Interactive 2D plane comparing input direction v and transformed arrow Av to find eigenvectors',
    draw(ctx, width, height, tc) {
      const preset = PRESETS[presetKey];
      const [a, b, c, d] = preset.m;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const scale = Math.min(width, height) * 0.24;

      const toPx = (x, y) => [cx + x * scale, cy - y * scale];

      /* Subtle coordinate axes */
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, cy);
      ctx.lineTo(width - 16, cy);
      ctx.moveTo(cx, 14);
      ctx.lineTo(cx, height - 14);
      ctx.stroke();

      /* Unit circle (faint olive) */
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.stroke();

      /* Transformed image of unit circle (A * circle) in solid olive */
      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        const ux = Math.cos(ang);
        const uy = Math.sin(ang);
        const tx = a * ux + b * uy;
        const ty = c * ux + d * uy;
        const [px, py] = toPx(tx, ty);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      /* Subtle olive target markers on the unit circle along real eigen-lines */
      for (const eAng of preset.eigenAngles) {
        for (const sgn of [1, -1]) {
          const [ex, ey] = toPx(sgn * Math.cos(eAng), sgn * Math.sin(eAng));
          ctx.fillStyle = tc.sage;
          ctx.strokeStyle = tc.oliveStroke;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ex, ey, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      /* Input vector v & output vector Av */
      const theta = (angleDeg * Math.PI) / 180;
      const vx = Math.cos(theta);
      const vy = Math.sin(theta);
      const avx = a * vx + b * vy;
      const avy = c * vx + d * vy;

      /* Dashed infinite span line along v */
      const lineExtent = Math.max(width, height);
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(cx - vx * lineExtent, cy + vy * lineExtent);
      ctx.lineTo(cx + vx * lineExtent, cy - vy * lineExtent);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Check alignment between v and Av via cross product sin(delta) */
      const avLen = Math.hypot(avx, avy);
      const cross = vx * avy - vy * avx;
      const dot = vx * avx + vy * avy;
      const sinErr = avLen > 1e-6 ? Math.abs(cross) / avLen : 0;
      const aligned = avLen > 1e-6 && sinErr < 0.045; // within ~2.6 degrees

      const [vPx, vPy] = toPx(vx, vy);
      const [avPx, avPy] = toPx(avx, avy);

      /* Draw Av first (or yellow highlight when aligned!), then input v cleanly alongside */
      drawArrow(
        ctx,
        cx,
        cy,
        avPx,
        avPy,
        aligned ? tc.yellow : tc.aqua,
        tc.oliveStroke,
        aligned ? 3.2 : 2.6
      );
      drawArrow(ctx, cx, cy, vPx, vPy, tc.sage, tc.olive, 2.2);

      /* Clean labels next to arrow tips */
      ctx.font = '600 12.5px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = tc.text;
      ctx.fillText('v', vPx + vx * 12 - 4, vPy - vy * 12);
      ctx.fillText(aligned ? 'Av = λv' : 'Av', avPx + (avLen > 0.05 ? (avx / avLen) * 14 : 10) - 8, avPy - (avLen > 0.05 ? (avy / avLen) * 14 : 0));

      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = tc.muted;
      ctx.fillText('Drag anywhere on the circle to aim v', 14, 20);

      const turnDeg = (Math.atan2(cross, dot) * 180) / Math.PI;
      readout.set({
        angle: `${angleDeg}°`,
        turn: aligned ? '0.0° — Aligned on span!' : `${turnDeg >= 0 ? '+' : ''}${turnDeg.toFixed(1)}° off line`,
        lambda: aligned ? `λ ≈ ${dot.toFixed(2)}` : 'not an eigenvector'
      });
    }
  });

  const readout = createReadout(stage, [
    { key: 'angle', label: 'Direction θ:' },
    { key: 'turn', label: 'Turn:' },
    { key: 'lambda', label: 'Scale λ:' }
  ]);

  function aimFromPointer(e) {
    const rect = canvasView.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width * 0.5;
    const dy = -(e.clientY - rect.top - rect.height * 0.5);
    if (Math.hypot(dx, dy) < 6) return;
    let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    if (deg < 0) deg += 360;
    angleDeg = deg;
    if (sliderRef) {
      sliderRef.input.value = String(deg);
      sliderRef.output.textContent = `${deg}°`;
    }
    canvasView.redraw();
  }

  let dragging = false;
  canvasView.canvas.style.touchAction = 'none';
  function onPointerDown(e) {
    e.preventDefault();
    dragging = true;
    canvasView.canvas.setPointerCapture(e.pointerId);
    aimFromPointer(e);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    aimFromPointer(e);
  }
  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    try { canvasView.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  }

  canvasView.canvas.addEventListener('pointerdown', onPointerDown);
  canvasView.canvas.addEventListener('pointermove', onPointerMove);
  canvasView.canvas.addEventListener('pointerup', onPointerUp);
  canvasView.canvas.addEventListener('pointercancel', onPointerUp);

  sliderRef = createRangeControl(controls, {
    id: 'eig-theta',
    label: 'Direction θ',
    min: 0,
    max: 360,
    step: 1,
    value: angleDeg,
    format: (v) => `${v}°`,
    onChange(val) {
      angleDeg = val;
      canvasView.redraw();
    }
  });

  createButtonGroup(
    controls,
    Object.entries(PRESETS).map(([key, spec]) => ({
      label: spec.label,
      pressed: key === presetKey,
      onClick() {
        presetKey = key;
        canvasView.redraw();
      }
    })),
    { exclusive: true }
  );

  canvasView.redraw();

  return function cleanup() {
    canvasView.canvas.removeEventListener('pointerdown', onPointerDown);
    canvasView.canvas.removeEventListener('pointermove', onPointerMove);
    canvasView.canvas.removeEventListener('pointerup', onPointerUp);
    canvasView.canvas.removeEventListener('pointercancel', onPointerUp);
    canvasView.cleanup();
  };
}
