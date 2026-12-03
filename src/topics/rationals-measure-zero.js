import {
  mountCanvas,
  createReadout,
  createRangeControl
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: 'Between <span class="math" data-tex="0">0</span> and <span class="nowrap"><span class="math" data-tex="1">1</span>,</span> the rational numbers <span class="math" data-tex="\\mathbb{Q} \\cap [0, 1]">ℚ ∩ [0, 1]</span> sit everywhere — between any two numbers there is another fraction. Yet they are <strong>countable</strong>, meaning we can list them one by one as <span class="math" data-tex="r_1, r_2, r_3, \\dots">r₁, r₂, r₃, …</span> by denominator.'
  },
  {
    type: 'p',
    html: 'Pick any target length budget <span class="nowrap"><span class="math" data-tex="\\varepsilon > 0">ε > 0</span>,</span> no matter how tiny. Place an open interval of width <span class="math" data-tex="\\varepsilon / 2">ε/2</span> centred at <span class="nowrap"><span class="math" data-tex="r_1">r₁</span>,</span> width <span class="math" data-tex="\\varepsilon / 4">ε/4</span> centred at <span class="nowrap"><span class="math" data-tex="r_2">r₂</span>,</span> and in general width <span class="math" data-tex="\\varepsilon / 2^k">ε/2ᵏ</span> centred at <span class="nowrap"><span class="math" data-tex="r_k">rₖ</span>.</span>'
  },
  {
    type: 'formula',
    tex: '\\sum_{k=1}^{\\infty} \\frac{\\varepsilon}{2^k} = \\varepsilon \\left(\\frac{1}{2} + \\frac{1}{4} + \\frac{1}{8} + \\cdots\\right) = \\varepsilon',
    fallback: '∑ ε / 2ᵏ = ε (1/2 + 1/4 + 1/8 + …) = ε'
  },
  {
    type: 'p',
    html: 'Because this covering has total length at most <span class="math" data-tex="\\varepsilon">ε</span> for <em>every</em> <span class="nowrap"><span class="math" data-tex="\\varepsilon > 0">ε > 0</span>,</span> the outer measure of the rationals can only be <span class="nowrap"><span class="math" data-tex="0">0</span>.</span> Being dense does not give a set positive length.'
  }
];

export const tryThis =
  'Set ε to 0.25 and drag N from 1 to 20: notice how fast the yellow k-th interval shrinks while the merged green union along [0, 1] stays well below ε.';

