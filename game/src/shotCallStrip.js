// Shot-call strip: the five calls a skip can make, as a broadcast
// button row along the foot of the frame — guard, draw, take-out, peel
// and sweep, each with its key and weight. The live call is lit: while
// a stone slides and the brooms work, SWEEP burns; while aiming, the
// preset whose weight band the charge sits in is lit.
import { WEIGHTS } from './config.js';
import { roundRect } from './renderArena.js';

const FONT = 'system-ui, sans-serif';

export const SHOT_CALLS = [
  { id: 'guard', label: 'GUARD', key: '1', weight: WEIGHTS.guard, colour: '#7fb3d5' },
  { id: 'draw', label: 'DRAW', key: '2', weight: WEIGHTS.draw, colour: '#9bc53d' },
  { id: 'takeout', label: 'TAKE-OUT', key: '3', weight: WEIGHTS.hit, colour: '#f4b41a' },
  { id: 'peel', label: 'PEEL', key: 'B', weight: WEIGHTS.peel, colour: '#d7263d' },
  { id: 'sweep', label: 'SWEEP', key: 'SPACE', weight: null, colour: '#38b6ff' },
];

// Which call is live right now. Pure, so verify.mjs can pin the mapping:
// sweeping beats everything, otherwise the nearest preset weight wins.
export function activeShotCall({ phase, sweeping = false, power = WEIGHTS.draw } = {}) {
  if (phase === 'sliding') return sweeping ? 'sweep' : 'draw';
  let best = 'draw', bestGap = Infinity;
  for (const call of SHOT_CALLS) {
    if (call.weight === null) continue;
    const gap = Math.abs(call.weight - power);
    if (gap < bestGap) { bestGap = gap; best = call.id; }
  }
  return best;
}

export function drawShotCallStrip(ctx, { x, y, w, h = 38, active = 'sweep' }) {
  const gap = 8;
  const bw = (w - gap * (SHOT_CALLS.length - 1)) / SHOT_CALLS.length;
  ctx.save();
  SHOT_CALLS.forEach((call, i) => {
    const bx = x + i * (bw + gap);
    const lit = call.id === active;
    ctx.fillStyle = lit ? call.colour : 'rgba(5,16,40,0.94)';
    roundRect(ctx, bx, y, bw, h, 10); ctx.fill();
    ctx.strokeStyle = lit ? '#ffffff' : 'rgba(255,215,106,0.55)';
    ctx.lineWidth = lit ? 3 : 1.8; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = lit ? '#0a1e42' : '#ffffff';
    ctx.font = `900 19px ${FONT}`;
    ctx.fillText(call.label, bx + bw / 2, y + h / 2 - 1);
    ctx.fillStyle = lit ? 'rgba(10,30,66,0.75)' : '#9fc3ee';
    ctx.font = `800 11.5px ${FONT}`;
    ctx.fillText(call.weight ? `${call.key} · ${call.weight}` : `HOLD ${call.key}`,
      bx + bw / 2, y + h - 5);
    if (lit) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2 - 7, y - 2);
      ctx.lineTo(bx + bw / 2 + 7, y - 2);
      ctx.lineTo(bx + bw / 2, y + 6);
      ctx.closePath(); ctx.fill();
    }
  });
  ctx.restore();
}
