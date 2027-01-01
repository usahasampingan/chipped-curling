// House zoom inset: the tactical top-down truth beside the broadcast
// arena plate. Every stone in play is plotted at its real physics
// position inside the 12-foot ring, the shot stone is ringed, and the
// lying count is printed under the label — the dual view the skip
// actually calls the shot from, readable at thumbnail size.
import { HOUSE, STONE_R, TEAMS } from './config.js';
import { roundRect } from './renderArena.js';

const FONT = 'system-ui, sans-serif';

// Geometry of the inset: house centre and pixels-per-world-pixel for a
// box, plus each stone's inset position. Pure, so verify.mjs can check
// the plot against the physics coordinates.
export function houseZoomLayout(stones, box) {
  const cx = box.x + box.w / 2;
  const cy = box.y + 34 + (box.h - 58) / 2;
  const scale = Math.min(box.w, box.h - 58) * 0.46 / HOUSE.r12;
  return {
    cx, cy, scale, ringR: HOUSE.r12 * scale,
    plotted: stones.filter((s) => !s.out).map((s) => ({
      stone: s,
      x: cx + (s.x - HOUSE.x) * scale,
      y: cy + (s.y - HOUSE.y) * scale,
      inHouse: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12 + STONE_R,
    })),
  };
}

export function drawHouseZoomInset(ctx, stones, box, { label = 'HOUSE ZOOM', sub = '', measure = null, aimPoints = null } = {}) {
  const { cx, cy, scale, ringR, plotted } = houseZoomLayout(stones, box);
  ctx.save();
  // Panel shell.
  const grad = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
  grad.addColorStop(0, 'rgba(10,30,70,0.97)');
  grad.addColorStop(1, 'rgba(4,14,38,0.97)');
  ctx.fillStyle = grad;
  roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 17px ${FONT}`;
  ctx.fillText(label, box.x + 14, box.y + 24);
  if (sub) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff'; ctx.font = `900 15px ${FONT}`;
    ctx.fillText(sub, box.x + box.w - 14, box.y + 24);
  }
  // Ice window clipped to the panel body.
  ctx.save();
  roundRect(ctx, box.x + 8, box.y + 32, box.w - 16, box.h - 40, 10);
  ctx.clip();
  const ice = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  ice.addColorStop(0, '#b9d9f2'); ice.addColorStop(0.6, '#e8f4fe'); ice.addColorStop(1, '#a9cfee');
  ctx.fillStyle = ice;
  ctx.fillRect(box.x + 8, box.y + 32, box.w - 16, box.h - 40);
  // Centre and tee lines through the button.
  ctx.strokeStyle = 'rgba(18,58,118,0.45)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(box.x + 8, cy); ctx.lineTo(box.x + box.w - 8, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, box.y + 32); ctx.lineTo(cx, box.y + box.h - 8); ctx.stroke();
  // Rings: 12 / 8 / 4 foot and the button.
  for (const [r, colour] of [[HOUSE.r12, '#2a6fd0'], [HOUSE.r8, '#ffffff'], [HOUSE.r4, '#e8324c'], [HOUSE.button, '#ffffff']]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(8,28,64,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // Caliper arms in the inset when a measure decides the count.
  if (measure) {
    ctx.lineCap = 'round';
    for (const p of plotted) {
      if (p.stone !== measure.a.stone && (!measure.b || p.stone !== measure.b.stone)) continue;
      ctx.strokeStyle = 'rgba(20,34,56,0.9)'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.strokeStyle = '#d9e4ef'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.fillStyle = '#22314d';
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
  }
  // Predicted curl path while aiming, plotted in the same true geometry.
  if (aimPoints) {
    aimPoints.forEach((p, i) => {
      if (i % 2) return;
      const px = cx + (p.x - HOUSE.x) * scale;
      const py = cy + (p.y - HOUSE.y) * scale;
      if (px < box.x + 10 || px > box.x + box.w - 10 || py < box.y + 34 || py > box.y + box.h - 10) return;
      ctx.globalAlpha = 0.35 + 0.6 * (i / aimPoints.length);
      ctx.fillStyle = '#d7263d';
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  // Stones at their true positions; guards outside the ring still plot.
  const stoneR = Math.max(7, STONE_R * scale * 1.15);
  for (const p of plotted) {
    const team = TEAMS[p.stone.team] || TEAMS.you;
    ctx.fillStyle = 'rgba(10,32,70,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 3, stoneR, stoneR * 0.8, 0, 0, 7); ctx.fill();
    const body = ctx.createRadialGradient(p.x - 3, p.y - 4, 2, p.x, p.y, stoneR);
    body.addColorStop(0, '#fbfcfd'); body.addColorStop(0.55, '#c3ccd6'); body.addColorStop(1, '#6b7684');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(p.x, p.y, stoneR, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4c5866'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = team.stone;
    roundRect(ctx, p.x - stoneR * 0.58, p.y - 3, stoneR * 1.16, 6, 3); ctx.fill();
    if (p.stone.chips) {
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath(); ctx.arc(p.x + stoneR * 0.72, p.y - stoneR * 0.72, 4.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = `900 10px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText(String(p.stone.chips), p.x + stoneR * 0.72, p.y - stoneR * 0.72 + 3.4);
    }
  }
  // Ring the shot stone: nearest to the button.
  const shot = plotted.filter((p) => p.inHouse)
    .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
  if (shot) {
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(shot.x, shot.y, stoneR + 4.5, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(143,195,236,0.7)'; ctx.lineWidth = 1.6;
  roundRect(ctx, box.x + 8, box.y + 32, box.w - 16, box.h - 40, 10); ctx.stroke();
  ctx.restore();
  return { cx, cy, ringR };
}
