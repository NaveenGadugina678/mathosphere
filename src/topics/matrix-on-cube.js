import {
  PALETTE,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';
import { mountStage3D } from '../lib/stage3d.js';
import { createTransformedBox, createVectorArrow, createHighlightDot } from '../lib/linalg3d.js';

export const notes = [
  {
    type: 'p',
    html: 'Imagine space as a block of soft jelly resting on three starter edges from the corner: one step right, one step up, and one step forward. A <span class="math" data-tex="3\\times 3">3×3</span> matrix <span class="math" data-tex="A">A</span> simply gives the new landing spots for those three edges — its first, second, and third columns <span class="nowrap"><span class="math" data-tex="\\mathbf{c}_1, \\mathbf{c}_2, \\mathbf{c}_3">c₁, c₂, c₃</span>.</span>'
  },
  {
    type: 'p',
    html: 'Because straight lines stay straight and parallel edges stay parallel, moving those three corner arrows tells you how the entire cube — and every point <span class="math" data-tex="\\mathbf{v} = (x, y, z)">v = (x, y, z)</span> inside it — stretches, tilts, or turns.'
  },
  {
    type: 'formula',
    tex: 'A\\mathbf{v} = x\\,\\mathbf{c}_1 + y\\,\\mathbf{c}_2 + z\\,\\mathbf{c}_3',
    fallback: 'Av = x c₁ + y c₂ + z c₃'
  },
  {
    type: 'p',
    html: 'Read the formula like a recipe: take <span class="math" data-tex="x">x</span> steps along the new first edge <span class="nowrap"><span class="math" data-tex="\\mathbf{c}_1">c₁</span>,</span> <span class="math" data-tex="y">y</span> steps along the new second edge <span class="nowrap"><span class="math" data-tex="\\mathbf{c}_2">c₂</span>,</span> and <span class="math" data-tex="z">z</span> steps along the third <span class="nowrap"><span class="math" data-tex="\\mathbf{c}_3">c₃</span>.</span>'
  }
];

export const tryThis =
  'Choose Shear and slide Transform from 0 to 1 to watch the cube lean sideways like a deck of cards while keeping parallel edges. Then pick Flatten to see a whole 3D box squash onto a flat sheet.';

const PRESETS = {
  stretch: {
    label: 'Stretch',
    desc: 'Stretched box (axes scaled)',
    m: [
      1.6, 0, 0,
      0, 0.7, 0,
      0, 0, 1.25
    ]
  },
  shear: {
    label: 'Shear',
    desc: 'Slanted box (top slides right)',
    m: [
      1, 0.85, 0,
      0, 1, 0,
      0, 0, 1
    ]
  },
  rotate: {
    label: 'Rotate',
    desc: 'Turned cube (size unchanged)',
    m: [
      0.707, -0.5, 0.5,
      0.707, 0.5, -0.5,
      0, 0.707, 0.707
    ]
  },
  flatten: {
    label: 'Flatten',
    desc: 'Squashed flat onto a 2D plane',
    m: [
      1.25, 0.45, 0.65,
      0.35, 0.95, 0.55,
      0, 0, 0
    ]
  }
};

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function mount(stage, controls) {
  let presetKey = 'shear';
  let t = 1.0;
  let syncScene = () => {};

  const currentMat = new Array(9);
  function computeInterpMatrix() {
    const target = PRESETS[presetKey].m;
    for (let i = 0; i < 9; i++) {
      currentMat[i] = IDENTITY[i] + (target[i] - IDENTITY[i]) * t;
    }
  }
  computeInterpMatrix();

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D cube transformed by a 3 by 3 matrix. Drag or use arrow keys to rotate.',
    getBoundRadius: () => 1.95,
    initialRotX: 0.45,
    initialRotY: -0.55,
    initScene({ THREE, group, requestRender }) {
      const box = createTransformedBox(THREE, {
        min: 0,
        max: 1,
        fillColor: PALETTE.aqua,
        opacity: 0.74
      });
      /* Center the [0, 1]^3 origin corner cleanly inside the viewport */
      const shift = [-0.5, -0.5, -0.5];
      box.root.position.set(shift[0], shift[1], shift[2]);

      /* Basis edge arrows from corner (0,0,0) -> columns c1, c2, c3 */
      const arrow1 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.026, headR: 0.068, headLen: 0.16 });
      const arrow2 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.024, headR: 0.064, headLen: 0.15 });
      const arrow3 = createVectorArrow(THREE, PALETTE.olive, { shaftR: 0.024, headR: 0.064, headLen: 0.15 });

      /* Single Pale-Yellow highlight marker with Olive collar at tip of column c1 */
      const tipDot = createHighlightDot(THREE, 0.082);

      box.root.add(arrow1.group, arrow2.group, arrow3.group, tipDot.group);
      group.add(box.root);

      syncScene = () => {
        computeInterpMatrix();
        box.update(currentMat);
        arrow1.setVector(0, 0, 0, currentMat[0], currentMat[3], currentMat[6]);
        arrow2.setVector(0, 0, 0, currentMat[1], currentMat[4], currentMat[7]);
        arrow3.setVector(0, 0, 0, currentMat[2], currentMat[5], currentMat[8]);
        tipDot.group.position.set(currentMat[0], currentMat[3], currentMat[6]);
        requestRender();
      };

      syncScene();

      return {
        dispose() {
          box.dispose();
          arrow1.dispose();
          arrow2.dispose();
          arrow3.dispose();
          tipDot.dispose();
        }
      };
    }
  });

  const readout = createReadout(stage, [
    { key: 'cols', label: 'Columns (c₁, c₂, c₃):' },
    { key: 'effect', label: 'Effect:' }
  ]);

  function refreshReadout() {
    computeInterpMatrix();
    const fmt = (x, y, z) => `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;
    readout.set({
      cols: `${fmt(currentMat[0], currentMat[3], currentMat[6])} · ${fmt(currentMat[1], currentMat[4], currentMat[7])} · ${fmt(currentMat[2], currentMat[5], currentMat[8])}`,
      effect: t === 0 ? 'Identity cube (no change)' : PRESETS[presetKey].desc
    });
  }
  refreshReadout();

  createRangeControl(controls, {
    id: 'moc-t',
    label: 'Transform t',
    min: 0,
    max: 1,
    step: 0.02,
    value: t,
    format: (v) => v.toFixed(2),
    onChange(val) {
      t = val;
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
