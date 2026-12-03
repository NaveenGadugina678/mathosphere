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
index.html        Shell & theme bootstrap
src/
  main.js         Hash router, randomized home list, topic preloading
  style.css       Palette tokens & layout
  registry.js     Lightweight topic metadata catalog
  lib/            Shared canvas, 3D stage, control, readout, and lazy loaders
  topics/         Standalone module per topic
```
