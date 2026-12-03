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
    html: 'Do the same twist-gluing to a hollow tube instead of a flat strip and you get a <strong>Klein bottle</strong>. In 3D space the neck has to pass through its own wall, making a closed one-sided surface with <strong>no edges, no inside, and no outside</strong>.'
  }
];

export const tryThis =
  'Drag Walk to 360° (1.0 lap) to see the yellow arrow land back at the start pointing upside down, slide to 720° to return upright, then switch to Klein bottle to trace the path diving through its neck.';

/* Exact parametrizations */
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

const KLEIN_R = 2.0;
const KLEIN_SCALE = 0.72;
function evalKlein(u, v, out) {
  const half = u * 0.5;
  const ch = Math.cos(half);
  const sh = Math.sin(half);
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const sv = Math.sin(v);
  const s2v = Math.sin(2 * v);
  const rad = KLEIN_R + ch * sv - sh * s2v;
  out[0] = KLEIN_SCALE * rad * cu;
  out[1] = KLEIN_SCALE * rad * su;
  out[2] = KLEIN_SCALE * (sh * sv + ch * s2v);
}

/* Analytic centerline paths & unit normals along the walker loop */
function getWalkerPose(mode, u) {
  const half = u * 0.5;
  const ch = Math.cos(half);
  const sh = Math.sin(half);
  const cu = Math.cos(u);
  const su = Math.sin(u);

  if (mode === 'mobius') {
    const pos = [MOBIUS_R * cu, MOBIUS_R * su, 0];
    /* p_v x p_u normalized: (sh*cu, sh*su, -ch) normalized? Check at u=0: p_v=(1,0,0), p_u=(0,R,0) -> p_v x p_u = (0,0,+R) */
    const nx = -sh * su;
    const ny = sh * cu;
    /* Wait: p_u = (-R su, R cu, 0), p_v = (ch*cu, ch*su, sh).
       p_v x p_u = (ch*su*0 - sh*R*cu, sh*(-R*su) - ch*cu*0, ch*cu*R*cu - ch*su*(-R*su))
                 = (-R*sh*cu, -R*sh*su, R*ch). Norm = R. */
    return {
      pos,
      normal: [-sh * cu, -sh * su, ch]
    };
  }

  /* Klein bottle along v = pi/2: starts outside (R+1,0,0) at u=0, passes inside to (R-1,0,0) at u=2pi */
  const rad = KLEIN_R + ch;
  const pos = [KLEIN_SCALE * rad * cu, KLEIN_SCALE * rad * su, KLEIN_SCALE * sh];
  /* Finite-difference partial derivatives p_u and p_v at v = pi/2 */
  const eps = 1e-4;
  const pU1 = [0, 0, 0];
  const pU0 = [0, 0, 0];
  const pV1 = [0, 0, 0];
  const pV0 = [0, 0, 0];
  evalKlein(u + eps, Math.PI * 0.5, pU1);
  evalKlein(u - eps, Math.PI * 0.5, pU0);
  evalKlein(u, Math.PI * 0.5 + eps, pV1);
  evalKlein(u, Math.PI * 0.5 - eps, pV0);
  const du = [pU1[0] - pU0[0], pU1[1] - pU0[1], pU1[2] - pU0[2]];
  const dv = [pV1[0] - pV0[0], pV1[1] - pV0[1], pV1[2] - pV0[2]];
  /* Cross dv x du: at u=0, dv=(0,0,-2), du=(0,R+1,0.5) -> dv x du = (+2(R+1), 0, 0) outward */
  const cx = dv[1] * du[2] - dv[2] * du[1];
  const cy = dv[2] * du[0] - dv[0] * du[2];
  const cz = dv[0] * du[1] - dv[1] * du[0];
  const len = Math.hypot(cx, cy, cz) || 1;
  return {
    pos,
    normal: [cx / len, cy / len, cz / len]
  };
}

