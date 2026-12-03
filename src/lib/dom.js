export const PALETTE = {
  paleGreen: '#EAFDCF',
  aqua: '#B1F8F2',
  sage: '#BCD39C',
  yellow: '#FFFC99',
  olive: '#8E8358',
  deepOlive: '#2E2B1A',
  mutedOlive: '#5E5638',
  surfaceTint: '#F5FEE8',
  darkBg: '#1C1A10'
};

export const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion() {
  return reducedMotionMQ.matches;
}

export function getTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function getThemeColors() {
  const dark = getTheme() === 'dark';
  return {
    dark,
    text: dark ? PALETTE.paleGreen : PALETTE.deepOlive,
    muted: dark ? '#C2D4AA' : PALETTE.mutedOlive,
    olive: dark ? '#B5A978' : PALETTE.olive,
    oliveStroke: PALETTE.olive,
    stageBg: dark ? '#242114' : PALETTE.surfaceTint,
    aqua: PALETTE.aqua,
    sage: PALETTE.sage,
    yellow: PALETTE.yellow,
    hairline: dark ? 'rgba(181, 169, 120, 0.35)' : 'rgba(142, 131, 88, 0.35)'
  };
}

export function el(tag, attrs, children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') node.className = v;
      else if (k === 'textContent') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v !== null && v !== undefined && v !== false) {
        node.setAttribute(k, v === true ? '' : String(v));
      }
    }
  }
  if (children) {
    const list = Array.isArray(children) ? children : [children];
    for (const c of list) {
      if (c == null) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
  }
  return node;
}

export function svgEl(tag, attrs, children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
  }
  if (children) {
    const list = Array.isArray(children) ? children : [children];
    for (const c of list) {
      if (c == null) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
  }
  return node;
}

/**
 * Builds the live stage readout bar and returns a keyed updater.
 */
export function createReadout(stage, items) {
  const values = {};
  const row = el('div', { className: 'stage-readout', 'aria-live': 'polite' });
  for (const { key, label } of items) {
    const valEl = el('span', { className: 'readout-val' });
    values[key] = valEl;
    row.appendChild(
      el('span', { className: 'readout-item' }, [
        el('span', { className: 'readout-label', textContent: label }),
        valEl
      ])
    );
  }
  stage.appendChild(row);
  return {
    set(next) {
      for (const [key, val] of Object.entries(next)) {
        if (values[key]) values[key].textContent = val;
      }
    }
  };
}

/**
 * Builds an accessible slider + output control group directly beneath the stage.
 */
export function createRangeControl(controls, { id, label, min, max, step, value, format, onChange }) {
  const fmt = format || String;
  const input = el('input', {
    id,
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value)
  });
  const output = el('output', {
    className: 'control-output',
    for: id,
    textContent: fmt(value)
  });
  input.addEventListener('input', () => {
    const num = Number(input.value);
    output.textContent = fmt(num);
    onChange(num);
  });
  controls.appendChild(
    el('div', { className: 'control-group' }, [
      el('label', { for: id, textContent: label }),
      input,
      output
    ])
  );
  return { input, output };
}

/**
 * Builds a single toggle button or exclusive segmented button group.
 */
export function createButtonGroup(controls, specs, { exclusive = false } = {}) {
  const wrap = el('div', { className: 'control-buttons' });
  const btns = specs.map((spec) => {
    const btn = el('button', {
      type: 'button',
      className: 'btn',
      'aria-pressed': spec.pressed ? 'true' : 'false',
      textContent: spec.label
    });
    btn.addEventListener('click', () => {
      if (exclusive) {
        for (const other of btns) other.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-pressed', 'true');
      }
      spec.onClick(btn);
    });
    wrap.appendChild(btn);
    return btn;
  });
  controls.appendChild(wrap);
  return btns;
}

/**
 * Mounts a crisp DPR-capped (<=2) 2D canvas with ResizeObserver and theme sync.
 */
export function mountCanvas(stage, { height, ariaLabel, interactive = false, draw }) {
  const canvas = el('canvas', {
    className: interactive ? 'canvas-host canvas-interactive' : 'canvas-host',
    role: 'img',
    'aria-label': ariaLabel
  });
  stage.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let lastW = 0;
  let lastDpr = 0;

  function redraw() {
    const width = canvas.clientWidth;
    if (!width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width !== lastW || dpr !== lastDpr) {
      lastW = width;
      lastDpr = dpr;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    draw(ctx, width, height, getThemeColors());
  }

  const ro = new ResizeObserver(redraw);
  ro.observe(canvas);
  document.addEventListener('mathosphere-theme', redraw);

  return {
    canvas,
    redraw,
    cleanup() {
      ro.disconnect();
      document.removeEventListener('mathosphere-theme', redraw);
    }
  };
}
