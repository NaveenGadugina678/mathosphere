import {
  PALETTE,
  createReadout,
  createRangeControl
} from '../lib/dom.js';
import { mountStage3D } from '../lib/stage3d.js';

export const notes = [
  {
    type: 'p',
    html: 'Start with a small circle of <strong>tube radius</strong> <span class="math" data-tex="r">r</span> sitting in a vertical plane, its centre at distance <span class="math" data-tex="R">R</span> (the <strong>major radius</strong>) from a central vertical axis. Sweeping that circle all the way around the axis traces a doughnut-shaped surface called a torus.'
  },
  {
    type: 'p',
    html: 'Because a point on the surface is fixed by two angles — one angle <span class="math" data-tex="u">u</span> around the central hole and one angle <span class="math" data-tex="v">v</span> around the tube — a torus is the product of two circles, <span class="nowrap"><span class="math" data-tex="S^1 \\times S^1">S¹ × S¹</span>.</span>'
  },
  {
    type: 'formula',
    tex: 'A = 4\\pi^2 R r, \\quad V = 2\\pi^2 R r^2',
    fallback: 'A = 4π²Rr,   V = 2π²Rr²'
  },
  {
    type: 'p',
    html: 'By Pappus’s centroid theorem, surface area is the tube’s circumference <span class="math" data-tex="2\\pi r">2πr</span> times the distance <span class="math" data-tex="2\\pi R">2πR</span> travelled by its centre, and volume is the disc area <span class="math" data-tex="\\pi r^2">πr²</span> times the same path <span class="math" data-tex="2\\pi R">2πR</span> (for <span class="nowrap"><span class="math" data-tex="R \\ge r">R ≥ r</span>).</span>'
  }
];

export const tryThis =
  'Drag the surface to inspect the yellow cross-section circle, then slide r up toward R to watch the central hole shrink until the torus pinches shut.';

