import {
  PALETTE,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';
import { mountStage3D } from '../lib/stage3d.js';
import { mulMat3, rotAxisAngle, computeNormalMat3, createVectorArrow, createHighlightDot } from '../lib/linalg3d.js';

export const notes = [
  {
    type: 'p',
    html: 'Even a complicated matrix hides a remarkably simple recipe. Drop a round unit sphere into space and watch it stretch into an egg-shaped <strong>ellipsoid</strong>. No matter how twisted the matrix <span class="math" data-tex="A">A</span> looks, it always acts in three plain steps: <strong>rotate</strong>, <strong>stretch</strong>, and <strong>rotate</strong>.'
  },
  {
    type: 'formula',
    tex: 'A = U\\,\\Sigma\\,V^T',
    fallback: 'A = U Σ Vᵀ'
  },
  {
    type: 'p',
    html: 'First, <span class="math" data-tex="V^T">Vᵀ</span> spins the sphere so three special perpendicular axes line up. Next, <span class="math" data-tex="\\Sigma">Σ</span> stretches or squeezes along those three straight directions by positive lengths <span class="nowrap"><span class="math" data-tex="\\sigma_1, \\sigma_2, \\sigma_3">σ₁, σ₂, σ₃</span> —</span> the <strong>singular values</strong> (longest, middle, and shortest half-axes of the ellipsoid).'
  },
  {
    type: 'p',
    html: 'Finally, <span class="math" data-tex="U">U</span> turns the finished ellipsoid into its resting angle. Unlike eigenvectors, which only exist for some square matrices, <em>every</em> matrix works this clean way.'
  }
];

export const tryThis =
  'Drag Step slowly from 0 to 3: watch the sphere rotate cleanly first (0 → 1), stretch along the yellow longest axis and two perpendicular axes into an ellipsoid (1 → 2), then tilt into its final pose (2 → 3).';

const PRESETS = {
  balanced: {
    label: 'Tilt & stretch',
    sigma: [1.75, 1.05, 0.55],
    vAxis: [0.35, 1.0, 0.4],
    vAngle: 0.72,
    uAxis: [-0.4, 0.6, 1.0],
    uAngle: 0.68
  },
  pancake: {
    label: 'Pancake',
    sigma: [1.65, 1.35, 0.25],
    vAxis: [0.8, 0.5, -0.3],
    vAngle: 0.65,
    uAxis: [0.6, -0.4, 0.7],
    uAngle: 0.75
  },
  cigar: {
    label: 'Cigar',
    sigma: [1.90, 0.52, 0.48],
    vAxis: [-0.2, 0.9, 0.5],
    vAngle: 0.80,
    uAxis: [0.5, 0.3, -0.8],
    uAngle: 0.62
  }
};

export function mount(stage, controls) {
  let presetKey = 'balanced';
  let step = 3.0;
  let syncScene = () => {};

  function getStageMatrices() {
    const p = PRESETS[presetKey];
    const alpha = Math.min(1, step);
    const beta = Math.max(0, Math.min(1, step - 1));
    const gamma = Math.max(0, step - 2);

    const rvFull = rotAxisAngle(p.vAxis[0], p.vAxis[1], p.vAxis[2], p.vAngle);
    const rvInv = rotAxisAngle(p.vAxis[0], p.vAxis[1], p.vAxis[2], -p.vAngle);
    const rvCur = rotAxisAngle(p.vAxis[0], p.vAxis[1], p.vAxis[2], p.vAngle * alpha);
    const ruCur = rotAxisAngle(p.uAxis[0], p.uAxis[1], p.uAxis[2], p.uAngle * gamma);

    const sx = 1 + (p.sigma[0] - 1) * beta;
    const sy = 1 + (p.sigma[1] - 1) * beta;
    const sz = 1 + (p.sigma[2] - 1) * beta;
    const sigCur = [sx, 0, 0, 0, sy, 0, 0, 0, sz];

    const m = mulMat3(ruCur, mulMat3(sigCur, rvCur));
    /* Starter input axes v1, v2, v3 are columns of V = (V^T)^{-1}, so after R_V(1) they land cleanly on X, Y, Z */
    return { m, rvInv };
  }

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D sphere transforming into an ellipsoid via SVD steps rotate, stretch, rotate. Drag or use arrow keys to rotate.',
    getBoundRadius: () => Math.max(1.2, PRESETS[presetKey].sigma[0]) * 1.08,
    initialRotX: 0.42,
    initialRotY: -0.45,
    initScene({ THREE, group, requestRender }) {
      const LAT = 20;
      const LON = 32;
      const cols = LON + 1;
      const rows = LAT + 1;
      const vertCount = rows * cols;

      /* Precompute unit sphere coordinates once */
      const unitPos = new Float32Array(vertCount * 3);
      let up = 0;
      for (let i = 0; i <= LAT; i++) {
        const phi = (i / LAT) * Math.PI;
        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        for (let j = 0; j <= LON; j++) {
          const theta = (j / LON) * Math.PI * 2;
          unitPos[up++] = sp * Math.cos(theta);
          unitPos[up++] = cp;
          unitPos[up++] = sp * Math.sin(theta);
        }
      }

      const surfPos = new Float32Array(vertCount * 3);
      const surfNorm = new Float32Array(vertCount * 3);
      const indices = new Uint16Array(LAT * LON * 6);
      let ip = 0;
      for (let i = 0; i < LAT; i++) {
        for (let j = 0; j < LON; j++) {
          const a = cols * i + j;
          const b = cols * (i + 1) + j;
          const c = cols * (i + 1) + (j + 1);
          const d = cols * i + (j + 1);
          indices[ip++] = a; indices[ip++] = b; indices[ip++] = d;
          indices[ip++] = b; indices[ip++] = c; indices[ip++] = d;
        }
      }

      const surfGeo = new THREE.BufferGeometry();
      const surfPosAttr = new THREE.BufferAttribute(surfPos, 3);
      const surfNormAttr = new THREE.BufferAttribute(surfNorm, 3);
      surfGeo.setIndex(new THREE.BufferAttribute(indices, 1));
      surfGeo.setAttribute('position', surfPosAttr);
      surfGeo.setAttribute('normal', surfNormAttr);

      const surfMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.aqua),
        roughness: 0.70,
        metalness: 0.04,
        transparent: true,
        opacity: 0.80,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
      const surfMesh = new THREE.Mesh(surfGeo, surfMat);

      /* Olive latitude & longitude grid lines */
      const LAT_RINGS = 8;
      const LON_RINGS = 12;
      const RING_SEGS = 48;
      const unitWire = new Float32Array((LAT_RINGS + LON_RINGS) * RING_SEGS * 6);
      let wp = 0;
      for (let k = 1; k <= LAT_RINGS; k++) {
        const phi = (k / (LAT_RINGS + 1)) * Math.PI;
        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        for (let s = 0; s < RING_SEGS; s++) {
          const t0 = (s / RING_SEGS) * Math.PI * 2;
          const t1 = ((s + 1) / RING_SEGS) * Math.PI * 2;
          unitWire[wp++] = sp * Math.cos(t0); unitWire[wp++] = cp; unitWire[wp++] = sp * Math.sin(t0);
          unitWire[wp++] = sp * Math.cos(t1); unitWire[wp++] = cp; unitWire[wp++] = sp * Math.sin(t1);
        }
      }
      for (let k = 0; k < LON_RINGS; k++) {
        const theta = (k / LON_RINGS) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        for (let s = 0; s < RING_SEGS; s++) {
          const p0 = (s / RING_SEGS) * Math.PI * 2;
          const p1 = ((s + 1) / RING_SEGS) * Math.PI * 2;
          unitWire[wp++] = Math.sin(p0) * ct; unitWire[wp++] = Math.cos(p0); unitWire[wp++] = Math.sin(p0) * st;
          unitWire[wp++] = Math.sin(p1) * ct; unitWire[wp++] = Math.cos(p1); unitWire[wp++] = Math.sin(p1) * st;
        }
      }

      const wirePos = new Float32Array(unitWire.length);
      const wireGeo = new THREE.BufferGeometry();
      const wirePosAttr = new THREE.BufferAttribute(wirePos, 3);
      wireGeo.setAttribute('position', wirePosAttr);
      const wireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(PALETTE.olive),
        transparent: true,
        opacity: 0.65
      });
      const wireLines = new THREE.LineSegments(wireGeo, wireMat);

      /* Three orthogonal semi-axes: longest axis (sigma_1) highlighted with Pale Yellow tip, others Olive */
      const axis1 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.025, headR: 0.068, headLen: 0.16 });
      const axis2 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.020, headR: 0.056, headLen: 0.14 });
      const axis3 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.020, headR: 0.056, headLen: 0.14 });

      const tipDot = createHighlightDot(THREE, 0.088);

      group.add(surfMesh, wireLines, axis1.group, axis2.group, axis3.group, tipDot.group);

      const nMat = new Float32Array(9);

      syncScene = () => {
        const { m, rvInv } = getStageMatrices();
        const hasN = computeNormalMat3(m, nMat);

        for (let i = 0; i < unitPos.length; i += 3) {
          const x = unitPos[i];
          const y = unitPos[i + 1];
          const z = unitPos[i + 2];
          surfPos[i] = m[0] * x + m[1] * y + m[2] * z;
          surfPos[i + 1] = m[3] * x + m[4] * y + m[5] * z;
          surfPos[i + 2] = m[6] * x + m[7] * y + m[8] * z;

          if (hasN) {
            const nx = nMat[0] * x + nMat[1] * y + nMat[2] * z;
            const ny = nMat[3] * x + nMat[4] * y + nMat[5] * z;
            const nz = nMat[6] * x + nMat[7] * y + nMat[8] * z;
            const nl = Math.hypot(nx, ny, nz) || 1;
            surfNorm[i] = nx / nl;
            surfNorm[i + 1] = ny / nl;
            surfNorm[i + 2] = nz / nl;
          }
        }
        surfPosAttr.needsUpdate = true;
        surfNormAttr.needsUpdate = true;
        surfGeo.computeBoundingSphere();

        for (let i = 0; i < unitWire.length; i += 3) {
          const x = unitWire[i];
          const y = unitWire[i + 1];
          const z = unitWire[i + 2];
          wirePos[i] = m[0] * x + m[1] * y + m[2] * z;
          wirePos[i + 1] = m[3] * x + m[4] * y + m[5] * z;
          wirePos[i + 2] = m[6] * x + m[7] * y + m[8] * z;
        }
        wirePosAttr.needsUpdate = true;
        wireGeo.computeBoundingSphere();

        /* Transform starter orthogonal input axes V = [v1, v2, v3] by current M(s) */
        const combined = mulMat3(m, rvInv);
        const ax1x = combined[0]; const ax1y = combined[3]; const ax1z = combined[6];
        const ax2x = combined[1]; const ax2y = combined[4]; const ax2z = combined[7];
        const ax3x = combined[2]; const ax3y = combined[5]; const ax3z = combined[8];

        axis1.setVector(0, 0, 0, ax1x, ax1y, ax1z);
        axis2.setVector(0, 0, 0, ax2x, ax2y, ax2z);
        axis3.setVector(0, 0, 0, ax3x, ax3y, ax3z);
        tipDot.group.position.set(ax1x, ax1y, ax1z);

        requestRender();
      };

      syncScene();

      return {
        dispose() {
          surfGeo.dispose();
          surfMat.dispose();
          wireGeo.dispose();
          wireMat.dispose();
          axis1.dispose();
          axis2.dispose();
          axis3.dispose();
          tipDot.dispose();
        }
      };
    }
  });

  const readout = createReadout(stage, [
    { key: 'phase', label: 'Phase:' },
    { key: 'sigmas', label: 'Singular values (σ₁, σ₂, σ₃):' }
  ]);

  function refreshReadout() {
    const p = PRESETS[presetKey];
    let phase = '0: Unit sphere';
    if (step > 0 && step < 1) phase = '0→1: Rotating sphere (Vᵀ)';
    else if (step === 1) phase = '1: Aligned to stretch axes';
    else if (step > 1 && step < 2) phase = '1→2: Stretching into ellipsoid (Σ)';
    else if (step === 2) phase = '2: Stretched ellipsoid';
    else if (step > 2 && step < 3) phase = '2→3: Final rotation (U)';
    else if (step === 3) phase = '3: Final ellipsoid (UΣVᵀ)';

    readout.set({
      phase,
      sigmas: `${p.sigma[0].toFixed(2)}, ${p.sigma[1].toFixed(2)}, ${p.sigma[2].toFixed(2)}`
    });
  }
  refreshReadout();

  createRangeControl(controls, {
    id: 'svd-step',
    label: 'Step (0 → 3)',
    min: 0,
    max: 3,
    step: 0.05,
    value: step,
    format: (v) => v.toFixed(2),
    onChange(val) {
      step = val;
      refreshReadout();
      syncScene();
    }
  });

  createButtonGroup(
    controls,
    Object.entries(PRESETS).map(([key, spec]) => ({
      label: spec.label,
      pressed: key === presetKey,
      onClick() {
        presetKey = key;
        refreshReadout();
        syncScene();
      }
    })),
    { exclusive: true }
  );

  return stagePromise;
}