function gcd(a, b) {
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

/* Precompute reduced rationals in [0, 1] ordered by denominator once at module load */
const RATIONALS = [];
for (let q = 1; RATIONALS.length < 24; q++) {
  for (let p = 0; p <= q; p++) {
    if (gcd(p, q) === 1) RATIONALS.push({ p, q, val: p / q });
  }
}

export function mount(stage, controls) {
  let eps = 0.30;
  let N = 8;

  /* Reusable arrays to avoid per-frame allocations on slider drags */
  const clampedStarts = new Float64Array(24);
  const clampedEnds = new Float64Array(24);
  const order = new Int32Array(24);

  const canvasView = mountCanvas(stage, {
    height: 310,
    ariaLabel: 'Covering the first N rational numbers in [0, 1] by shrinking intervals of length epsilon over 2 to the k',
    draw(ctx, width, _height, tc) {
      const padL = width < 420 ? 52 : 66;
      const padR = 22;
      const padT = 14;
      const stackH = 220;
      const drawW = Math.max(100, width - padL - padR);

      const domMin = -0.20;
      const domMax = 1.20;
      const mapX = (v) => padL + ((v - domMin) / (domMax - domMin)) * drawW;

      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (const boundary of [0, 1]) {
        const bx = mapX(boundary);
        ctx.beginPath();
        ctx.moveTo(bx, padT);
        ctx.lineTo(bx, padT + stackH + 34);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const slotH = stackH / Math.max(N, 1);
      const barH = Math.min(13, Math.max(5, slotH * 0.65));

      ctx.font = '11.5px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';

      let sumWidths = 0;
      let clampedCount = 0;
      let len = eps * 0.5;

      for (let i = 0; i < N; i++) {
        const k = i + 1;
        const rat = RATIONALS[i];
        sumWidths += len;
        const half = len * 0.5;
        const a = rat.val - half;
        const b = rat.val + half;
        const ca = a > 0 ? a : 0;
        const cb = b < 1 ? b : 1;
        if (cb > ca) {
          clampedStarts[clampedCount] = ca;
          clampedEnds[clampedCount] = cb;
          order[clampedCount] = clampedCount;
          clampedCount++;
        }

        const y = padT + i * slotH + (slotH - barH) * 0.5;
        const x1 = mapX(a);
        const x2 = mapX(b);
        const pw = Math.max(2, x2 - x1);
        const cx = mapX(rat.val);
        const px = Math.min(x1, cx - pw * 0.5);
        const isLatest = k === N;

        if (slotH >= 10 || isLatest || k === 1) {
          ctx.fillStyle = isLatest ? tc.text : tc.muted;
          ctx.textAlign = 'right';
          ctx.fillText(`r${k}=${rat.p}/${rat.q}`, padL - 8, y + barH * 0.5);
        }

        ctx.fillStyle = isLatest ? tc.yellow : tc.aqua;
        ctx.fillRect(px, y, pw, barH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = isLatest ? 1.4 : 1;
        ctx.strokeRect(px + 0.5, y + 0.5, Math.max(1, pw - 1), Math.max(1, barH - 1));

        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.lineTo(cx, y + barH);
        ctx.stroke();

        len *= 0.5;
      }

      /* Insertion-sort small index list by start endpoint & sweep union */
      for (let i = 1; i < clampedCount; i++) {
        const key = order[i];
        const keyStart = clampedStarts[key];
        let j = i - 1;
        while (j >= 0 && clampedStarts[order[j]] > keyStart) {
          order[j + 1] = order[j];
          j--;
        }
        order[j + 1] = key;
      }

      const lineY = padT + stackH + 30;
      const xZero = mapX(0);
      const xOne = mapX(1);

      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText('Covered union projected onto [0, 1]:', xZero, lineY - 14);

      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xZero, lineY);
      ctx.lineTo(xOne, lineY);
      ctx.stroke();

      let unionLen = 0;
      if (clampedCount > 0) {
        let curA = clampedStarts[order[0]];
        let curB = clampedEnds[order[0]];

        const drawMergedBar = (ua, ub) => {
          unionLen += ub - ua;
          const ux1 = mapX(ua);
          const uw = Math.max(2, mapX(ub) - ux1);
          ctx.fillStyle = tc.sage;
          ctx.fillRect(ux1, lineY - 5, uw, 10);
          ctx.strokeStyle = tc.oliveStroke;
          ctx.lineWidth = 1.1;
          ctx.strokeRect(ux1 + 0.5, lineY - 4.5, Math.max(1, uw - 1), 9);
        };

        for (let i = 1; i < clampedCount; i++) {
          const idx = order[i];
          const s = clampedStarts[idx];
          const e = clampedEnds[idx];
          if (s <= curB) {
            if (e > curB) curB = e;
          } else {
            drawMergedBar(curA, curB);
            curA = s;
            curB = e;
          }
        }
        drawMergedBar(curA, curB);
      }

      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'center';
      ctx.fillText('0', xZero, lineY + 18);
      ctx.fillText('1/2', mapX(0.5), lineY + 18);
      ctx.fillText('1', xOne, lineY + 18);

      const latest = RATIONALS[N - 1];
      readout.set({
        latest: `r${N} = ${latest.p}/${latest.q}`,
        width: (eps / Math.pow(2, N)).toFixed(5),
        sum: `${sumWidths.toFixed(4)} (< ε=${eps.toFixed(2)})`,
        union: unionLen.toFixed(4)
      });
    }
  });

  const readout = createReadout(stage, [
    { key: 'latest', label: 'k-th rational:' },
    { key: 'width', label: 'Width ε/2ᴺ:' },
    { key: 'sum', label: 'Sum so far:' },
    { key: 'union', label: 'Union on [0,1]:' }
  ]);

  createRangeControl(controls, {
    id: 'rat-eps',
    label: 'Budget ε',
    min: 0.05,
    max: 0.80,
    step: 0.05,
    value: eps,
    format: (v) => v.toFixed(2),
    onChange(val) {
      eps = val;
      canvasView.redraw();
    }
  });

  createRangeControl(controls, {
    id: 'rat-n',
    label: 'Terms N',
    min: 1,
    max: 20,
    step: 1,
    value: N,
    onChange(val) {
      N = val;
      canvasView.redraw();
    }
  });

  canvasView.redraw();
  return canvasView.cleanup;
}
