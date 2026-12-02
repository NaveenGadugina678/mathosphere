# Mathosphere

A personal visual mathematics notebook made public — one interactive picture and a short explanation per topic.

**Live site:** https://naveengadugina678.github.io/mathosphere/

## Design principles
- **One idea per topic.** One visual and a short explanation per page.
- **Quiet reading room.** Pale green / deep olive / aqua / sage / pale yellow palette, system fonts only, no accounts, no ads, no tracking.
- **Fast by default.** Single-file Stage A static site (`index.html`), lazy-loading `three.js` only for 3D topics and `KaTeX` only for pages with formulas.
- **Accessible & responsive.** Works with touch, mouse, and keyboard down to 360px wide, respecting light/dark preferences and `prefers-reduced-motion`.

## Topics included
- **Riemann versus Lebesgue integration** (`#riemann-vs-lebesgue`)
- **The Cantor set and Lebesgue measure** (`#cantor-set`)
- **Why the rationals have measure zero** (`#rationals-measure-zero`)
- **The torus** (`#torus`)
- Plus planned backlog topics across Analysis, Geometry, Fractals, Linear algebra, Complex analysis, and Dynamics.

## Local preview
Open `index.html` directly or serve the directory locally:

```bash
python3 -m http.server 8123
```
