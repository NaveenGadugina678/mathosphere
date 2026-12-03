import {
  el,
  svgEl,
  getThemeColors,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: 'To measure the area under a non-negative curve <span class="math" data-tex="f(x)">f(x)</span> over the interval <span class="nowrap"><span class="math" data-tex="[0, 1]">[0, 1]</span>,</span> Riemann and Lebesgue cut the picture along perpendicular axes.'
  },
  {
    type: 'p',
    html: '<strong>Riemann</strong> cuts the horizontal floor <span class="math" data-tex="[0, 1]">[0, 1]</span> into <span class="math" data-tex="n">n</span> equal strips of width <span class="nowrap"><span class="math" data-tex="\\Delta x = 1/n">Δx = 1/n</span>,</span> builds a vertical rectangle over each strip using its midpoint height, and adds their areas. That fails when <span class="math" data-tex="f">f</span> jumps wildly from point to point.'
  },
  {
    type: 'p',
    html: '<strong>Lebesgue</strong> cuts the vertical range <span class="math" data-tex="[0, M]">[0, M]</span> into <span class="math" data-tex="n">n</span> equal height bands of thickness <span class="nowrap"><span class="math" data-tex="\\Delta y = M/n">Δy = M/n</span>.</span> For each midpoint level <span class="nowrap"><span class="math" data-tex="y_j">y_j</span>,</span> it gathers every <span class="math" data-tex="x">x</span> where <span class="math" data-tex="f(x) \\ge y_j">f(x) ≥ y_j</span> into a set <span class="math" data-tex="E_j">E_j</span> and measures its total length <span class="nowrap"><span class="math" data-tex="\\mu(E_j)">μ(E_j)</span>.</span>'
  },
  {
    type: 'formula',
    tex: '\\int_0^1 f(x)\\,dx \\approx \\sum_{i=1}^{n} f(m_i)\\,\\Delta x \\leftrightarrow \\sum_{j=1}^{n} \\Delta y\\,\\mu(E_j)',
    fallback: '∫₀¹ f(x) dx ≈ ∑ f(mᵢ) Δx ↔ ∑ Δy · μ(Eⱼ)'
  }
];

export const tryThis =
  'Set the slice count n to 6, choose Two peaks, and tap or hover a horizontal band on the right to see one height gather two separate pieces of the x-axis.';

const VB_W = 360;
const VB_H = 264;
const PAD_L = 34;
const PAD_R = 14;
const PAD_T = 18;
const PAD_B = 34;
const PW = VB_W - PAD_L - PAD_R;
const PH = VB_H - PAD_T - PAD_B;

const mapX = (x) => PAD_L + x * PW;
const mapY = (y) => PAD_T + (1 - y) * PH;

function buildCurvePath(fn) {
  const pts = new Array(161);
  for (let i = 0; i <= 160; i++) {
    const x = i / 160;
    pts[i] = `${i === 0 ? 'M' : 'L'}${mapX(x).toFixed(2)} ${mapY(fn(x)).toFixed(2)}`;
  }
  return pts.join(' ');
}

const CURVES = {
  arch: {
    M: 0.90,
    exact: 0.15 + 1.5 / Math.PI,
    fn: (x) => 0.15 + 0.75 * Math.sin(Math.PI * x),
    preimage(y) {
      if (y <= 0.15) return [[0, 1]];
      if (y >= 0.90) return [];
      const s = Math.asin(Math.min(1, Math.max(-1, (y - 0.15) / 0.75))) / Math.PI;
      return [[s, 1 - s]];
    }
  },
  peaks: {
    M: 0.90,
    exact: 0.50,
    fn: (x) => 0.10 + 0.80 * Math.pow(Math.sin(2 * Math.PI * x), 2),
    preimage(y) {
      if (y <= 0.10) return [[0, 1]];
      if (y >= 0.90) return [];
      const ratio = Math.sqrt(Math.min(1, Math.max(0, (y - 0.10) / 0.80)));
      const a = Math.asin(ratio) / (2 * Math.PI);
      return [
        [a, 0.5 - a],
        [0.5 + a, 1 - a]
      ];
    }
  }
};

/* Cache curve path geometry once at module load */
CURVES.arch.pathD = buildCurvePath(CURVES.arch.fn);
CURVES.peaks.pathD = buildCurvePath(CURVES.peaks.fn);

