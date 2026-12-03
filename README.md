# Mathosphere

A personal visual mathematics notebook made public — one interactive picture and a short explanation per topic.

**Live site:** https://naveengadugina678.github.io/mathosphere/

## Design principles
- **One idea per topic.** One visual and a short explanation per page.
- **Quiet reading room.** Pale green / deep olive / aqua / sage / pale yellow palette, system fonts only, no accounts, no ads, no tracking.
- **Fast by default.** Native ES modules split per topic via dynamic `import()` with `modulepreload` and hover prefetch — zero build step, `three.js` loaded only for 3D topics, and `KaTeX` loaded only for formula pages.
- **Accessible & responsive.** Works with touch, mouse, and keyboard down to 360px wide, respecting light/dark preferences and `prefers-reduced-motion`.

## Structure
```
index.html                  Shell & theme bootstrap
src/
  main.js                   Hash router, cached home list, topic preloading
  style.css                 Palette tokens & layout
  registry.js               Lightweight topic metadata catalog
  lib/
    dom.js                    Shared canvas, control, readout, and theme helpers
    loaders.js                Lazy cached loaders for Three.js & KaTeX
    stage3d.js                Shared WebGL stage, pointer-drag, and cleanup helper
  topics/
    lebesgue-measure.js       Lebesgue measure (outer measure by strip covers)
    riemann-vs-lebesgue.js    Riemann versus Lebesgue integration
    cantor-set.js             The Cantor set and Lebesgue measure
    rationals-measure-zero.js Why the rationals have measure zero
    torus.js                  The torus (3D surface)
    mobius-and-klein-bottle.js Möbius strip and Klein bottle (3D one-sided surfaces)
```

## Local preview
Serve the repository directory over HTTP (required for ES module imports):

```bash
python3 -m http.server 8123
```