export function mount(stage, controls) {
  let R = 1.35;
  let r = 0.45;
  let updateTorusBuffers = () => {};
  let requestStageRender = () => {};

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D torus. Drag with mouse or touch, or use arrow keys to rotate.',
    getBoundRadius: () => R + r,
    initScene({ THREE, group, requestRender }) {
      requestStageRender = requestRender;

      const RADIAL = 32;
      const TUBULAR = 64;
      const cosU = new Float32Array(TUBULAR + 1);
      const sinU = new Float32Array(TUBULAR + 1);
      const cosV = new Float32Array(RADIAL + 1);
      const sinV = new Float32Array(RADIAL + 1);
      for (let i = 0; i <= TUBULAR; i++) {
        const u = (i / TUBULAR) * Math.PI * 2;
        cosU[i] = Math.cos(u);
        sinU[i] = Math.sin(u);
      }
      for (let j = 0; j <= RADIAL; j++) {
        const v = (j / RADIAL) * Math.PI * 2;
        cosV[j] = Math.cos(v);
        sinV[j] = Math.sin(v);
      }

      const vertCount = (RADIAL + 1) * (TUBULAR + 1);
      const surfPos = new Float32Array(vertCount * 3);
      const surfNorm = new Float32Array(vertCount * 3);
      const surfIdx = new Uint16Array(RADIAL * TUBULAR * 6);
      let idxPtr = 0;
      for (let j = 0; j < RADIAL; j++) {
        for (let i = 0; i < TUBULAR; i++) {
          const a = (TUBULAR + 1) * j + i;
          const b = (TUBULAR + 1) * (j + 1) + i;
          const c = (TUBULAR + 1) * (j + 1) + (i + 1);
          const d = (TUBULAR + 1) * j + (i + 1);
          surfIdx[idxPtr++] = a; surfIdx[idxPtr++] = b; surfIdx[idxPtr++] = d;
          surfIdx[idxPtr++] = b; surfIdx[idxPtr++] = c; surfIdx[idxPtr++] = d;
        }
      }
      const surfGeo = new THREE.BufferGeometry();
      const surfPosAttr = new THREE.BufferAttribute(surfPos, 3);
      const surfNormAttr = new THREE.BufferAttribute(surfNorm, 3);
      surfGeo.setIndex(new THREE.BufferAttribute(surfIdx, 1));
      surfGeo.setAttribute('position', surfPosAttr);
      surfGeo.setAttribute('normal', surfNormAttr);

      const surfaceMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.aqua),
        roughness: 0.72,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
      const surfaceMesh = new THREE.Mesh(surfGeo, surfaceMat);

      const U_LINES = 24;
      const V_LINES = 16;
      const GRID_SEGS = 48;
      const gCos = new Float32Array(GRID_SEGS + 1);
      const gSin = new Float32Array(GRID_SEGS + 1);
      for (let s = 0; s <= GRID_SEGS; s++) {
        const ang = (s / GRID_SEGS) * Math.PI * 2;
        gCos[s] = Math.cos(ang);
        gSin[s] = Math.sin(ang);
      }
      const uLineCos = new Float32Array(U_LINES);
      const uLineSin = new Float32Array(U_LINES);
      for (let i = 0; i < U_LINES; i++) {
        const u = (i / U_LINES) * Math.PI * 2;
        uLineCos[i] = Math.cos(u);
        uLineSin[i] = Math.sin(u);
      }
      const vLineCos = new Float32Array(V_LINES);
      const vLineSin = new Float32Array(V_LINES);
      for (let j = 0; j < V_LINES; j++) {
        const v = (j / V_LINES) * Math.PI * 2;
        vLineCos[j] = Math.cos(v);
        vLineSin[j] = Math.sin(v);
      }

      const wirePos = new Float32Array((U_LINES + V_LINES) * GRID_SEGS * 6);
      const wireGeo = new THREE.BufferGeometry();
      const wirePosAttr = new THREE.BufferAttribute(wirePos, 3);
      wireGeo.setAttribute('position', wirePosAttr);
      const wireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(PALETTE.olive),
        transparent: true,
        opacity: 0.62
      });
      const wireLines = new THREE.LineSegments(wireGeo, wireMat);

      const RING_RAD = 12;
      const RING_TUB = 48;
      const ringPos = new Float32Array((RING_RAD + 1) * (RING_TUB + 1) * 3);
      const ringIdx = new Uint16Array(RING_RAD * RING_TUB * 6);
      let rIdx = 0;
      for (let j = 0; j < RING_RAD; j++) {
        for (let i = 0; i < RING_TUB; i++) {
          const a = (RING_TUB + 1) * j + i;
          const b = (RING_TUB + 1) * (j + 1) + i;
          const c = (RING_TUB + 1) * (j + 1) + (i + 1);
          const d = (RING_TUB + 1) * j + (i + 1);
          ringIdx[rIdx++] = a; ringIdx[rIdx++] = b; ringIdx[rIdx++] = d;
          ringIdx[rIdx++] = b; ringIdx[rIdx++] = c; ringIdx[rIdx++] = d;
        }
      }
      const ringCosA = new Float32Array(RING_TUB + 1);
      const ringSinA = new Float32Array(RING_TUB + 1);
      for (let i = 0; i <= RING_TUB; i++) {
        const a = (i / RING_TUB) * Math.PI * 2;
        ringCosA[i] = Math.cos(a);
        ringSinA[i] = Math.sin(a);
      }
      const ringCosB = new Float32Array(RING_RAD + 1);
      const ringSinB = new Float32Array(RING_RAD + 1);
      for (let j = 0; j <= RING_RAD; j++) {
        const b = (j / RING_RAD) * Math.PI * 2;
        ringCosB[j] = Math.cos(b);
        ringSinB[j] = Math.sin(b);
      }

      const ringGeo = new THREE.BufferGeometry();
      const ringPosAttr = new THREE.BufferAttribute(ringPos, 3);
      ringGeo.setIndex(new THREE.BufferAttribute(ringIdx, 1));
      ringGeo.setAttribute('position', ringPosAttr);
      const ringFillMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.yellow) });
      const crossRing = new THREE.Mesh(ringGeo, ringFillMat);

      const outlinePos = new Float32Array((RING_TUB + 1) * 3);
      const outlineGeo = new THREE.BufferGeometry();
      const outlinePosAttr = new THREE.BufferAttribute(outlinePos, 3);
      outlineGeo.setAttribute('position', outlinePosAttr);
      const ringOutlineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.olive) });
      const crossOutline = new THREE.Line(outlineGeo, ringOutlineMat);

      group.add(surfaceMesh, wireLines, crossRing, crossOutline);

      updateTorusBuffers = () => {
        let sp = 0;
        for (let j = 0; j <= RADIAL; j++) {
          const cv = cosV[j];
          const sv = sinV[j];
          const ringR = R + r * cv;
          for (let i = 0; i <= TUBULAR; i++) {
            const cu = cosU[i];
            const su = sinU[i];
            surfPos[sp] = ringR * cu;
            surfPos[sp + 1] = ringR * su;
            surfPos[sp + 2] = r * sv;
            surfNorm[sp] = cv * cu;
            surfNorm[sp + 1] = cv * su;
            surfNorm[sp + 2] = sv;
            sp += 3;
          }
        }
        surfPosAttr.needsUpdate = true;
        surfNormAttr.needsUpdate = true;
        surfGeo.computeBoundingSphere();

        let wp = 0;
        for (let i = 0; i < U_LINES; i++) {
          const cu = uLineCos[i];
          const su = uLineSin[i];
          for (let s = 0; s < GRID_SEGS; s++) {
            const r0 = R + r * gCos[s];
            const r1 = R + r * gCos[s + 1];
            wirePos[wp++] = r0 * cu; wirePos[wp++] = r0 * su; wirePos[wp++] = r * gSin[s];
            wirePos[wp++] = r1 * cu; wirePos[wp++] = r1 * su; wirePos[wp++] = r * gSin[s + 1];
          }
        }
        for (let j = 0; j < V_LINES; j++) {
          const ringR = R + r * vLineCos[j];
          const z = r * vLineSin[j];
          for (let s = 0; s < GRID_SEGS; s++) {
            wirePos[wp++] = ringR * gCos[s]; wirePos[wp++] = ringR * gSin[s]; wirePos[wp++] = z;
            wirePos[wp++] = ringR * gCos[s + 1]; wirePos[wp++] = ringR * gSin[s + 1]; wirePos[wp++] = z;
          }
        }
        wirePosAttr.needsUpdate = true;
        wireGeo.computeBoundingSphere();

        const ringMajor = r + 0.012;
        const ringTube = 0.026;
        let rp = 0;
        for (let j = 0; j <= RING_RAD; j++) {
          const cb = ringCosB[j];
          const sb = ringSinB[j];
          const localR = ringMajor + ringTube * cb;
          for (let i = 0; i <= RING_TUB; i++) {
            ringPos[rp++] = R + localR * ringCosA[i];
            ringPos[rp++] = ringTube * sb;
            ringPos[rp++] = localR * ringSinA[i];
          }
        }
        ringPosAttr.needsUpdate = true;
        ringGeo.computeBoundingSphere();

        const outR = r + 0.04;
        let op = 0;
        for (let i = 0; i <= RING_TUB; i++) {
          outlinePos[op++] = R + outR * ringCosA[i];
          outlinePos[op++] = 0;
          outlinePos[op++] = outR * ringSinA[i];
        }
        outlinePosAttr.needsUpdate = true;
        outlineGeo.computeBoundingSphere();

        requestStageRender();
      };

      updateTorusBuffers();

      return {
        dispose() {
          surfGeo.dispose();
          wireGeo.dispose();
          ringGeo.dispose();
          outlineGeo.dispose();
          surfaceMat.dispose();
          wireMat.dispose();
          ringFillMat.dispose();
          ringOutlineMat.dispose();
        }
      };
    }
  });

  const readout = createReadout(stage, [
    { key: 'area', label: 'Area:' },
    { key: 'vol', label: 'Volume:' },
    { key: 'type', label: 'Type:' }
  ]);

  function refreshMetrics() {
    readout.set({
      area: (4 * Math.PI * Math.PI * R * r).toFixed(2),
      vol: (2 * Math.PI * Math.PI * R * r * r).toFixed(2),
      type:
        R > r + 0.02
          ? 'Ring torus (R > r)'
          : Math.abs(R - r) <= 0.02
            ? 'Horn torus (R = r)'
            : 'Spindle torus (R < r)'
    });
  }
  refreshMetrics();

  createRangeControl(controls, {
    id: 'torus-R',
    label: 'Major radius R',
    min: 0.6,
    max: 1.85,
    step: 0.05,
    value: R,
    format: (v) => v.toFixed(2),
    onChange(val) {
      R = val;
      refreshMetrics();
      updateTorusBuffers();
    }
  });

  createRangeControl(controls, {
    id: 'torus-r',
    label: 'Tube radius r',
    min: 0.2,
    max: 0.9,
    step: 0.05,
    value: r,
    format: (v) => v.toFixed(2),
    onChange(val) {
      r = val;
      refreshMetrics();
      updateTorusBuffers();
    }
  });

  return stagePromise;
}