function makeAxes(xLabel) {
  const g = svgEl('g');
  const vAxis = svgEl('line', {
    x1: PAD_L, y1: PAD_T, x2: PAD_L, y2: PAD_T + PH, 'stroke-width': 1.4
  });
  const hAxis = svgEl('line', {
    x1: PAD_L, y1: PAD_T + PH, x2: PAD_L + PW, y2: PAD_T + PH, 'stroke-width': 1.4
  });
  const t0 = svgEl('text', {
    x: PAD_L, y: PAD_T + PH + 16, 'font-family': 'system-ui, sans-serif', 'font-size': 11, 'text-anchor': 'middle'
  }, '0');
  const t1 = svgEl('text', {
    x: PAD_L + PW, y: PAD_T + PH + 16, 'font-family': 'system-ui, sans-serif', 'font-size': 11, 'text-anchor': 'middle'
  }, '1');
  const tx = svgEl('text', {
    x: PAD_L + PW / 2, y: VB_H - 3, 'font-family': 'system-ui, sans-serif', 'font-size': 11, 'text-anchor': 'middle'
  });
  if (typeof xLabel === 'string') {
    tx.textContent = xLabel;
  } else {
    tx.append(
      xLabel.before,
      svgEl('tspan', { dy: '2', 'font-size': '8.5' }, xLabel.sub),
      svgEl('tspan', { dy: '-2' }, xLabel.after)
    );
  }
  const ty = svgEl('text', {
    x: PAD_L - 8, y: mapY(0.9) + 4, 'font-family': 'system-ui, sans-serif', 'font-size': 11, 'text-anchor': 'end'
  }, '0.9');
  g.append(vAxis, hAxis, t0, t1, tx, ty);

  return {
    g,
    style(tc) {
      vAxis.setAttribute('stroke', tc.olive);
      hAxis.setAttribute('stroke', tc.olive);
      t0.setAttribute('fill', tc.muted);
      t1.setAttribute('fill', tc.muted);
      tx.setAttribute('fill', tc.muted);
      ty.setAttribute('fill', tc.muted);
    }
  };
}

