import { PALETTE } from './dom.js';

/**
 * Multiplies two row-major 3x3 matrices (9-element arrays).
 */
export function mulMat3(a, b) {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8]
  ];
}

/**
 * Computes the determinant of a row-major 3x3 matrix.
 */
export function detMat3(m) {
  return (
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6])
  );
}

/**
 * Builds a pure 3D rotation matrix around axis (ax, ay, az) by angle (radians).
 */
export function rotAxisAngle(ax, ay, az, angle) {
  const len = Math.hypot(ax, ay, az) || 1;
  const x = ax / len;
  const y = ay / len;
  const z = az / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c
  ];
}

/**
 * Computes inverse-transpose 3x3 normal matrix into out (9 floats).
 * Returns false if singular (near zero determinant).
 */
export function computeNormalMat3(m, out) {
  const c00 = m[4] * m[8] - m[5] * m[7];
  const c01 = -(m[3] * m[8] - m[5] * m[6]);
  const c02 = m[3] * m[7] - m[4] * m[6];
  const det = m[0] * c00 + m[1] * c01 + m[2] * c02;
  if (Math.abs(det) < 1e-6) return false;
  const inv = 1 / det;
  out[0] = c00 * inv;
  out[1] = c01 * inv;
  out[2] = c02 * inv;
  out[3] = -(m[1] * m[8] - m[2] * m[7]) * inv;
  out[4] = (m[0] * m[8] - m[2] * m[6]) * inv;
  out[5] = -(m[0] * m[7] - m[1] * m[6]) * inv;
  out[6] = (m[1] * m[5] - m[2] * m[4]) * inv;
  out[7] = -(m[0] * m[5] - m[2] * m[3]) * inv;
  out[8] = (m[0] * m[4] - m[1] * m[3]) * inv;
  return true;
}

/* Unit cube corners and 12 edges */
const CUBE_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7]
];

/* 6 faces (each 4 corner indices in counter-clockwise outward order) */
const CUBE_FACES = [
  [0, 2, 3, 1], // z = min
  [4, 5, 7, 6], // z = max (front face)
  [0, 1, 5, 4], // y = min
  [2, 6, 7, 3], // y = max
  [0, 4, 6, 2], // x = min
  [1, 3, 7, 5]  // x = max
];

function makeCorners(min, max) {
  return [
    [min, min, min],
    [max, min, min],
    [min, max, min],
    [max, max, min],
    [min, min, max],
    [max, min, max],
    [min, max, max],
    [max, max, max]
  ];
}

/**
 * Creates a reusable Three.js unit cube + transformed parallelepiped with
 * reference ghost wireframe, shaded faces, crisp edges, and optional yellow front face.
 */
