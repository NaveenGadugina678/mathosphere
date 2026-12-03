import {
  mountCanvas,
  createReadout,
  createRangeControl,
  createButtonGroup
} from '../lib/dom.js';

export const notes = [
  {
    type: 'p',
    html: 'Begin with the unit interval <span class="nowrap"><span class="math" data-tex="C_0 = [0, 1]">C₀ = [0, 1]</span>.</span> At step <span class="nowrap"><span class="math" data-tex="1">1</span>,</span> delete the open middle third <span class="nowrap"><span class="math" data-tex="(1/3, 2/3)">(1/3, 2/3)</span>,</span> leaving two closed pieces. At each step <span class="nowrap"><span class="math" data-tex="n">n</span>,</span> delete the open middle third of every surviving piece.'
  },
  {
    type: 'p',
    html: 'After <span class="math" data-tex="n">n</span> steps, <span class="math" data-tex="2^n">2ⁿ</span> pieces remain, each of length <span class="nowrap"><span class="math" data-tex="(1/3)^n">(1/3)ⁿ</span>.</span> Since each step keeps two thirds of the previous length, the remaining measure shrinks geometrically to zero.'
  },
  {
    type: 'formula',
    tex: '\\mu(C_n) = \\left(\\frac{2}{3}\\right)^n \\to 0, \\quad \\text{removed} = \\sum_{k=1}^{\\infty} \\frac{2^{k-1}}{3^k} = 1',
    fallback: 'μ(Cₙ) = (2/3)ⁿ → 0,   removed = ∑ 2ᵏ⁻¹/3ᵏ = 1'
  },
  {
    type: 'p',
    html: 'Yet the intersection <span class="math" data-tex="C = \\bigcap_{n=0}^{\\infty} C_n">C = ⋂ Cₙ</span> is far bigger than the endpoints. Writing numbers in base <span class="nowrap"><span class="math" data-tex="3">3</span>,</span> <span class="math" data-tex="C">C</span> consists of every number representable using only digits <span class="math" data-tex="0">0</span> and <span class="math" data-tex="2">2</span> — as many points as all of <span class="nowrap"><span class="math" data-tex="[0, 1]">[0, 1]</span>.</span>'
  }
];

export const tryThis =
  'Slide n from 0 to 8 to watch the remaining length (2/3)^n drop under 4% while the number of pieces doubles to 256; toggle Zoom to inspect the leftmost piece.';

export function mount(stage, controls) {
  let n = 4;
  let zoomLeft = false;

  const canvasView = mountCanvas(stage, {
    height: 290,
    ariaLabel: 'Cantor middle-thirds construction from step 0 to step n',
    draw(ctx, width, _height, tc) {
      const padL = width < 420 ? 34 : 46;
      const padR = 14;
      const padT = 16;
      const barAreaH = 205;
      const drawW = Math.max(80, width - padL - padR);

      const xMax = zoomLeft && n >= 2 ? Math.pow(1 / 3, n - 2) : 1;
      const rowCount = n + 1;
      const slotH = barAreaH / Math.max(rowCount, 1);
      const barH = Math.min(20, Math.max(8, slotH * 0.62));

      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';

      /* Incremental pass from k = 0..n with immediate branch pruning beyond xMax (O(n) when zoomed) */
      let row = [[0, 1]];
      for (let k = 0; k <= n; k++) {
        const y = padT + k * slotH + (slotH - barH) * 0.5;
        ctx.fillStyle = tc.muted;
        ctx.textAlign = 'right';
        ctx.fillText(`n=${k}`, padL - 8, y + barH * 0.5);

        const nextRow = k < n ? [] : null;
        for (let idx = 0; idx < row.length; idx++) {
          const a = row[idx][0];
          const b = row[idx][1];
          const clippedB = b < xMax ? b : xMax;
          const px = padL + (a / xMax) * drawW;
          const pw = Math.max(1.2, ((clippedB - a) / xMax) * drawW);
          const isFocus = k === n && idx === 0;

          ctx.fillStyle = isFocus ? tc.yellow : tc.sage;
          ctx.fillRect(px, y, pw, barH);
          ctx.strokeStyle = tc.oliveStroke;
          ctx.lineWidth = pw < 3 ? 0.7 : 1.1;
          ctx.strokeRect(px + 0.5, y + 0.5, Math.max(0.5, pw - 1), Math.max(0.5, barH - 1));

          if (nextRow) {
            const third = (b - a) / 3;
            const leftEnd = a + third;
            const rightStart = b - third;
            if (a < xMax) nextRow.push([a, leftEnd]);
            if (rightStart < xMax) nextRow.push([rightStart, b]);
          }
        }
        if (nextRow) row = nextRow;
      }

      const meterY = padT + barAreaH + 26;
      const meterH = 18;
      const remainFrac = Math.pow(2 / 3, n);
      const remW = remainFrac * drawW;

      ctx.fillStyle = tc.muted;
      ctx.textAlign = 'left';
      ctx.fillText(
        zoomLeft && n >= 2
          ? `Zoomed view [0, 1/${Math.pow(3, n - 2)}] — leftmost surviving piece in yellow`
          : 'Total length budget on [0, 1]: remaining (sage) vs removed (aqua)',
        padL,
        meterY - 12
      );

      if (remW > 0.5) {
        ctx.fillStyle = tc.sage;
        ctx.fillRect(padL, meterY, remW, meterH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(padL + 0.5, meterY + 0.5, Math.max(1, remW - 1), meterH - 1);
      }

      const removedW = drawW - remW;
      if (removedW > 0.5) {
        ctx.fillStyle = tc.aqua;
        ctx.fillRect(padL + remW, meterY, removedW, meterH);
        ctx.strokeStyle = tc.oliveStroke;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(padL + remW + 0.5, meterY + 0.5, Math.max(1, removedW - 1), meterH - 1);
      }

      const denom = Math.pow(3, n);
      readout.set({
        pieces: `${Math.pow(2, n)}`,
        pieceLen: `1/${denom} (${(1 / denom).toFixed(4)})`,
        remain: `${remainFrac.toFixed(4)} (${(remainFrac * 100).toFixed(1)}%)`,
        removed: (1 - remainFrac).toFixed(4)
      });
    }
  });

  const readout = createReadout(stage, [
    { key: 'pieces', label: 'Pieces 2ⁿ:' },
    { key: 'pieceLen', label: 'Each width:' },
    { key: 'remain', label: 'Remaining (2/3)ⁿ:' },
    { key: 'removed', label: 'Removed:' }
  ]);

  createRangeControl(controls, {
    id: 'cantor-n',
    label: 'Step n',
    min: 0,
    max: 8,
    step: 1,
    value: n,
    onChange(val) {
      n = val;
      canvasView.redraw();
    }
  });

  createButtonGroup(controls, [
    {
      label: 'Zoom leftmost piece',
      pressed: false,
      onClick(btn) {
        zoomLeft = !zoomLeft;
        btn.setAttribute('aria-pressed', zoomLeft ? 'true' : 'false');
        canvasView.redraw();
      }
    }
  ]);

  canvasView.redraw();
  return canvasView.cleanup;
}
