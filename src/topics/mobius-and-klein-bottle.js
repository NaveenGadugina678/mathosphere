import {
  PALETTE,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';
import { mountStage3D } from '../lib/stage3d.js';

export const notes = [
  {
    type: 'p',
    html: 'Take a flat strip of paper of width <span class="math" data-tex="2w">2w</span> bent along a circle of radius <span class="nowrap"><span class="math" data-tex="R">R</span>.</span> Tape its short ends straight together and you get an ordinary loop with an inside and an outside. Give one end a <strong>half-twist</strong> before taping, and you build a <strong>Möbius strip</strong>.'
  },
  {
    type: 'p',
    html: 'Follow the yellow marker as its loop angle <span class="math" data-tex="u">u</span> turns around the strip. After <strong>one full lap</strong> (<span class="math" data-tex="u = 2\\pi">u = 2π</span>), it lands back at the exact same spot — except its direction arrow <span class="math" data-tex="\\mathbf{n}">n</span> points the opposite way. It takes <strong>two laps</strong> (<span class="math" data-tex="4\\pi">4π</span>) to return upright: there is only <strong>one side</strong>.'
  },
  {
    type: 'formula',
    tex: '\\mathbf{n}(2\\pi) = -\\mathbf{n}(0), \\qquad \\mathbf{n}(4\\pi) = \\mathbf{n}(0)',
    fallback: 'n(2π) = −n(0),    n(4π) = n(0)'
  },
  {
    type: 'p',
    html: 'Do the same twist-gluing to a hollow tube instead of a flat strip and you get a <strong>Klein bottle</strong>. In 3D space the neck has to curve around and pass through its own side wall to meet the top funnel, forming a closed one-sided surface with <strong>no edges, no inside, and no outside</strong>.'
  },
  {
    type: 'p',
    html: '<strong>Why they matter.</strong> Any tiny patch of a Möbius strip or Klein bottle looks completely ordinary, with a clear front and back — the twist only appears globally, after walking a full loop. That makes them the simplest <strong>non-orientable</strong> surfaces: shapes where no single “front versus back” or “clockwise” rule works everywhere at once.'
  },
  {
    type: 'p',
    html: 'They show that <strong>local flatness does not fix global shape</strong>. Ideas in calculus and physics that measure outward flow across a surface silently depend on two sides existing. Meanwhile, the Klein bottle’s crossing neck shows a smooth 2D surface can exist completely cleanly in its own right, even when 3D space is too cramped to hold it without self-intersection (it fits without overlap in 4D).'
  }
];

export const tryThis =
  'Drag Walk to 360° (1.0 lap) to see the yellow arrow land back at the start pointing the opposite way, slide to 720° to return upright, then switch to Klein bottle to watch the marker dive into the top funnel and loop through the handle.';

/* =========================================================================
   1. Möbius Strip Geometry
========================================================================= */
const MOBIUS_R = 1.35;
const MOBIUS_W = 0.46;

function evalMobius(u, v, out) {
  const half = u * 0.5;
  const ch = Math.cos(half);
  const sh = Math.sin(half);
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const rad = MOBIUS_R + v * ch;
  out[0] = rad * cu;
  out[1] = rad * su;
  out[2] = v * sh;
}

function buildMobiusData(THREE) {
  const uSegs = 64;
  const vSegs = 12;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(rows * cols * 3);
  const indices = new Uint16Array(uSegs * vSegs * 6);
  const tmp = [0, 0, 0];

  let ptr = 0;
  for (let j = 0; j <= vSegs; j++) {
    const v = -MOBIUS_W + (j / vSegs) * (2 * MOBIUS_W);
    for (let i = 0; i <= uSegs; i++) {
      const u = (i / uSegs) * Math.PI * 2;
      evalMobius(u, v, tmp);
      positions[ptr++] = tmp[0];
      positions[ptr++] = tmp[1];
      positions[ptr++] = tmp[2];
    }
  }
  let ip = 0;
  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = cols * j + i;
      const b = cols * (j + 1) + i;
      const c = cols * (j + 1) + (i + 1);
      const d = cols * j + (i + 1);
      indices[ip++] = a; indices[ip++] = b; indices[ip++] = d;
      indices[ip++] = b; indices[ip++] = c; indices[ip++] = d;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();

  const uLines = 24;
  const vLines = 8;
  const linePos = new Float32Array((uLines * vSegs + vLines * uSegs) * 6);
  let lp = 0;
  const p0 = [0, 0, 0];
  const p1 = [0, 0, 0];
  for (let i = 0; i < uLines; i++) {
    const u = (i / uLines) * Math.PI * 2;
    for (let j = 0; j < vSegs; j++) {
      evalMobius(u, -MOBIUS_W + (j / vSegs) * (2 * MOBIUS_W), p0);
      evalMobius(u, -MOBIUS_W + ((j + 1) / vSegs) * (2 * MOBIUS_W), p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }
  for (let j = 0; j < vLines; j++) {
    const v = -MOBIUS_W + (j / (vLines - 1)) * (2 * MOBIUS_W);
    for (let i = 0; i < uSegs; i++) {
      evalMobius((i / uSegs) * Math.PI * 2, v, p0);
      evalMobius(((i + 1) / uSegs) * Math.PI * 2, v, p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  return { geo, wireGeo };
}

/* =========================================================================
   2. Classic Upright Bottle Klein Bottle (C1 cubic Bezier bulb + side handle)
========================================================================= */
function evalBezier(seg, t, out) {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  const a = u2 * u;
  const b = 3 * u2 * t;
  const c = 3 * u * t2;
  const d = t2 * t;
  const [p0, p1, p2, p3] = seg;
  out[0] = a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0];
  out[1] = a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1];
}

function evalBezierTan(seg, t, out) {
  const u = 1 - t;
  const a = 3 * u * u;
  const b = 6 * u * t;
  const c = 3 * t * t;
  const [p0, p1, p2, p3] = seg;
  out[0] = a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0]);
  out[1] = a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1]);
}

