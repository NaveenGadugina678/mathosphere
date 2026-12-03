import {
  mountCanvas,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: 'Measuring one unbroken stick on a ruler is easy: subtract its start from its end. But what is the total length of a shape split into pieces, full of gaps, or scattered like dust?'
  },
  {
    type: 'p',
    html: '<strong>Lebesgue’s idea</strong> is to measure from the outside, like wrapping an object in strips of tape. Lay down intervals <span class="math" data-tex="I_1, I_2, \\dots">I₁, I₂, …</span> that completely cover every point of your set <span class="nowrap"><span class="math" data-tex="A">A</span>,</span> and add up the total tape length <span class="nowrap"><span class="math" data-tex="\\sum |I_k|">∑ |Iₖ|</span>.</span>'
  },
  {
    type: 'p',
    html: 'Wide strips spill past the edges and bridge empty gaps, so the tape overcounts the true size. As you switch to narrower strips, the wasted overhang shrinks. The <strong>Lebesgue measure</strong> <span class="math" data-tex="\\mu^*(A)">μ*(A)</span> is the tightest possible total tape length needed to cover <span class="nowrap"><span class="math" data-tex="A">A</span>.</span>'
  },
  {
    type: 'formula',
    tex: '\\mu^*(A) = \\inf \\left\\{ \\sum_{k=1}^{\\infty} |I_k| : A \\subseteq \\bigcup_{k=1}^{\\infty} I_k \\right\\}',
    fallback: 'μ*(A) = inf { ∑ |Iₖ| : A ⊆ ⋃ Iₖ }'
  },
  {
    type: 'p',
    html: 'Here <span class="math" data-tex="\\inf">inf</span> simply means the smallest total tape length you can squeeze down to without leaving any point of <span class="math" data-tex="A">A</span> uncovered. Better still, allowing strips of <em>different</em> widths lets this same rule measure infinite dust sets too.'
  }
];

export const tryThis =
  'Start on Two bars with N = 5 to see aqua tape spill into the empty gap, drag N up to 64 to squeeze out the slack, then switch to Middle-third dust.';

/* Build stage-3 Cantor segments (8 pieces of width 1/27) once */
function buildCantor3() {
  let segs = [[0, 1]];
  for (let s = 0; s < 3; s++) {
    const next = [];
    for (const [a, b] of segs) {
      const t = (b - a) / 3;
      next.push([a, a + t], [b - t, b]);
    }
    segs = next;
  }
  return segs;
}

const TARGET_SETS = {
  two: {
    segments: [
      [0.08, 0.31],
      [0.57, 0.84]
    ],
    exact: 0.50
  },
  four: {
    segments: [
      [0.05, 0.14],
      [0.26, 0.39],
      [0.53, 0.64],
      [0.76, 0.91]
    ],
    exact: 0.48
  },
  dust: {
    segments: buildCantor3(),
    exact: 8 / 27
  }
};

/**
 * Computes all uniform grid tiles [k/N, (k+1)/N] intersecting sorted disjoint segments
 * in O(m + K) time with zero duplicate tiles or hash lookups.
 */
function computeCoveredTiles(segments, N) {
  const tiles = [];
  let lastTile = -1;
  for (let i = 0; i < segments.length; i++) {
    const a = segments[i][0];
    const b = segments[i][1];
    const kStart = Math.max(0, Math.floor(a * N + 1e-9));
    const kEnd = Math.min(N - 1, Math.ceil(b * N - 1e-9) - 1);
    for (let k = Math.max(kStart, lastTile + 1); k <= kEnd; k++) {
      tiles.push(k);
      lastTile = k;
    }
  }
  return tiles;
}

