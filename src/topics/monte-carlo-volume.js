import {
  mountCanvas,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: '<em>Wait — how can throwing blindfolded darts possibly measure an area?</em> Picture a curvy pond sitting inside a square lawn of area <span class="nowrap"><span class="math" data-tex="1">1</span>.</span> If you toss <span class="math" data-tex="N">N</span> completely random darts across the lawn, the fraction that splash inside the pond mirrors the pond’s share of the lawn.'
  },
  {
    type: 'formula',
    tex: '\\text{Estimated area} = \\frac{\\text{Hits inside}}{N} \\times \\text{Box area}',
    fallback: 'Estimated area = (Hits inside / N) × Box area'
  },
  {
    type: 'p',
    html: '<em>What if my first twenty throws get unlucky?</em> With just a few darts, luck swings wildly. Throw hundreds or thousands and random overshoots and undershoots cancel out — the error shrinks roughly like <span class="nowrap"><span class="math" data-tex="1/\\sqrt{N}">1/√N</span>.</span>'
  },
  {
    type: 'p',
    html: '<strong>Why this matters.</strong> On a flat 2D square, measuring with a grid beats throwing darts. <strong>But what about a 20-dimensional shape</strong> in physics, finance, or AI? A grid with only 10 ticks per side needs <span class="math" data-tex="10^{20}">10²⁰</span> points — impossible — whereas random darts keep the <em>exact same</em> <span class="math" data-tex="1/\\sqrt{N}">1/√N</span> accuracy in any dimension!'
  }
];

export const tryThis =
  'Start at N = 40 and click Toss new darts a few times to watch the π estimate jump around. Then drag N up to 2500 to watch it settle near 3.14, and switch to Curvy pond to measure a shape with no ruler formula.';

const MAX_DARTS = 2500;

function isInsidePond(x, y) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const r = Math.hypot(dx, dy);
  if (r > 0.48) return false;
  const phi = Math.atan2(dy, dx);
  const boundary = 0.32 + 0.09 * Math.cos(2 * phi) + 0.05 * Math.sin(3 * phi);
  return r <= boundary;
}

/* Exact polar integral: pi * (0.32^2 + (0.09^2 + 0.05^2)/2) = 0.1077 * pi */
const POND_EXACT = Math.PI * (0.32 * 0.32 + (0.09 * 0.09 + 0.05 * 0.05) * 0.5);
const QUARTER_EXACT = Math.PI * 0.25;