export function createTransformedBox(THREE, {
  min = 0,
  max = 1,
  fillColor = PALETTE.aqua,
  opacity = 0.78,
  highlightFace = -1
} = {}) {
  const baseCorners = makeCorners(min, max);

  /* Reference ghost wireframe */
  const refPos = new Float32Array(CUBE_EDGES.length * 6);
  let rp = 0;
  for (const [a, b] of CUBE_EDGES) {
    refPos[rp++] = baseCorners[a][0]; refPos[rp++] = baseCorners[a][1]; refPos[rp++] = baseCorners[a][2];
    refPos[rp++] = baseCorners[b][0]; refPos[rp++] = baseCorners[b][1]; refPos[rp++] = baseCorners[b][2];
  }
  const refGeo = new THREE.BufferGeometry();
  refGeo.setAttribute('position', new THREE.BufferAttribute(refPos, 3));
  const refMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(PALETTE.olive),
    transparent: true,
    opacity: 0.34
  });
  const refWire = new THREE.LineSegments(refGeo, refMat);

  /* Transformed solid box (24 verts = 6 faces x 4 corners so face normals stay crisp) */
  const boxPos = new Float32Array(24 * 3);
  const boxIdx = new Uint16Array(12 * 3);
  for (let f = 0; f < 6; f++) {
    const v = f * 4;
    const t = f * 6;
    boxIdx[t] = v; boxIdx[t + 1] = v + 1; boxIdx[t + 2] = v + 2;
    boxIdx[t + 3] = v; boxIdx[t + 4] = v + 2; boxIdx[t + 5] = v + 3;
  }
  const boxGeo = new THREE.BufferGeometry();
  const boxPosAttr = new THREE.BufferAttribute(boxPos, 3);
  boxGeo.setIndex(new THREE.BufferAttribute(boxIdx, 1));
  boxGeo.setAttribute('position', boxPosAttr);

  const boxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(fillColor),
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
    transparent: opacity < 1,
    opacity,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  });
  const boxMesh = new THREE.Mesh(boxGeo, boxMat);

  /* Optional single Pale Yellow highlight face with olive outline */
  let faceMesh = null;
  let faceGeo = null;
  let facePosAttr = null;
  let faceMat = null;
  if (highlightFace >= 0 && highlightFace < 6) {
    const fPos = new Float32Array(4 * 3);
    faceGeo = new THREE.BufferGeometry();
    facePosAttr = new THREE.BufferAttribute(fPos, 3);
    faceGeo.setIndex([0, 1, 2, 0, 2, 3]);
    faceGeo.setAttribute('position', facePosAttr);
    faceMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(PALETTE.yellow),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    faceMesh = new THREE.Mesh(faceGeo, faceMat);
  }

  /* Transformed crisp olive edges */
  const edgePos = new Float32Array(CUBE_EDGES.length * 6);
  const edgeGeo = new THREE.BufferGeometry();
  const edgePosAttr = new THREE.BufferAttribute(edgePos, 3);
  edgeGeo.setAttribute('position', edgePosAttr);
  const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.olive) });
  const edgeWire = new THREE.LineSegments(edgeGeo, edgeMat);

  const root = new THREE.Group();
  root.add(refWire, boxMesh, edgeWire);
  if (faceMesh) root.add(faceMesh);

  const transformed = Array.from({ length: 8 }, () => [0, 0, 0]);

  function update(m, { color = null, offset = [0, 0, 0] } = {}) {
    if (color) boxMat.color.set(color);

    for (let i = 0; i < 8; i++) {
      const [x, y, z] = baseCorners[i];
      transformed[i][0] = m[0] * x + m[1] * y + m[2] * z + offset[0];
      transformed[i][1] = m[3] * x + m[4] * y + m[5] * z + offset[1];
      transformed[i][2] = m[6] * x + m[7] * y + m[8] * z + offset[2];
    }

    let bp = 0;
    for (let f = 0; f < 6; f++) {
      const face = CUBE_FACES[f];
      for (let k = 0; k < 4; k++) {
        const pt = transformed[face[k]];
        boxPos[bp++] = pt[0];
        boxPos[bp++] = pt[1];
        boxPos[bp++] = pt[2];
      }
    }
    boxPosAttr.needsUpdate = true;
    boxGeo.computeVertexNormals();
    boxGeo.computeBoundingSphere();

    if (faceGeo) {
      const face = CUBE_FACES[highlightFace];
      const fArr = facePosAttr.array;
      let fp = 0;
      for (let k = 0; k < 4; k++) {
        const pt = transformed[face[k]];
        fArr[fp++] = pt[0];
        fArr[fp++] = pt[1];
        fArr[fp++] = pt[2];
      }
      facePosAttr.needsUpdate = true;
      faceGeo.computeBoundingSphere();
    }

    let ep = 0;
    for (const [a, b] of CUBE_EDGES) {
      edgePos[ep++] = transformed[a][0]; edgePos[ep++] = transformed[a][1]; edgePos[ep++] = transformed[a][2];
      edgePos[ep++] = transformed[b][0]; edgePos[ep++] = transformed[b][1]; edgePos[ep++] = transformed[b][2];
    }
    edgePosAttr.needsUpdate = true;
    edgeGeo.computeBoundingSphere();
  }

  function dispose() {
    refGeo.dispose();
    refMat.dispose();
    boxGeo.dispose();
    boxMat.dispose();
    edgeGeo.dispose();
    edgeMat.dispose();
    if (faceGeo) faceGeo.dispose();
    if (faceMat) faceMat.dispose();
  }

  return { root, refWire, update, dispose };
}

/**
 * Creates a reusable 3D arrow (unit shaft + cone) oriented cleanly from origin to (dx, dy, dz).
 */
export function createVectorArrow(THREE, color, { shaftR = 0.025, headR = 0.068, headLen = 0.16 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
  const shaftGeo = new THREE.CylinderGeometry(shaftR, shaftR, 1, 12);
  shaftGeo.translate(0, 0.5, 0);
  const headGeo = new THREE.ConeGeometry(headR, headLen, 14);
  headGeo.translate(0, -headLen * 0.5, 0);

  const shaft = new THREE.Mesh(shaftGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  group.add(shaft, head);

  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();

  function setVector(ox, oy, oz, dx, dy, dz) {
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.set(ox, oy, oz);
    dir.set(dx / len, dy / len, dz / len);
    group.quaternion.setFromUnitVectors(up, dir);
    const actualHead = Math.min(headLen, len * 0.45);
    shaft.scale.set(1, Math.max(0.001, len - actualHead), 1);
    head.position.set(0, len, 0);
    head.scale.set(1, actualHead / headLen, 1);
  }

  function dispose() {
    shaftGeo.dispose();
    headGeo.dispose();
    mat.dispose();
  }

  return { group, setVector, dispose };
}

/**
 * Creates a small pale-yellow highlight bead with a clean single olive collar ring.
 */
export function createHighlightDot(THREE, radius = 0.082) {
  const group = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(radius, 18, 14);
  const sphereMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.yellow) });

  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    pts.push(new THREE.Vector3(radius * 1.05 * Math.cos(a), 0, radius * 1.05 * Math.sin(a)));
  }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const ringMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.olive) });

  group.add(new THREE.Mesh(sphereGeo, sphereMat), new THREE.Line(ringGeo, ringMat));

  function dispose() {
    sphereGeo.dispose();
    sphereMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  }

  return { group, dispose };
}
