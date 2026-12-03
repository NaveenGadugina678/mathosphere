import {
  mountCanvas,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: '<em>Wait — can soft, curvy sine waves really add up to a flat cliff with sharp corners?</em> Start with one big sine wave: it rises and falls gently. Now add a second ripple three times faster and a third as tall — it squashes the rounded top flatter and steepens the cliff. Keep stacking faster odd ripples <span class="nowrap">(<span class="math" data-tex="1, 3, 5, \\dots">1, 3, 5, …</span>)</span> up to <span class="math" data-tex="N">N</span> waves, and a clean square wave emerges.'
  },
  {
    type: 'formula',
    tex: 'S_N(x) = \\frac{4}{\\pi} \\sum_{k=0}^{N-1} \\frac{\\sin\\big((2k+1)x\\big)}{2k+1}',
    fallback: 'Sₙ(x) = (4/π) ∑ sin((2k+1)x) / (2k+1)'
  },
  {
    type: 'p',
    html: '<em>Then why doesn’t that spike at the edge go away?</em> Even if you stack thousands of waves, trying to climb a sheer vertical jump makes the wave overshoot by about <strong>9% of the jump height</strong> — the <strong>Gibbs phenomenon</strong>. Adding more waves just squeezes that yellow bump narrower without ever flattening it.'
  },
  {
    type: 'p',
    html: '<strong>Why this matters.</strong> Breaking messy wiggles into pure sine waves is how we hear music chords, compress MP3 audio and JPEG photos, and clean noisy medical scans — while the Gibbs overshoot explains why sharpening a crisp edge too hard leaves faint “ringing” ripples beside it.'
  }
];

export const tryThis =
  'Slide Harmonics N from 1 up to 80 and watch the flat top smooth out. Then tap Zoom cliff at N = 80 to catch the pale-yellow overshoot peak still sticking ~9% above the cliff.';

const SAMPLES = 560;