export function mount(stage, controls) {
  let shapeKey = 'quarter';
  let N = 200;

  /* Reusable typed arrays + O(1) prefix-sum arrays */
  const dartX = new Float32Array(MAX_DARTS);
  const dartY = new Float32Array(MAX_DARTS);
  const prefixQuarter = new Int32Array(MAX_DARTS + 1);
  const prefixPond = new Int32Array(MAX_DARTS + 1);

  function tossDarts() {
    let qHits = 0;
    let pHits = 0;
    for (let i = 0; i < MAX_DARTS; i++) {
      const x = Math.random();
      const y = Math.random();
      dartX[i] = x;
      dartY[i] = y;
      if (x * x + y * y <= 1) qHits++;
      if (isInsidePond(x, y)) pHits++;
      prefixQuarter[i + 1] = qHits;
      prefixPond[i + 1] = pHits;
    }
  }
  tossDarts();

  const canvasView = mountCanvas(stage, {
    height: 306,
    ariaLabel: 'Random darts thrown inside a unit square to estimate the area of a quarter circle or curvy pond',
    draw(ctx, width, height, tc) {
      const isNarrow = width < 520;
      const boxSize = isNarrow
        ? Math.min(195, width - 36)
        : Math.min(240, width * 0.48);
      const boxX = isNarrow ? (width - boxSize) * 0.5 : Math.max(24, width * 0.10);
      const boxY = 30;

      const toPxX = (x) => boxX + x * boxSize;
      const toPxY = (y) => boxY + (1 - y) * boxSize; // y=0 at bottom

      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Random darts in unit square [0, 1]²', boxX, 15);

      /* Unit square border */
      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxSize - 1, boxSize - 1);

      /* Target region outline & soft Sage fill */
      ctx.save();
      ctx.beginPath();
      if (shapeKey === 'quarter') {
        ctx.moveTo(toPxX(0), toPxY(0));
        ctx.lineTo(toPxX(1), toPxY(0));
        ctx.arc(toPxX(0), toPxY(0), boxSize, 0, -Math.PI * 0.5, true);
        ctx.closePath();
      } else {
        for (let i = 0; i <= 96; i++) {
          const phi = (i / 96) * Math.PI * 2;
          const rad = 0.32 + 0.09 * Math.cos(2 * phi) + 0.05 * Math.sin(3 * phi);
          const px = toPxX(0.5 + rad * Math.cos(phi));
          const py = toPxY(0.5 + rad * Math.sin(phi));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      ctx.fillStyle = tc.sage;
      ctx.globalAlpha = 0.45;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      /* Draw darts 0 .. N-2 (Aqua hits with Olive border, hollow Olive misses) */
      const dotR = N > 800 ? 2.1 : N > 250 ? 2.7 : 3.4;
      for (let i = 0; i < N; i++) {
        const x = dartX[i];
        const y = dartY[i];
        const hit = shapeKey === 'quarter' ? (x * x + y * y <= 1) : isInsidePond(x, y);
        const px = toPxX(x);
        const py = toPxY(y);
        const isLast = i === N - 1;

        ctx.beginPath();
        ctx.arc(px, py, isLast ? dotR + 2 : dotR, 0, Math.PI * 2);
        if (isLast) {
          /* Single Pale-Yellow highlight dart */
          ctx.fillStyle = tc.yellow;
          ctx.fill();
          ctx.strokeStyle = tc.oliveStroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (hit) {
          ctx.fillStyle = tc.aqua;
          ctx.fill();
          ctx.strokeStyle = tc.oliveStroke;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        } else {
          ctx.strokeStyle = tc.olive;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }

      /* O(1) prefix-sum hit lookup */
      const hits = shapeKey === 'quarter' ? prefixQuarter[N] : prefixPond[N];
      const estArea = hits / N;
      const exactArea = shapeKey === 'quarter' ? QUARTER_EXACT : POND_EXACT;
      const errPct = (Math.abs(estArea - exactArea) / exactArea) * 100;

      /* Convergence gauge bar (right panel on desktop, bottom bar on narrow mobile) */
      const barX = isNarrow ? boxX : boxX + boxSize + 28;
      const barY = isNarrow ? boxY + boxSize + 28 : boxY + 54;
      const barW = isNarrow ? boxSize : Math.max(120, width - barX - 24);
      const barH = 22;

      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText('Area estimate (aqua) vs exact target line:', barX, barY - 14);

      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);

      const estW = Math.min(1, Math.max(0, estArea)) * barW;
      if (estW > 0.5) {
        ctx.fillStyle = tc.aqua;
        ctx.fillRect(barX, barY, estW, barH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(barX + 0.5, barY + 0.5, Math.max(1, estW - 1), barH - 1);
      }

      const exactX = barX + exactArea * barW;
      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(exactX, barY - 5);
      ctx.lineTo(exactX, barY + barH + 5);
      ctx.stroke();

      if (!isNarrow) {
        ctx.fillStyle = tc.text;
        ctx.font = '600 13px ui-monospace, Menlo, monospace';
        ctx.fillText(
          shapeKey === 'quarter'
            ? `4 × (${hits}/${N}) ≈ ${(estArea * 4).toFixed(3)}   (π ≈ 3.142)`
            : `Hits/N = ${hits}/${N} = ${estArea.toFixed(4)}`,
          barX,
          barY + barH + 26
        );
        ctx.font = '12px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = tc.muted;
        ctx.fillText('Aqua dots = inside · Hollow = outside · Yellow = last dart', barX, barY + barH + 52);
      }

      readout.set({
        hits: `${hits} / ${N}`,
        estimate: shapeKey === 'quarter'
          ? `${estArea.toFixed(4)} (π ≈ ${(estArea * 4).toFixed(3)})`
          : estArea.toFixed(4),
        exact: exactArea.toFixed(4),
        error: `${errPct.toFixed(2)}%`
      });
    }
  });

  const readout = createReadout(stage, [
    { key: 'hits', label: 'Hits / N:' },
    { key: 'estimate', label: 'Estimated:' },
    { key: 'exact', label: 'Exact:' },
    { key: 'error', label: 'Error:' }
  ]);

  createRangeControl(controls, {
    id: 'mc-n',
    label: 'Darts N',
    min: 10,
    max: MAX_DARTS,
    step: 10,
    value: N,
    onChange(val) {
      N = val;
      canvasView.redraw();
    }
  });

  createButtonGroup(
    controls,
    [
      {
        label: 'Quarter circle',
        pressed: true,
        onClick() {
          shapeKey = 'quarter';
          canvasView.redraw();
        }
      },
      {
        label: 'Curvy pond',
        pressed: false,
        onClick() {
          shapeKey = 'pond';
          canvasView.redraw();
        }
      }
    ],
    { exclusive: true }
  );

  createButtonGroup(controls, [
    {
      label: 'Toss new darts',
      pressed: false,
      onClick() {
        tossDarts();
        canvasView.redraw();
      }
    }
  ]);

  canvasView.redraw();
  return canvasView.cleanup;
}