const KLEIN_BULB = [
  [[0.30, -0.35], [0.30, 0.12], [1.04, 0.50], [1.04, 1.05]],
  [[1.04, 1.05], [1.04, 1.62], [0.86, 1.92], [0.60, 1.92]],
  [[0.60, 1.92], [0.36, 1.92], [0.30, 1.65], [0.30, 1.12]]
];

const KLEIN_HANDLE = [
  [[0.00, 1.12], [0.00, 0.62], [0.56, 0.53], [0.86, 0.02]],
  [[0.86, 0.02], [1.16, -0.49], [1.16, -1.68], [0.56, -1.68]],
  [[0.56, -1.68], [0.02, -1.68], [0.00, -0.98], [0.00, -0.35]]
];

const KLEIN_Y_OFF = -0.05;
const KLEIN_TUBE_R = 0.30;

function evalKlein(u, v, out, normOut) {
  const twoPi = Math.PI * 2;
  const uMod = ((u % twoPi) + twoPi) % twoPi;
  const s = (uMod / twoPi) * 6;
  const idx = Math.min(5, Math.floor(s));
  const t = s - idx;
  const cv = Math.cos(v);
  const sv = Math.sin(v);
  const pt = [0, 0];
  const tan = [0, 0];

  if (idx < 3) {
    const seg = KLEIN_BULB[idx];
    evalBezier(seg, t, pt);
    evalBezierTan(seg, t, tan);
    const R = pt[0];
    out[0] = R * cv;
    out[1] = pt[1] + KLEIN_Y_OFF;
    out[2] = R * sv;
    if (normOut) {
      /* Outward radial normal for axisymmetric profile (R(t), Y(t)) */
      const tl = Math.hypot(tan[0], tan[1]) || 1;
      const nr = tan[1] / tl;
      const ny = -tan[0] / tl;
      normOut[0] = nr * cv;
      normOut[1] = ny;
      normOut[2] = nr * sv;
    }
  } else {
    const seg = KLEIN_HANDLE[idx - 3];
    evalBezier(seg, t, pt);
    evalBezierTan(seg, t, tan);
    const tl = Math.hypot(tan[0], tan[1]) || 1;
    const tx = tan[0] / tl;
    const ty = tan[1] / tl;
    const nx = -ty;
    const ny = tx;
    out[0] = pt[0] + KLEIN_TUBE_R * cv * nx;
    out[1] = pt[1] + KLEIN_Y_OFF + KLEIN_TUBE_R * cv * ny;
    out[2] = KLEIN_TUBE_R * sv;
    if (normOut) {
      normOut[0] = cv * nx;
      normOut[1] = cv * ny;
      normOut[2] = sv;
    }
  }
}