export function mount(stage, controls) {
  let N = 5;
  let zoomCliff = false;

  /* Reusable Float64Array buffers so slider drags allocate zero garbage */
  const xBuf = new Float64Array(SAMPLES);
  const yBuf = new Float64Array(SAMPLES);

  const canvasView = mountCanvas(stage, {
    height: 300,
    ariaLabel: 'Fourier partial sum approximating a square wave and illustrating the Gibbs overshoot',
    draw(ctx, width, height, tc) {
      const padL = width < 420 ? 34 : 44;
      const padR = 16;
      const padT = 28;
      const padB = 34;
      const drawW = Math.max(100, width - padL - padR);
      const drawH = Math.max(120, height - padT - padB);

      const xMin = zoomCliff ? -0.55 : -Math.PI;
      const xMax = zoomCliff ? 0.55 : Math.PI;
      const yMin = -1.45;
      const yMax = 1.45;

      const mapX = (x) => padL + ((x - xMin) / (xMax - xMin)) * drawW;
      const mapY = (y) => padT + ((yMax - y) / (yMax - yMin)) * drawH;

      const zeroY = mapY(0);
      const zeroX = mapX(0);

      /* Axes */
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, zeroY);
      ctx.lineTo(padL + drawW, zeroY);
      ctx.moveTo(zeroX, padT);
      ctx.lineTo(zeroX, padT + drawH);
      ctx.stroke();

      /* Gibbs theoretical overshoot limit line (~1.179) */
      const gibbsY = mapY(1.17898);
      ctx.strokeStyle = tc.hairline;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, gibbsY);
      ctx.lineTo(padL + drawW, gibbsY);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Evaluate Fourier sum S_N(x) using trig recurrence (only 2 trig calls per x, regardless of N!) */
      const fourOverPi = 4 / Math.PI;
      for (let i = 0; i < SAMPLES; i++) {
        const x = xMin + (i / (SAMPLES - 1)) * (xMax - xMin);
        xBuf[i] = x;

        let sCur = Math.sin(x);
        let cCur = Math.cos(x);
        const c2 = 2 * cCur * cCur - 1; // cos(2x)
        const s2 = 2 * sCur * cCur;     // sin(2x)

        let sum = sCur;
        for (let k = 1; k < N; k++) {
          const sNext = sCur * c2 + cCur * s2;
          const cNext = cCur * c2 - sCur * s2;
          sCur = sNext;
          cCur = cNext;
          sum += sCur / (2 * k + 1);
        }
        yBuf[i] = fourOverPi * sum;
      }

      /* Compute exact first positive peak S_N(pi / (2N)) via direct sum once */
      const peakX = Math.PI / (2 * N);
      let peakY = 0;
      for (let k = 0; k < N; k++) {
        peakY += Math.sin((2 * k + 1) * peakX) / (2 * k + 1);
      }
      peakY *= fourOverPi;

      /* Shade mismatch area between S_N(x) and target square wave in Aqua */
      ctx.save();
      ctx.fillStyle = tc.aqua;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(mapX(xBuf[0]), mapY(xBuf[0] >= 0 ? 1 : -1));
      for (let i = 0; i < SAMPLES; i++) {
        ctx.lineTo(mapX(xBuf[i]), mapY(yBuf[i]));
      }
      for (let i = SAMPLES - 1; i >= 0; i--) {
        const sq = xBuf[i] >= 0 ? 1 : -1;
        ctx.lineTo(mapX(xBuf[i]), mapY(sq));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      /* Faint individual starter sine waves when N <= 10 on Full wave so kids see waves building it */
      if (!zoomCliff && N <= 10 && N >= 2) {
        const showTerms = Math.min(3, N);
        ctx.strokeStyle = tc.hairline;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        for (let k = 0; k < showTerms; k++) {
          const freq = 2 * k + 1;
          ctx.beginPath();
          for (let i = 0; i < SAMPLES; i += 2) {
            const x = xBuf[i];
            const y = (fourOverPi * Math.sin(freq * x)) / freq;
            const px = mapX(x);
            const py = mapY(y);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      /* Target square wave outline in dashed Olive */
      ctx.strokeStyle = tc.muted;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mapX(xMin), mapY(-1));
      ctx.lineTo(zeroX, mapY(-1));
      ctx.lineTo(zeroX, mapY(1));
      ctx.lineTo(mapX(xMax), mapY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Fourier approximation curve S_N(x) in solid Olive */
      ctx.strokeStyle = tc.olive;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      for (let i = 0; i < SAMPLES; i++) {
        const px = mapX(xBuf[i]);
        const py = mapY(yBuf[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Single Pale-Yellow highlight dot with Olive border at first Gibbs overshoot peak */
      if (peakX >= xMin && peakX <= xMax) {
        const pkPx = mapX(peakX);
        const pkPy = mapY(peakY);
        ctx.fillStyle = tc.yellow;
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pkPx, pkPy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      /* Axis labels & concise top hint */
      ctx.font = '11.5px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', padL - 7, mapY(1));
      ctx.fillText('0', padL - 7, zeroY);
      ctx.fillText('−1', padL - 7, mapY(-1));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(zoomCliff ? '−0.55' : '−π', padL, padT + drawH + 8);
      ctx.fillText('0', zeroX, padT + drawH + 8);
      ctx.fillText(zoomCliff ? '+0.55' : '+π', padL + drawW, padT + drawH + 8);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        width < 420
          ? 'Dashed = target · Yellow = peak'
          : 'Dashed = target square wave · Yellow = peak overshoot near jump',
        padL,
        14
      );

      const overshootPct = ((peakY - 1) / 2) * 100;
      readout.set({
        harmonics: `${N} wave${N === 1 ? '' : 's'} (up to ${2 * N - 1}× freq)`,
        peak: peakY.toFixed(3),
        overshoot: `${overshootPct.toFixed(1)}% of jump`
      });
    }
  });

  const readout = createReadout(stage, [
    { key: 'harmonics', label: 'Harmonics N:' },
    { key: 'peak', label: 'Peak height:' },
    { key: 'overshoot', label: 'Overshoot:' }
  ]);

  createRangeControl(controls, {
    id: 'gibbs-n',
    label: 'Harmonics N',
    min: 1,
    max: 80,
    step: 1,
    value: N,
    onChange(val) {
      N = val;
      canvasView.redraw();
    }
  });

  createButtonGroup(
    controls,
    [
      {
        label: 'Full wave',
        pressed: true,
        onClick() {
          zoomCliff = false;
          canvasView.redraw();
        }
      },
      {
        label: 'Zoom cliff',
        pressed: false,
        onClick() {
          zoomCliff = true;
          canvasView.redraw();
        }
      }
    ],
    { exclusive: true }
  );

  canvasView.redraw();
  return canvasView.cleanup;
}