export function mount(stage, controls) {
  let setKey = 'two';
  let N = 8;
  let selectedTileIndex = 0;
  let hitBoxes = [];

  const canvasView = mountCanvas(stage, {
    height: 292,
    interactive: true,
    ariaLabel: 'Covering a target set on [0, 1] with strips of width 1 over N to visualize Lebesgue outer measure',
    draw(ctx, width, _height, tc) {
      const target = TARGET_SETS[setKey];
      const tiles = computeCoveredTiles(target.segments, N);
      if (selectedTileIndex >= tiles.length) selectedTileIndex = 0;

      const padL = width < 420 ? 18 : 30;
      const padR = width < 420 ? 18 : 30;
      const drawW = Math.max(120, width - padL - padR);
      const mapX = (x) => padL + x * drawW;

      /* Subtle vertical grid ticks at every strip boundary 1/N */
      const stripY = 44;
      const stripH = 62;
      const rulerY = 132;
      const barH = 26;

      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText(`Covering tape strips (each width 1/${N} = ${(1 / N).toFixed(3)}) — tap any strip to inspect`, padL, 22);

      /* Light dashed grid dividers for all N slots when N <= 32 */
      if (N <= 32) {
        ctx.strokeStyle = tc.hairline;
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 3]);
        for (let k = 0; k <= N; k++) {
          const gx = mapX(k / N);
          ctx.beginPath();
          ctx.moveTo(gx, stripY);
          ctx.lineTo(gx, rulerY + barH);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      /* Draw covering strips in Aqua, with ONE selected strip in Pale Yellow */
      hitBoxes = new Array(tiles.length);
      for (let i = 0; i < tiles.length; i++) {
        const k = tiles[i];
        const x1 = mapX(k / N);
        const x2 = mapX((k + 1) / N);
        const pw = Math.max(2, x2 - x1);
        const isSelected = i === selectedTileIndex;

        ctx.fillStyle = isSelected ? tc.yellow : tc.aqua;
        ctx.fillRect(x1, stripY, pw, stripH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = isSelected ? 1.7 : 1;
        ctx.strokeRect(x1 + 0.5, stripY + 0.5, Math.max(1, pw - 1), stripH - 1);

        /* Soft vertical drop line linking strip down to the ruler */
        ctx.strokeStyle = tc.hairline;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x1, stripY + stripH);
        ctx.lineTo(x1, rulerY);
        ctx.moveTo(x2, stripY + stripH);
        ctx.lineTo(x2, rulerY);
        ctx.stroke();

        hitBoxes[i] = { x1, x2, y1: stripY, y2: stripY + stripH, k };
      }

      /* Draw ruler [0, 1] and target set A in Sage with Olive outline */
      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText('Target set A on [0, 1] (sage)', padL, rulerY - 12);

      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mapX(0), rulerY + barH * 0.5);
      ctx.lineTo(mapX(1), rulerY + barH * 0.5);
      ctx.stroke();

      for (const [a, b] of target.segments) {
        const sx = mapX(a);
        const sw = Math.max(2, mapX(b) - sx);
        ctx.fillStyle = tc.sage;
        ctx.fillRect(sx, rulerY, sw, barH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(sx + 0.5, rulerY + 0.5, Math.max(1, sw - 1), barH - 1);
      }

      /* Ruler ticks 0, 0.5, 1 */
      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'center';
      ctx.fillText('0', mapX(0), rulerY + barH + 13);
      ctx.fillText('0.5', mapX(0.5), rulerY + barH + 13);
      ctx.fillText('1', mapX(1), rulerY + barH + 13);

      /* Bottom comparison bar: True measure (Sage) vs Extra slack/overhang (Aqua) */
      const cmpY = 224;
      const cmpH = 20;
      const coverLen = tiles.length / N;
      const slack = Math.max(0, coverLen - target.exact);
      const exactW = target.exact * drawW;
      const slackW = Math.min(1 - target.exact, slack) * drawW;

      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText('Total tape used = true length (sage) + wasted overhang (aqua):', padL, cmpY - 13);

      /* Background track */
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL + 0.5, cmpY + 0.5, drawW - 1, cmpH - 1);

      if (exactW > 0.5) {
        ctx.fillStyle = tc.sage;
        ctx.fillRect(padL, cmpY, exactW, cmpH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(padL + 0.5, cmpY + 0.5, Math.max(1, exactW - 1), cmpH - 1);
      }
      if (slackW > 0.5) {
        ctx.fillStyle = tc.aqua;
        ctx.fillRect(padL + exactW, cmpY, slackW, cmpH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(padL + exactW + 0.5, cmpY + 0.5, Math.max(1, slackW - 1), cmpH - 1);
      }

      const selTile = tiles[selectedTileIndex];
      readout.set({
        strips: `${tiles.length} × (1/${N})`,
        cover: coverLen.toFixed(4),
        exact: target.exact.toFixed(4),
        slack: `+${slack.toFixed(4)}`,
        focus: selTile !== undefined ? `[${(selTile / N).toFixed(2)}, ${((selTile + 1) / N).toFixed(2)}]` : '—'
      });
    }
  });

  function onCanvasPointer(e) {
    const rect = canvasView.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (let i = 0; i < hitBoxes.length; i++) {
      const b = hitBoxes[i];
      if (x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2) {
        if (selectedTileIndex !== i) {
          selectedTileIndex = i;
          canvasView.redraw();
        }
        break;
      }
    }
  }
  canvasView.canvas.addEventListener('pointerdown', onCanvasPointer);

  const readout = createReadout(stage, [
    { key: 'strips', label: 'Strips:' },
    { key: 'cover', label: 'Tape length:' },
    { key: 'exact', label: 'True μ(A):' },
    { key: 'slack', label: 'Slack:' },
    { key: 'focus', label: 'Yellow strip:' }
  ]);

  createRangeControl(controls, {
    id: 'lm-n',
    label: 'Strip precision N',
    min: 4,
    max: 64,
    step: 1,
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
        label: 'Two bars',
        pressed: true,
        onClick() {
          setKey = 'two';
          selectedTileIndex = 0;
          canvasView.redraw();
        }
      },
      {
        label: 'Four pieces',
        pressed: false,
        onClick() {
          setKey = 'four';
          selectedTileIndex = 0;
          canvasView.redraw();
        }
      },
      {
        label: 'Middle-third dust',
        pressed: false,
        onClick() {
          setKey = 'dust';
          selectedTileIndex = 0;
          canvasView.redraw();
        }
      }
    ],
    { exclusive: true }
  );

  canvasView.redraw();

  return function cleanup() {
    canvasView.canvas.removeEventListener('pointerdown', onCanvasPointer);
    canvasView.cleanup();
  };
}