function buildSurfaceMeshData(THREE, uSegs, vSegs, uMax, vMin, vMax, evalFn) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(rows * cols * 3);
  const indices = new Uint16Array(uSegs * vSegs * 6);
  const tmp = [0, 0, 0];

  let ptr = 0;
  for (let j = 0; j <= vSegs; j++) {
    const v = vMin + (j / vSegs) * (vMax - vMin);
    for (let i = 0; i <= uSegs; i++) {
      const u = (i / uSegs) * uMax;
      evalFn(u, v, tmp);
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

  /* Olive wireframe grid along u and v parameter curves */
  const uLines = 24;
  const vLines = 8;
  const linePos = new Float32Array((uLines * vSegs + vLines * uSegs) * 6);
  let lp = 0;
  const p0 = [0, 0, 0];
  const p1 = [0, 0, 0];

  for (let i = 0; i < uLines; i++) {
    const u = (i / uLines) * uMax;
    for (let j = 0; j < vSegs; j++) {
      const va = vMin + (j / vSegs) * (vMax - vMin);
      const vb = vMin + ((j + 1) / vSegs) * (vMax - vMin);
      evalFn(u, va, p0);
      evalFn(u, vb, p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }
  for (let j = 0; j < vLines; j++) {
    const v = vMin + (j / (vLines - 1)) * (vMax - vMin);
    for (let i = 0; i < uSegs; i++) {
      const ua = (i / uSegs) * uMax;
      const ub = ((i + 1) / uSegs) * uMax;
      evalFn(ua, v, p0);
      evalFn(ub, v, p1);
      linePos[lp++] = p0[0]; linePos[lp++] = p0[1]; linePos[lp++] = p0[2];
      linePos[lp++] = p1[0]; linePos[lp++] = p1[1]; linePos[lp++] = p1[2];
    }
  }
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));

  return { geo, wireGeo };
}

export function mount(stage, controls) {
  let mode = 'mobius';
  let walkDeg = 0;
  let syncScene = () => {};

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D Möbius strip and Klein bottle with orientation walker. Drag or use arrow keys to rotate.',
    getBoundRadius: () => (mode === 'mobius' ? 1.85 : 2.2),
    initialRotX: 0.65,
    initialRotY: 0.55,
    initScene({ THREE, group, requestRender }) {
      const mobiusData = buildSurfaceMeshData(THREE, 64, 12, Math.PI * 2, -MOBIUS_W, MOBIUS_W, evalMobius);
      const kleinData = buildSurfaceMeshData(THREE, 64, 28, Math.PI * 2, 0, Math.PI * 2, evalKlein);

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
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
      const wireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(PALETTE.olive),
        transparent: true,
        opacity: 0.58
      });

      const mobiusGroup = new THREE.Group();
      mobiusGroup.add(new THREE.Mesh(mobiusData.geo, mobiusMat), new THREE.LineSegments(mobiusData.wireGeo, wireMat));

      /* Olive seam mark at u = 0 across the Möbius strip so 1-lap return is unmistakable */
      const seamGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(MOBIUS_R - MOBIUS_W, 0, 0),
        new THREE.Vector3(MOBIUS_R + MOBIUS_W, 0, 0)
      ]);
      const seamMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.olive) });
      mobiusGroup.add(new THREE.Line(seamGeo, seamMat));

      const kleinGroup = new THREE.Group();
      kleinGroup.add(new THREE.Mesh(kleinData.geo, kleinMat), new THREE.LineSegments(kleinData.wireGeo, wireMat));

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
      const shaftMesh = new THREE.Mesh(shaftGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.olive) }));
      shaftMesh.position.y = 0.22;

      const headGeo = new THREE.ConeGeometry(0.075, 0.17, 14);
      const headMesh = new THREE.Mesh(headGeo, shaftMesh.material);
      headMesh.position.y = 0.48;

      walker.add(puckMesh, rimLine, shaftMesh, headMesh);
      group.add(mobiusGroup, kleinGroup, walker);

      const upVec = new THREE.Vector3(0, 1, 0);
      const normVec = new THREE.Vector3();

      syncScene = () => {
        mobiusGroup.visible = mode === 'mobius';
        kleinGroup.visible = mode === 'klein';

        const u = (walkDeg * Math.PI) / 180;
        const pose = getWalkerPose(mode, u);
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
          wireMat.dispose();
          seamMat.dispose();
          puckMat.dispose();
          shaftMesh.material.dispose();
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
      arrowText = 'Starts upright (+)';
    } else if (walkDeg > 0 && walkDeg < 345) {
      arrowText = 'Twisting smoothly…';
    } else if (walkDeg >= 345 && walkDeg <= 375) {
      arrowText = isMobius
        ? 'Flipped (−) on same spot!'
        : 'Inside neck (−) — same surface!';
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
          mode = 'mobius';
          refreshReadout();
          syncScene();
        }
      },
      {
        label: 'Klein bottle',
        pressed: false,
        onClick() {
          mode = 'klein';
          refreshReadout();
          syncScene();
        }
      }
    ],
    { exclusive: true }
  );

  return stagePromise;
}