export function mount(stage, controls) {
  let curveKey = 'peaks';
  let n = 8;
  let selectedBand = Math.floor(n / 2);

  const grid = el('div', { className: 'rvl-grid' });
  const leftBox = el('div');
  const rightBox = el('div');

  const leftSumSpan = el('span', { className: 'rvl-panel-sub' });
  const rightSumSpan = el('span', { className: 'rvl-panel-sub' });

  leftBox.appendChild(
    el('div', { className: 'rvl-panel-title' }, [
      el('span', { textContent: 'Riemann (slice domain x)' }),
      leftSumSpan
    ])
  );
  rightBox.appendChild(
    el('div', { className: 'rvl-panel-title' }, [
      el('span', { textContent: 'Lebesgue (slice range y)' }),
      rightSumSpan
    ])
  );

  const leftSvg = svgEl('svg', {
    className: 'rvl-svg',
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    role: 'img',
    'aria-label': 'Riemann vertical rectangles approximation'
  });
  const rightSvg = svgEl('svg', {
    className: 'rvl-svg',
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    role: 'img',
    'aria-label': 'Lebesgue horizontal level slices approximation'
  });

  const leftRectsG = svgEl('g');
  const leftPathEl = svgEl('path', { fill: 'none', 'stroke-width': 2.2 });
  const leftAxes = makeAxes('x ∈ [0, 1]');
  leftSvg.append(leftRectsG, leftPathEl, leftAxes.g);

  const rightBandsG = svgEl('g');
  const axisProjG = svgEl('g');
  const rightPathEl = svgEl('path', { fill: 'none', 'stroke-width': 2.2 });
  const rightAxes = makeAxes({ before: 'preimage E', sub: 'j', after: ' on x-axis' });
  rightSvg.append(rightBandsG, axisProjG, rightPathEl, rightAxes.g);

  leftBox.appendChild(leftSvg);
  rightBox.appendChild(rightSvg);
  grid.append(leftBox, rightBox);
  stage.appendChild(grid);

  const readout = createReadout(stage, [
    { key: 'riemann', label: 'Riemann:' },
    { key: 'lebesgue', label: 'Lebesgue:' },
    { key: 'exact', label: 'Exact:' },
    { key: 'band', label: 'Selected band:' }
  ]);

  let bandMeta = [];

  /**
   * Updates only the highlighted band and projected x-axis preimage in O(1) DOM ops.
   */
  function updateBandSelection(prevIdx, nextIdx) {
    const tc = getThemeColors();
    if (prevIdx !== null && bandMeta[prevIdx]) {
      for (const rect of bandMeta[prevIdx].rects) {
        rect.setAttribute('fill', tc.aqua);
        rect.setAttribute('stroke-width', '1');
      }
    }
    const active = bandMeta[nextIdx];
    if (!active) return;
    for (const rect of active.rects) {
      rect.setAttribute('fill', tc.yellow);
      rect.setAttribute('stroke-width', '1.6');
    }

    axisProjG.replaceChildren();
    const yAxis = (PAD_T + PH).toFixed(2);
    const yBand = mapY(active.midY).toFixed(2);
    for (const [a, b] of active.intervals) {
      const xA = mapX(a).toFixed(2);
      const xB = mapX(b).toFixed(2);
      axisProjG.append(
        svgEl('line', { x1: xA, y1: yBand, x2: xA, y2: yAxis, stroke: tc.olive, 'stroke-width': 1, 'stroke-dasharray': '2,2' }),
        svgEl('line', { x1: xB, y1: yBand, x2: xB, y2: yAxis, stroke: tc.olive, 'stroke-width': 1, 'stroke-dasharray': '2,2' }),
        svgEl('line', { x1: xA, y1: yAxis, x2: xB, y2: yAxis, stroke: tc.olive, 'stroke-width': 4 })
      );
    }
    readout.set({
      band: `y=${active.midY.toFixed(2)}, μ(E)=${active.mu.toFixed(3)}`
    });
  }

  function rebuildPlot() {
    const tc = getThemeColors();
    const curve = CURVES[curveKey];
    selectedBand = Math.max(0, Math.min(n - 1, selectedBand));

    leftPathEl.setAttribute('d', curve.pathD);
    leftPathEl.setAttribute('stroke', tc.olive);
    rightPathEl.setAttribute('d', curve.pathD);
    rightPathEl.setAttribute('stroke', tc.olive);
    leftAxes.style(tc);
    rightAxes.style(tc);

    /* Riemann rectangles */
    const dx = 1 / n;
    let riemannSum = 0;
    const rNodes = new Array(n);
    for (let i = 0; i < n; i++) {
      const x0 = i * dx;
      const h = curve.fn(x0 + dx * 0.5);
      riemannSum += h * dx;
      const py = mapY(h);
      rNodes[i] = svgEl('rect', {
        x: mapX(x0).toFixed(2),
        y: py.toFixed(2),
        width: Math.max(0.5, dx * PW).toFixed(2),
        height: Math.max(0, mapY(0) - py).toFixed(2),
        fill: tc.sage,
        stroke: tc.oliveStroke,
        'stroke-width': 1
      });
    }
    leftRectsG.replaceChildren(...rNodes);

    /* Lebesgue bands */
    const dy = curve.M / n;
    let lebesgueSum = 0;
    bandMeta = new Array(n);
    const bNodes = new Array(n);

    for (let j = 0; j < n; j++) {
      const y0 = j * dy;
      const y1 = (j + 1) * dy;
      const midY = (y0 + y1) * 0.5;
      const intervals = curve.preimage(midY);
      let mu = 0;
      for (const [a, b] of intervals) mu += b - a;
      lebesgueSum += dy * mu;

      const pyTop = mapY(y1);
      const bandH = mapY(y0) - pyTop;
      const bandG = svgEl('g', {
        class: 'rvl-slice',
        tabindex: '0',
        role: 'button',
        'aria-label': `Level ${j + 1} at y = ${midY.toFixed(2)}, measure ${mu.toFixed(3)}`
      });

      const selectThis = () => {
        if (selectedBand !== j) {
          const prev = selectedBand;
          selectedBand = j;
          updateBandSelection(prev, j);
        }
      };
      bandG.addEventListener('pointerenter', selectThis);
      bandG.addEventListener('click', selectThis);
      bandG.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectThis();
        }
      });

      bandG.appendChild(
        svgEl('line', {
          x1: PAD_L,
          y1: pyTop.toFixed(2),
          x2: PAD_L + PW,
          y2: pyTop.toFixed(2),
          stroke: tc.hairline,
          'stroke-width': 0.8,
          'stroke-dasharray': '3,3'
        })
      );

      const rects = [];
      for (const [a, b] of intervals) {
        const rect = svgEl('rect', {
          x: mapX(a).toFixed(2),
          y: pyTop.toFixed(2),
          width: Math.max(0.8, (b - a) * PW).toFixed(2),
          height: Math.max(0.8, bandH).toFixed(2),
          fill: tc.aqua,
          stroke: tc.oliveStroke,
          'stroke-width': 1
        });
        rects.push(rect);
        bandG.appendChild(rect);
      }

      bandMeta[j] = { midY, mu, intervals, rects };
      bNodes[j] = bandG;
    }
    rightBandsG.replaceChildren(...bNodes);

    leftSumSpan.textContent = `≈ ${riemannSum.toFixed(4)}`;
    rightSumSpan.textContent = `≈ ${lebesgueSum.toFixed(4)}`;
    readout.set({
      riemann: riemannSum.toFixed(4),
      lebesgue: lebesgueSum.toFixed(4),
      exact: curve.exact.toFixed(4)
    });
    updateBandSelection(null, selectedBand);
  }

  createRangeControl(controls, {
    id: 'rvl-n',
    label: 'Slices n',
    min: 4,
    max: 36,
    step: 1,
    value: n,
    onChange(val) {
      n = val;
      selectedBand = Math.min(selectedBand, n - 1);
      rebuildPlot();
    }
  });

  createButtonGroup(
    controls,
    [
      {
        label: 'Single arch',
        pressed: false,
        onClick() {
          curveKey = 'arch';
          rebuildPlot();
        }
      },
      {
        label: 'Two peaks',
        pressed: true,
        onClick() {
          curveKey = 'peaks';
          rebuildPlot();
        }
      }
    ],
    { exclusive: true }
  );

  document.addEventListener('mathosphere-theme', rebuildPlot);
  rebuildPlot();

  return function cleanup() {
    document.removeEventListener('mathosphere-theme', rebuildPlot);
  };
}