function buildKleinData(THREE) {
  const uSegs = 60;
  const vSegs = 24;
  const cols = vSegs + 1;
  const rows = uSegs + 1;
  const positions = new Float32Array(rows * cols * 3);
  const normals = new Float32Array(rows * cols * 3);
  const indices = new Uint16Array(uSegs * vSegs * 6);
  const pos = [0, 0, 0];
  const nrm = [0, 0, 0];

  let ptr = 0;
  for (let i = 0; i <= uSegs; i++) {
    /* Stop infinitesimally before 2*pi on last ring so handle end aligns seamlessly without jump */
    const u = i === uSegs ? Math.PI * 2 - 1e-6 : (i / uSegs) * Math.PI * 2;
    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * Math.PI * 2;
      evalKlein(u, v, pos, nrm);
      positions[ptr] = pos[0];
      positions[ptr + 1] = pos[1];
      positions[ptr + 2] = pos[2];
      normals[ptr] = nrm[0];
      normals[ptr + 1] = nrm[1];
      normals[ptr + 2] = nrm[2];
      ptr += 3;
    }
  }

  let ip = 0;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = cols * i + j;
      const b = cols * (i + 1) + j;
      const c = cols * (i + 1) + (j + 1);
      const d = cols * i + (j + 1);
      indices[ip++] = a; indices[ip++] = b; indices[ip++] = d;
      indices[ip++] = b; indices[ip++] = c; indices[ip++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

  /* Crisp quad wireframe grid matching the classic reference illustration */
  const ringStep = 2; // 30 cross-section rings along the bottle
  const ringCount = Math.floor(uSegs / ringStep);
  const meridStep = 1; // 24 meridians around circumference
  const meridCount = Math.floor(vSegs / meridStep);
  const linePos = new Float32Array((ringCount * vSegs + meridCount * uSegs) * 6);
  let lp = 0;
  const p0 = [0, 0, 0];
  const p1 = [0, 0, 0];

  for (let ri = 0; ri < ringCount; ri++) {
    const i = ri * ringStep;
    const u = (i / uSegs) * Math.PI * 2;
    for (let j = 0; j < vSegs; j++) {
      evalKlein(u, (j / vSegs) * Math.PI * 2, p0);
      evalKlein(u, ((j + 1) / vSegs) * Math.PI * 2, p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }
  for (let mi = 0; mi < meridCount; mi++) {
    const v = ((mi * meridStep) / vSegs) * Math.PI * 2;
    for (let i = 0; i < uSegs; i++) {
      const ua = (i / uSegs) * Math.PI * 2;
      const ub = i + 1 === uSegs ? Math.PI * 2 - 1e-6 : ((i + 1) / uSegs) * Math.PI * 2;
      evalKlein(ua, v, p0);
      evalKlein(ub, v, p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }

  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  return { geo, wireGeo };
}

/* =========================================================================
   3. Walker Pose along Centerline / Meridian Loop
========================================================================= */
function getWalkerPose(mode, walkRad) {
  if (mode === 'mobius') {
    const half = walkRad * 0.5;
    const ch = Math.cos(half);
    const sh = Math.sin(half);
    const cu = Math.cos(walkRad);
    const su = Math.sin(walkRad);
    return {
      pos: [MOBIUS_R * cu, MOBIUS_R * su, 0],
      normal: [-sh * cu, -sh * su, ch]
    };
  }

  /* Klein bottle along front meridian v = pi/2 starting at outer bulb belly (u0 = pi/3) */
  const u0 = Math.PI / 3;
  const u = u0 + walkRad;
  const pos = [0, 0, 0];
  const nrm = [0, 0, 0];
  evalKlein(u, Math.PI * 0.5, pos, nrm);

  /* Every time u crosses 2*pi (where handle meets bulb via v -> pi - v), the continuous surface normal flips */
  const crossings = Math.floor(u / (Math.PI * 2)) - Math.floor(u0 / (Math.PI * 2));
  const sign = crossings % 2 === 1 ? -1 : 1;
  return {
    pos,
    normal: [nrm[0] * sign, nrm[1] * sign, nrm[2] * sign]
  };
}

export function mount(stage, controls) {
  let mode = 'mobius';
  let walkDeg = 0;
  let syncScene = () => {};
  let applyModeAngle = () => {};

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D Möbius strip and Klein bottle with orientation walker. Drag or use arrow keys to rotate.',
    getBoundRadius: () => (mode === 'mobius' ? 1.85 : 2.1),
    initialRotX: 0.65,
    initialRotY: 0.55,
    initScene({ THREE, group, requestRender, setRotation }) {
      const mobiusData = buildMobiusData(THREE);
      const kleinData = buildKleinData(THREE);

      const mobiusMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.aqua),
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
      const kleinMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.aqua),
        roughness: 0.68,
        metalness: 0.04,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.86,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
      const mobiusWireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(PALETTE.olive),
        transparent: true,
        opacity: 0.58
      });
      const kleinWireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(PALETTE.olive),
        transparent: true,
        opacity: 0.80
      });

      const mobiusGroup = new THREE.Group();
      mobiusGroup.add(new THREE.Mesh(mobiusData.geo, mobiusMat), new THREE.LineSegments(mobiusData.wireGeo, mobiusWireMat));

      const seamGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(MOBIUS_R - MOBIUS_W, 0, 0),
        new THREE.Vector3(MOBIUS_R + MOBIUS_W, 0, 0)
      ]);
      const seamMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.olive) });
      mobiusGroup.add(new THREE.Line(seamGeo, seamMat));

      const kleinGroup = new THREE.Group();
      kleinGroup.add(new THREE.Mesh(kleinData.geo, kleinMat), new THREE.LineSegments(kleinData.wireGeo, kleinWireMat));

      /* Single Pale-Yellow walker puck + Olive rim + Olive normal arrow */
      const walker = new THREE.Group();
      const puckGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.045, 24);
      const puckMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.yellow) });
      const puckMesh = new THREE.Mesh(puckGeo, puckMat);

      const rimPts = [];
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        rimPts.push(new THREE.Vector3(0.122 * Math.cos(a), 0.025, 0.122 * Math.sin(a)));
      }
      const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
      const rimLine = new THREE.Line(rimGeo, seamMat);

      const shaftGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.42, 12);
      const arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.olive) });
      const shaftMesh = new THREE.Mesh(shaftGeo, arrowMat);
      shaftMesh.position.y = 0.22;

      const headGeo = new THREE.ConeGeometry(0.075, 0.17, 14);
      const headMesh = new THREE.Mesh(headGeo, arrowMat);
      headMesh.position.y = 0.48;

      walker.add(puckMesh, rimLine, shaftMesh, headMesh);
      group.add(mobiusGroup, kleinGroup, walker);

      const upVec = new THREE.Vector3(0, 1, 0);
      const normVec = new THREE.Vector3();

      applyModeAngle = () => {
        if (mode === 'mobius') setRotation(0.65, 0.55);
        else setRotation(0.46, -0.38);
      };

      syncScene = () => {
        mobiusGroup.visible = mode === 'mobius';
        kleinGroup.visible = mode === 'klein';

        const pose = getWalkerPose(mode, (walkDeg * Math.PI) / 180);
        walker.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
        normVec.set(pose.normal[0], pose.normal[1], pose.normal[2]).normalize();
        walker.quaternion.setFromUnitVectors(upVec, normVec);

        requestRender();
      };

      syncScene();

      return {
        dispose() {
          mobiusData.geo.dispose();
          mobiusData.wireGeo.dispose();
          kleinData.geo.dispose();
          kleinData.wireGeo.dispose();
          seamGeo.dispose();
          puckGeo.dispose();
          rimGeo.dispose();
          shaftGeo.dispose();
          headGeo.dispose();
          mobiusMat.dispose();
          kleinMat.dispose();
          mobiusWireMat.dispose();
          kleinWireMat.dispose();
          seamMat.dispose();
          puckMat.dispose();
          arrowMat.dispose();
        }
      };
    }
  });

  const readout = createReadout(stage, [
    { key: 'surface', label: 'Surface:' },
    { key: 'walk', label: 'Walk:' },
    { key: 'arrow', label: 'Arrow:' }
  ]);

  function refreshReadout() {
    const laps = walkDeg / 360;
    const isMobius = mode === 'mobius';
    let arrowText = 'Starts upright (+)';
    if (walkDeg === 0) {
      arrowText = isMobius ? 'Starts upright (+)' : 'Starts outward (+) on bulb';
    } else if (walkDeg > 0 && walkDeg < 345) {
      arrowText = isMobius ? 'Twisting smoothly…' : 'Over top funnel into handle…';
    } else if (walkDeg >= 345 && walkDeg <= 375) {
      arrowText = isMobius
        ? 'Flipped (−) on same spot!'
        : 'Flipped (−) inside bulb!';
    } else if (walkDeg > 375 && walkDeg < 705) {
      arrowText = 'Returning around second lap…';
    } else {
      arrowText = 'Back upright (+) at start!';
    }

    readout.set({
      surface: isMobius ? 'Möbius strip (1 side, 1 edge)' : 'Klein bottle (1 side, 0 edges)',
      walk: `${walkDeg}° (${laps.toFixed(2)} laps)`,
      arrow: arrowText
    });
  }
  refreshReadout();

  createRangeControl(controls, {
    id: 'mk-walk',
    label: 'Walk around loop',
    min: 0,
    max: 720,
    step: 15,
    value: walkDeg,
    format: (v) => `${v}°`,
    onChange(val) {
      walkDeg = val;
      refreshReadout();
      syncScene();
    }
  });

  createButtonGroup(
    controls,
    [
      {
        label: 'Möbius strip',
        pressed: true,
        onClick() {
          if (mode !== 'mobius') {
            mode = 'mobius';
            applyModeAngle();
            refreshReadout();
            syncScene();
          }
        }
      },
      {
        label: 'Klein bottle',
        pressed: false,
        onClick() {
          if (mode !== 'klein') {
            mode = 'klein';
            applyModeAngle();
            refreshReadout();
            syncScene();
          }
        }
      }
    ],
    { exclusive: true }
  );

  return stagePromise;
}
