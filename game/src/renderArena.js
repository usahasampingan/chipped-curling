// Arena rendering: a championship rink from above — deep blue surround,
// crowd and banners, pebbled ice, painted house, granite stones with team
// handles, animated sweepers and the white brush trail behind a swept stone.
import { BACK_X, CENTRE_Y, HACK_X, HOG_FAR_X, HOG_NEAR_X, HOUSE, SHEET, STONE_R, TEAMS, VIEW, mulberry32 } from './config.js';

const crowd = [];
{
  const rng = mulberry32(20261229);
  const palette = ['#f2c14e', '#e4572e', '#7fb3d5', '#f4f1de', '#e07a9a', '#9bc53d', '#c9ada7'];
  for (let i = 0; i < 170; i++) {
    crowd.push({ x: rng() * VIEW.width, y: 4 + rng() * 40, r: 2.4 + rng() * 3.2, c: palette[(rng() * palette.length) | 0] });
  }
}
const pebbles = [];
{
  const rng = mulberry32(4242);
  for (let i = 0; i < 1400; i++) {
    pebbles.push({ x: SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0), y: SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0), r: 0.8 + rng() * 1.7, a: 0.05 + rng() * 0.12 });
  }
}

export function drawArena(ctx, time = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0a1e42'); bg.addColorStop(0.55, '#0d2a5c'); bg.addColorStop(1, '#081633');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Crowd banks top and bottom.
  for (const p of crowd) {
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y + Math.sin(time * 2 + p.x) * 1.2, p.r, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, VIEW.height - 4 - (p.y % 44), p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Banner ribbon under the sheet, over the far crowd bank.
  ctx.fillStyle = 'rgba(6,18,44,0.88)';
  ctx.fillRect(0, 654, VIEW.width, 34);
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('EVERY TAKEOUT CHIPS THE STONE THAT THREW IT — CHIPPED STONES CURL +18% PER CHIP', VIEW.width / 2, 678);
  drawSheet(ctx);
}

function drawSheet(ctx) {
  const ice = ctx.createLinearGradient(SHEET.x0, SHEET.y0, SHEET.x1, SHEET.y1);
  ice.addColorStop(0, '#dceefb'); ice.addColorStop(0.5, '#eef7ff'); ice.addColorStop(1, '#d4e9fa');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  for (const p of pebbles) { ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // House rings: 12-foot blue, 8-foot white, 4-foot red, button.
  ring(ctx, HOUSE.r12, '#1d5fb8');
  ring(ctx, HOUSE.r8, '#f7fbff');
  ring(ctx, HOUSE.r4, '#d7263d');
  ring(ctx, HOUSE.button, '#f7fbff');
  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(20,60,120,0.5)'; ctx.lineWidth = 3;
  line(ctx, SHEET.x0 + 8, CENTRE_Y, SHEET.x1 - 8, CENTRE_Y);
  line(ctx, HOUSE.x, SHEET.y0 + 6, HOUSE.x, SHEET.y1 - 6);
  ctx.strokeStyle = 'rgba(215,38,61,0.75)'; ctx.lineWidth = 6;
  line(ctx, HOG_NEAR_X, SHEET.y0 + 4, HOG_NEAR_X, SHEET.y1 - 4);
  line(ctx, HOG_FAR_X, SHEET.y0 + 4, HOG_FAR_X, SHEET.y1 - 4);
  ctx.strokeStyle = 'rgba(20,60,120,0.8)'; ctx.lineWidth = 4;
  line(ctx, BACK_X, SHEET.y0 + 4, BACK_X, SHEET.y1 - 4);
  // Hack: the foothold the thrower pushes from.
  ctx.fillStyle = '#22314d';
  roundRect(ctx, HACK_X - 26, CENTRE_Y - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK_X - 18, CENTRE_Y + 52);
  ctx.fillStyle = 'rgba(20,60,120,0.65)';
  ctx.fillText('HOG LINE', HOG_NEAR_X, SHEET.y0 + 24);
  ctx.fillText('GUARD ZONE', (HOG_FAR_X + HOUSE.x - HOUSE.r12) / 2, SHEET.y0 + 24);
  ctx.restore();
  ctx.strokeStyle = '#7fb3d5'; ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  ctx.stroke();
}

function ring(ctx, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,70,0.35)'; ctx.lineWidth = 2; ctx.stroke();
}
function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A polished granite stone: grey body, speckle, team-coloured handle.
export function drawStone(ctx, stone, ghost = false) {
  const team = TEAMS[stone.team] || TEAMS.you;
  ctx.save();
  ctx.globalAlpha = ghost ? 0.55 : 1;
  ctx.fillStyle = 'rgba(15,40,80,0.35)';
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_R);
  body.addColorStop(0, '#f4f6f8'); body.addColorStop(0.55, '#b9c2cc'); body.addColorStop(1, '#77828e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4c5866'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(70,85,100,0.5)';
  const rng = mulberry32(stone.id * 97 + 13);
  for (let i = 0; i < 9; i++) {
    const a = rng() * 7, r = rng() * (STONE_R - 4);
    ctx.beginPath(); ctx.arc(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 1.4, 0, 7); ctx.fill();
  }
  // Chips: jagged flakes missing from the running band, one crack per chip.
  if (stone.chips) {
    // A flake torn off the running band: orange notch on the rim with white
    // crack veins, one per chip and bigger each time — readable at thumbnail.
    const crng = mulberry32(stone.id * 31 + 7);
    for (let c = 0; c < stone.chips; c++) {
      const a0 = crng() * Math.PI * 2;
      const notch = 5 + c * 2.6;
      ctx.fillStyle = '#ff7a1a';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(stone.x + Math.cos(a0 - 0.32) * STONE_R, stone.y + Math.sin(a0 - 0.32) * STONE_R);
      ctx.lineTo(stone.x + Math.cos(a0) * (STONE_R - notch), stone.y + Math.sin(a0) * (STONE_R - notch));
      ctx.lineTo(stone.x + Math.cos(a0 + 0.32) * STONE_R, stone.y + Math.sin(a0 + 0.32) * STONE_R);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      let px = stone.x + Math.cos(a0) * (STONE_R - notch), py = stone.y + Math.sin(a0) * (STONE_R - notch);
      ctx.moveTo(px, py);
      for (let k = 0; k < 3; k++) {
        px += Math.cos(a0 + 2.7) * 4.6 + (crng() - 0.5) * 4;
        py += Math.sin(a0 + 2.7) * 4.6 + (crng() - 0.5) * 4;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  // Handle: a coloured grip bar that turns with the stone's spin.
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle || 0);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -11, -5, 22, 10, 5); ctx.fill();
  ctx.fillStyle = team.stone;
  roundRect(ctx, -11, -5, 22, 6, 3); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

// One sweeper skating beside the stone, broom scrubbing the ice ahead of it.
// phase drives the scrub stroke; side picks which flank of the stone.
export function drawSweeper(ctx, x, y, teamId, phase, sweeping) {
  const team = TEAMS[teamId] || TEAMS.you;
  const scrub = sweeping ? Math.sin(phase * 26) * 13 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.16, 1.16);
  ctx.fillStyle = 'rgba(15,40,80,0.3)';
  ctx.beginPath(); ctx.ellipse(2, 26, 20, 6, 0, 0, 7); ctx.fill();
  // Legs in a skating stride.
  ctx.strokeStyle = '#1c2b45'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  line(ctx, 0, 8, -13, 25); line(ctx, 0, 8, 12, 24);
  // Torso leaning into the broom.
  ctx.strokeStyle = team.stone; ctx.lineWidth = 13;
  line(ctx, 0, 10, 10, -12);
  // Head with team cap.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(13, -19, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(13, -21, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(13, -23, 12, 3.4);
  // Arms down the broom shaft to the brush head on the ice.
  const brushX = 40 + scrub, brushY = 24;
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4.5;
  line(ctx, 8, -8, brushX, brushY);
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6;
  line(ctx, 9, -10, 24, 4);
  ctx.fillStyle = '#ffd76a';
  roundRect(ctx, brushX - 13, brushY - 4, 27, 9, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) line(ctx, brushX + i * 8, brushY + 5, brushX + i * 8 - scrub * 0.4, brushY + 12);
  ctx.restore();
}

// The white brush trail: polished ice streaks where the brooms have worked.
export function drawBrushTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    ctx.strokeStyle = `rgba(16,72,168,${0.22 + 0.62 * (i / trail.length)})`;
    ctx.lineWidth = 17;
    line(ctx, a.x, a.y - 13, b.x, b.y - 13);
    line(ctx, a.x, a.y + 13, b.x, b.y + 13);
  }
  ctx.restore();
}

// Aim guide: dotted predicted curl path plus a ring where it should rest.
export function drawAimGuide(ctx, points, rest, colour = '#d7263d') {
  if (!points || !points.length) return;
  ctx.save();
  points.forEach((p, i) => {
    if (i % 2) return;
    ctx.globalAlpha = 0.35 + 0.6 * (i / points.length);
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
  });
  ctx.globalAlpha = 1;
  if (rest && !rest.out) {
    ctx.strokeStyle = colour; ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_R + 5, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export class IceParticles {
  constructor() { this.bits = []; }
  burst(x, y, n = 16, colour = '#ffffff') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 130;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.55, colour });
    }
  }
  step(dt) {
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.life -= dt; }
    this.bits = this.bits.filter((b) => b.life > 0);
  }
  draw(ctx) {
    for (const b of this.bits) {
      ctx.globalAlpha = Math.max(0, b.life * 1.6);
      ctx.fillStyle = b.colour;
      ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
