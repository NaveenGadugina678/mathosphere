let threePromise = null;
let katexPromise = null;

/**
 * Lazily loads Three.js only for 3D topics and caches the module promise.
 */
export function loadThree() {
  if (!threePromise) {
    threePromise = import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js')
      .catch((err) => {
        threePromise = null;
        throw err;
      });
  }
  return threePromise;
}

/**
 * Lazily loads KaTeX CSS and JS only on topic pages that contain formulas.
 */
export function loadKatex() {
  if (!katexPromise) {
    katexPromise = (async () => {
      if (!document.getElementById('katex-stylesheet')) {
        const link = document.createElement('link');
        link.id = 'katex-stylesheet';
        link.rel = 'stylesheet';
        link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
        document.head.appendChild(link);
      }
      const mod = await import('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.mjs');
      return mod.default || mod;
    })().catch((err) => {
      katexPromise = null;
      throw err;
    });
  }
  return katexPromise;
}

/**
 * Upgrades [data-tex] spans inside root via KaTeX while preserving fallback text offline.
 */
export function renderMathElements(root) {
  const nodes = root.querySelectorAll('[data-tex]');
  if (!nodes.length) return;
  loadKatex()
    .then((katex) => {
      if (!root.isConnected) return;
      for (const node of nodes) {
        const tex = node.getAttribute('data-tex');
        const displayMode = node.getAttribute('data-display') === 'true';
        try {
          katex.render(tex, node, { displayMode, throwOnError: false });
        } catch (_) {
          /* Keep readable fallback text already inside node */
        }
      }
    })
    .catch(() => {
      /* Offline fallback text stays readable */
    });
}
