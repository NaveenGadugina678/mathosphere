import {
  PALETTE,
  createReadout,
  createRangeControl
} from '../lib/dom.js';
import { mountStage3D } from '../lib/stage3d.js';
import { createTransformedBox } from '../lib/linalg3d.js';

export const notes = [
  {
    type: 'p',
    html: 'Think of the <strong>determinant</strong> as a volume multiplier. Start with a plain <span class="math" data-tex="1\\times 1\\times 1">1×1×1</span> cube whose volume is <span class="nowrap"><span class="math" data-tex="1">1</span>.</span> When a matrix <span class="math" data-tex="A">A</span> stretches or tilts space, that cube becomes a slanted box whose new volume is <span class="nowrap"><span class="math" data-tex="|\\det(A)|">|det(A)|</span>.</span>'
  },
  {
    type: 'formula',
    tex: '\\text{New volume} = |\\det(A)| \\times \\text{Original volume}',
    fallback: 'New volume = |det(A)| × Original volume'
  },
  {
    type: 'p',
    html: 'Three everyday facts pop straight out of the picture. <strong>Tilting (shear)</strong> slides layers sideways without changing base or height, so volume — and <span class="math" data-tex="\\det(A)">det(A)</span> — stays identical. If a box gets crushed flat, <span class="nowrap"><span class="math" data-tex="\\det(A) = 0">det(A) = 0</span>.</span>'
  },
  {
    type: 'p',
    html: 'And what does a <strong>negative determinant</strong> mean? It means space turned inside out like a mirror flip: watch the pale-yellow front face pass right through the box to the opposite side.'
  }
];

export const tryThis =
  'Slide Shear k back and forth from −1.2 to +1.2 and watch det(A) stay completely locked. Then drag Width scale down past 0 to −1.0 to see the box crush flat and flip its yellow face inside out.';

export function mount(stage, controls) {
  let sx = 1.25;
  let shear = 0.0;
  const SY = 1.2;
  let syncScene = () => {};

  function getMat() {
    return [
      sx, shear, 0,
      0, SY, 0,
      0, 0, 1
    ];
  }

  const stagePromise = mountStage3D(stage, controls, {
    ariaLabel: 'Interactive 3D box showing determinant as signed volume scaling. Drag or use arrow keys to rotate.',
    getBoundRadius: () => Math.max(1.5, Math.hypot(Math.abs(sx) * 0.5 + Math.abs(shear) * 0.6, SY * 0.5, 0.5)),
    initialRotX: 0.44,
    initialRotY: -0.58,
    initScene({ THREE, group, requestRender }) {
      const box = createTransformedBox(THREE, {
        min: -0.5,
        max: 0.5,
        fillColor: PALETTE.sage,
        opacity: 0.78,
        highlightFace: 5 // +x face highlighted in Pale Yellow to show mirror flip clearly
      });
      group.add(box.root);

      syncScene = () => {
        const det = sx * SY;
        box.update(getMat(), {
          color: det >= 0 ? PALETTE.sage : PALETTE.aqua
        });
        requestRender();
      };

      syncScene();

      return {
        dispose() {
          box.dispose();
        }
      };
    }
  });

  const readout = createReadout(stage, [
    { key: 'orig', label: 'Unit cube:' },
    { key: 'det', label: 'det(A):' },
    { key: 'vol', label: 'New volume:' },
    { key: 'state', label: 'Orientation:' }
  ]);

  function refreshReadout() {
    const det = sx * SY;
    let state = 'Same handedness (+)';
    if (Math.abs(det) < 1e-4) state = 'Squashed flat (0 volume!)';
    else if (det < 0) state = 'Mirror-flipped inside out (−)';
    readout.set({
      orig: '1.00',
      det: (det >= 0 && Math.abs(det) > 1e-4 ? '+' : '') + det.toFixed(2),
      vol: Math.abs(det).toFixed(2),
      state
    });
  }
  refreshReadout();

  createRangeControl(controls, {
    id: 'det-sx',
    label: 'Width scale sₓ',
    min: -1.5,
    max: 1.8,
    step: 0.05,
    value: sx,
    format: (v) => v.toFixed(2),
    onChange(val) {
      sx = val;
      refreshReadout();
      syncScene();
    }
  });

  createRangeControl(controls, {
    id: 'det-k',
    label: 'Shear tilt k',
    min: -1.2,
    max: 1.2,
    step: 0.05,
    value: shear,
    format: (v) => v.toFixed(2),
    onChange(val) {
      shear = val;
      refreshReadout();
      syncScene();
    }
  });

  return stagePromise;
}
