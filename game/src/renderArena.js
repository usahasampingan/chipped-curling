// Arena rendering: a championship rink under floodlights — crowd banks and
// pennants around a pebbled, scratched sheet, painted house rings with
// shaded granite, big textured stones with drop shadows and chipped
// running bands, volumetric sweepers, and a glowing brush trail where the
// brooms have polished the ice. The sheet is drawn in world coordinates so
// the camera in main.js can zoom from the full sheet (aiming) into the
// house (sliding, measuring) without changing any physics geometry.
import { BACK_X, CENTRE_Y, HACK_X, HOG_FAR_X, HOG_NEAR_X, HOUSE, SHEET, STONE_R, TEAMS, VIEW, mulberry32 } from './config.js';
import { drawBobBackdrop } from './bobArena.js';

// Stones are drawn a touch larger than their collision radius so the
// granite, handle and chip notches read at thumbnail size.
const STONE_DRAW_R = STONE_R * 1.22;

const crowd = [];
{
  const rng = mulberry32(20261229);
  const palette = ['#f2c14e', '#e4572e', '#7fb3d5', '#f4f1de', '#e07a9a', '#9bc53d', '#c9ada7', '#5b8e7d'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 86; i++) {
      crowd.push({
        x: 8 + i * 15 + rng() * 7, y: 12 + row * 11 + rng() * 4,
        r: 3.4 + rng() * 2.2, c: palette[(rng() * palette.length) | 0],
        a: 0.5 + rng() * 0.5, ph: rng() * 7,
      });
    }
  }
}
const pebbles = [];
const scratches = [];
const sparkles = [];
{
  const rng = mulberry32(4242);
  for (let i = 0; i < 2600; i++) {
    pebbles.push({
      x: SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0),
      y: SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0),
      r: 0.7 + rng() * 1.9, a: 0.05 + rng() * 0.16, dark: rng() < 0.34,
    });
  }
  for (let i = 0; i < 150; i++) {
    const x = SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0);
    const y = SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0);
    const len = 26 + rng() * 130, ang = (rng() - 0.5) * 0.24;
    scratches.push({ x, y, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, a: 0.05 + rng() * 0.13 });
  }
  for (let i = 0; i < 420; i++) {
    sparkles.push({
      x: SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0),
      y: SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0),
      r: 0.8 + rng() * 1.6, a: 0.25 + rng() * 0.55,
    });
  }
}
const pennants = [];
{
  const rng = mulberry32(777);
  const palette = ['#d7263d', '#f4b41a', '#1d5fb8', '#f4f1de', '#9bc53d'];
  for (let i = 0; i < 44; i++) {
    pennants.push({ x: 14 + i * 29, c: palette[(rng() * palette.length) | 0], drop: 12 + rng() * 7 });
  }
}

// Screen-space arena surround: the Bob-rendered 3D rink plate for the
// scene (tiered stands, seated crowd figures, LED ribbons) when loaded;
// otherwise the procedural fallback — night gradient, aurora ribbons,
// floodlight glow, crowd banks and a pennant string.
export function drawBackdrop(ctx, time = 0, scene = 'cover') {
  if (drawBobBackdrop(ctx, scene)) return;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#071633'); bg.addColorStop(0.5, '#0c2856'); bg.addColorStop(1, '#050f28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Aurora ribbons drifting over the far stands.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [
    ['rgba(64,224,208,0.13)', 26, 54], ['rgba(96,165,250,0.12)', 8, 88],
    ['rgba(167,139,250,0.10)', 44, 30],
  ];
  for (const [colour, lift, amp] of ribbons) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-40, 30 + lift);
    for (let x = -40; x <= VIEW.width + 40; x += 80) {
      ctx.lineTo(x, 18 + lift + Math.sin(x / 190 + time * 0.24 + lift) * amp * 0.32);
    }
    for (let x = VIEW.width + 40; x >= -40; x -= 80) {
      ctx.lineTo(x, 58 + lift + Math.sin(x / 190 + time * 0.24 + lift) * amp * 0.32);
    }
    ctx.closePath(); ctx.fill();
  }
  // Floodlight pools in the top corners.
  for (const fx of [70, VIEW.width - 70]) {
    const glow = ctx.createRadialGradient(fx, 6, 4, fx, 6, 330);
    glow.addColorStop(0, 'rgba(255,244,200,0.5)');
    glow.addColorStop(0.35, 'rgba(190,220,255,0.16)');
    glow.addColorStop(1, 'rgba(190,220,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 330, 0, 660, 360);
  }
  ctx.restore();
  // Crowd: heads over shoulders, bobbing, top bank and a sliver at bottom.
  for (const p of crowd) {
    const bob = Math.sin(time * 2.2 + p.ph) * 1.4;
    ctx.globalAlpha = p.a;
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, p.r, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r + 3.4 + bob, p.r * 1.25, p.r * 0.72, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, VIEW.height - 6 - (p.y % 30), p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Pennant string sagging across the top of the frame.
  ctx.strokeStyle = 'rgba(230,240,255,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(VIEW.width / 2, 30, VIEW.width, 4);
  ctx.stroke();
  for (const f of pennants) {
    const t = f.x / VIEW.width;
    const y = 4 + 26 * 2 * t * (1 - t);
    ctx.fillStyle = f.c;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(f.x - 8, y); ctx.lineTo(f.x + 8, y); ctx.lineTo(f.x, y + f.drop);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The mechanic, painted on the boards under the sheet in every frame.
export function drawBannerRibbon(ctx) {
  const grad = ctx.createLinearGradient(0, 652, 0, 690);
  grad.addColorStop(0, 'rgba(10,30,70,0.96)');
  grad.addColorStop(1, 'rgba(4,14,38,0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 652, VIEW.width, 38);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(0, 652, VIEW.width, 2.4);
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('EVERY TAKEOUT CHIPS THE STONE THAT THREW IT — CHIPPED STONES CURL +18% PER CHIP', VIEW.width / 2, 678);
}

// World-space sheet: pebbled, scratched ice with polished sheen bands,
// shaded house rings, glowing hog lines and the hack.
export function drawSheet(ctx, viewScale = 1) {
  const w = SHEET.x1 - SHEET.x0, h = SHEET.y1 - SHEET.y0;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  const ice = ctx.createLinearGradient(SHEET.x0, SHEET.y0, SHEET.x1, SHEET.y1);
  ice.addColorStop(0, '#a3c9ec'); ice.addColorStop(0.38, '#e0f0fd');
  ice.addColorStop(0.72, '#c2def6'); ice.addColorStop(1, '#8fbde6');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x0, SHEET.y0, w, h, 18);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, SHEET.x0, SHEET.y0, w, h, 18);
  ctx.clip();
  // Frosted depth at the edges, bright lane down the middle.
  const lane = ctx.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  lane.addColorStop(0, 'rgba(70,130,200,0.30)');
  lane.addColorStop(0.28, 'rgba(255,255,255,0.10)');
  lane.addColorStop(0.5, 'rgba(255,255,255,0.34)');
  lane.addColorStop(0.74, 'rgba(255,255,255,0.08)');
  lane.addColorStop(1, 'rgba(70,130,200,0.32)');
  ctx.fillStyle = lane;
  ctx.fillRect(SHEET.x0, SHEET.y0, w, h);
  // Pebble texture: pale bumps and blue-grey pits.
  for (const p of pebbles) {
    ctx.globalAlpha = p.a;
    ctx.fillStyle = p.dark ? '#5f87b3' : '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Skate and broom scratches running the length of the sheet.
  ctx.lineCap = 'round';
  for (const s of scratches) {
    ctx.strokeStyle = `rgba(255,255,255,${s.a})`;
    ctx.lineWidth = 1.6;
    line(ctx, s.x, s.y, s.x + s.dx, s.y + s.dy);
    ctx.strokeStyle = `rgba(80,130,190,${s.a * 0.7})`;
    line(ctx, s.x, s.y + 2.2, s.x + s.dx, s.y + s.dy + 2.2);
  }
  // Floodlight sheen sweeping diagonally across the ice.
  ctx.save();
  ctx.translate(VIEW.width / 2, CENTRE_Y);
  ctx.rotate(-0.32);
  for (const [off, alpha, bw] of [[-420, 0.10, 190], [-60, 0.16, 120], [330, 0.09, 240]]) {
    const sheen = ctx.createLinearGradient(off - bw, 0, off + bw, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(off - bw, -520, bw * 2, 1040);
  }
  ctx.restore();
  // House rings: 12-foot blue, 8-foot white, 4-foot red, button — each
  // shaded like paint under ice, with a lit top edge.
  ring(ctx, HOUSE.r12, '#2a6fd0', '#144a96');
  ring(ctx, HOUSE.r8, '#ffffff', '#cfe2f4');
  ring(ctx, HOUSE.r4, '#e8324c', '#a3122a');
  ring(ctx, HOUSE.button, '#ffffff', '#d7e6f5');
  // Frost speckle settled over the house paint.
  ctx.save();
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, HOUSE.r12, 0, 7); ctx.clip();
  for (const p of sparkles) {
    if (Math.hypot(p.x - HOUSE.x, p.y - HOUSE.y) > HOUSE.r12) continue;
    ctx.globalAlpha = p.a * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(18,58,118,0.55)'; ctx.lineWidth = 3;
  line(ctx, SHEET.x0 + 8, CENTRE_Y, SHEET.x1 - 8, CENTRE_Y);
  line(ctx, HOUSE.x, SHEET.y0 + 6, HOUSE.x, SHEET.y1 - 6);
  ctx.save();
  ctx.shadowColor = 'rgba(230,40,70,0.8)'; ctx.shadowBlur = 9;
  ctx.strokeStyle = 'rgba(215,38,61,0.9)'; ctx.lineWidth = 6;
  line(ctx, HOG_NEAR_X, SHEET.y0 + 4, HOG_NEAR_X, SHEET.y1 - 4);
  line(ctx, HOG_FAR_X, SHEET.y0 + 4, HOG_FAR_X, SHEET.y1 - 4);
  ctx.restore();
  ctx.strokeStyle = 'rgba(18,58,118,0.85)'; ctx.lineWidth = 4;
  line(ctx, BACK_X, SHEET.y0 + 4, BACK_X, SHEET.y1 - 4);
  // Hack: the foothold the thrower pushes from.
  ctx.fillStyle = '#1b2a47';
  roundRect(ctx, HACK_X - 28, CENTRE_Y - 32, 17, 64, 5); ctx.fill();
  ctx.fillStyle = '#31486e';
  roundRect(ctx, HACK_X - 28, CENTRE_Y - 32, 6, 64, 3); ctx.fill();
  if (viewScale < 1.15) {
    ctx.fillStyle = '#b97e10';
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HACK', HACK_X - 20, CENTRE_Y + 56);
    ctx.fillStyle = 'rgba(18,58,118,0.7)';
    ctx.fillText('HOG LINE', HOG_NEAR_X, SHEET.y0 + 26);
    ctx.fillText('GUARD ZONE', (HOG_FAR_X + HOUSE.x - HOUSE.r12) / 2, SHEET.y0 + 26);
  }
  // Faint cup logo frozen into the ice down-sheet.
  ctx.save();
  ctx.translate(818, CENTRE_Y + 109);
  ctx.rotate(-0.02);
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#144a96';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText('CHIPPED CUP', 0, 0);
  ctx.restore();
  ctx.restore();
  // Boards edge around the sheet.
  ctx.strokeStyle = '#8fc3ec'; ctx.lineWidth = 3.4;
  roundRect(ctx, SHEET.x0, SHEET.y0, w, h, 18);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(10,30,70,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, SHEET.x0 + 5, SHEET.y0 + 5, w - 10, h - 10, 14);
  ctx.stroke();
}

function ring(ctx, r, light, dark) {
  const grad = ctx.createRadialGradient(HOUSE.x - r * 0.36, HOUSE.y - r * 0.42, r * 0.12, HOUSE.x, HOUSE.y, r);
  grad.addColorStop(0, light);
  grad.addColorStop(0.78, light);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(8,28,64,0.45)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r - 2.4, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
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

// A polished granite stone: layered drop shadow, speckled grey body with a
// running band and lit crescent, team handle on its post, and orange chip
// notches with crack veins torn out of the rim, one per chip.
export function drawStone(ctx, stone, ghost = false) {
  const team = TEAMS[stone.team] || TEAMS.you;
  const R = STONE_DRAW_R;
  ctx.save();
  ctx.globalAlpha = ghost ? 0.55 : 1;
  // Contact shadow, soft and offset like arena light from the far boards.
  ctx.fillStyle = 'rgba(10,32,70,0.20)';
  ctx.beginPath(); ctx.ellipse(stone.x + 5, stone.y + 9, R * 1.08, R * 0.86, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(10,32,70,0.34)';
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 6, R * 0.96, R * 0.78, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(stone.x - R * 0.38, stone.y - R * 0.44, R * 0.16, stone.x, stone.y, R);
  body.addColorStop(0, '#eef2f6'); body.addColorStop(0.42, '#aeb9c6');
  body.addColorStop(0.78, '#78858f'); body.addColorStop(1, '#454f5c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2e3742'; ctx.lineWidth = 2.8; ctx.stroke();
  // Running band: the polished ring that actually touches the ice.
  ctx.strokeStyle = 'rgba(52,64,78,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, R - 3.4, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, R - 6.4, Math.PI * 0.95, Math.PI * 1.65); ctx.stroke();
  // Granite speckle, seeded per stone so it never shimmers.
  const rng = mulberry32(stone.id * 97 + 13);
  for (let i = 0; i < 22; i++) {
    const a = rng() * 7, r = rng() * (R - 4);
    ctx.fillStyle = rng() < 0.4 ? 'rgba(240,244,248,0.75)' : 'rgba(58,72,88,0.55)';
    ctx.beginPath();
    ctx.arc(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 0.9 + rng() * 1.5, 0, 7);
    ctx.fill();
  }
  // Chips: a flake torn off the running band — orange notch on the rim
  // with white crack veins branching inward, bigger with every chip.
  if (stone.chips) {
    const crng = mulberry32(stone.id * 31 + 7);
    for (let c = 0; c < stone.chips; c++) {
      const a0 = crng() * Math.PI * 2;
      const notch = 6.5 + c * 3.2;
      ctx.fillStyle = '#ff7a1a';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(stone.x + Math.cos(a0 - 0.34) * R, stone.y + Math.sin(a0 - 0.34) * R);
      ctx.lineTo(stone.x + Math.cos(a0) * (R - notch), stone.y + Math.sin(a0) * (R - notch));
      ctx.lineTo(stone.x + Math.cos(a0 + 0.34) * R, stone.y + Math.sin(a0 + 0.34) * R);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (const spread of [2.55, 2.95]) {
        ctx.beginPath();
        let px = stone.x + Math.cos(a0) * (R - notch);
        let py = stone.y + Math.sin(a0) * (R - notch);
        ctx.moveTo(px, py);
        for (let k = 0; k < 3; k++) {
          px += Math.cos(a0 + spread) * 5 + (crng() - 0.5) * 4.4;
          py += Math.sin(a0 + spread) * 5 + (crng() - 0.5) * 4.4;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  }
  // Handle: post and grip bar turning with the stone's spin.
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle || 0);
  ctx.fillStyle = 'rgba(40,52,66,0.85)';
  ctx.beginPath(); ctx.ellipse(0, 2.6, R * 0.52, R * 0.34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#78848f';
  ctx.beginPath(); ctx.arc(0, 0, R * 0.30, 0, 7); ctx.fill();
  ctx.strokeStyle = '#46525f'; ctx.lineWidth = 1.8; ctx.stroke();
  const grip = ctx.createLinearGradient(0, -6, 0, 6);
  grip.addColorStop(0, team.light); grip.addColorStop(0.45, team.stone); grip.addColorStop(1, team.dark);
  ctx.fillStyle = grip;
  roundRect(ctx, -R * 0.62, -5.6, R * 1.24, 11.2, 5.6); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, -R * 0.62, -5.6, R * 1.24, 3.6, 1.8); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill();
  ctx.restore();
}

// One sweeper skating beside the stone, jacket filled, broom scrubbing the
// ice ahead of it with spray off the brush head. phase drives the stroke;
// side picks which flank of the stone.
export function drawSweeper(ctx, x, y, teamId, phase, sweeping) {
  const team = TEAMS[teamId] || TEAMS.you;
  const scrub = sweeping ? Math.sin(phase * 26) * 13 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.22, 1.22);
  ctx.fillStyle = 'rgba(10,32,70,0.30)';
  ctx.beginPath(); ctx.ellipse(4, 28, 24, 6.4, 0, 0, 7); ctx.fill();
  // Legs in a skating stride, dark pants and skate boots.
  ctx.strokeStyle = '#16233c'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  line(ctx, 0, 8, -14, 26); line(ctx, 0, 8, 13, 25);
  ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 2.6;
  line(ctx, -19, 28.5, -8, 28.5); line(ctx, 8, 27.5, 19, 27.5);
  // Jacket: a filled torso leaning into the broom, team colours with a
  // white chest stripe.
  ctx.fillStyle = team.stone;
  ctx.beginPath();
  ctx.moveTo(-7, 12); ctx.lineTo(3, -14); ctx.lineTo(15, -11);
  ctx.lineTo(10, 13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(-2.4, -2); ctx.lineTo(12.6, 0.4); ctx.lineTo(11.6, 5.4); ctx.lineTo(-3.4, 3);
  ctx.closePath(); ctx.fill();
  // Head with team cap and brim.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(14, -20, 8.6, 0, 7); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(14, -22, 8.8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(14, -24.4, 13, 3.6);
  // Arms down the broom shaft to the brush head on the ice.
  const brushX = 42 + scrub, brushY = 25;
  ctx.strokeStyle = '#7a4d20'; ctx.lineWidth = 4.6;
  line(ctx, 9, -9, brushX, brushY);
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6.4;
  line(ctx, 10, -11, 25, 3);
  ctx.strokeStyle = team.stone; ctx.lineWidth = 5.4;
  line(ctx, 8, -6, 31, 12);
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(25, 3, 3.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(31, 12, 3.6, 0, 7); ctx.fill();
  // Brush head with bristles and ice spray while sweeping.
  ctx.fillStyle = '#ffd76a';
  roundRect(ctx, brushX - 14, brushY - 4.6, 29, 9.6, 4); ctx.fill();
  ctx.strokeStyle = '#b97e10'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    line(ctx, brushX + i * 6.4, brushY + 5, brushX + i * 6.4 - scrub * 0.45, brushY + 12.5);
  }
  if (sweeping) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const spray = mulberry32(((phase * 40) | 0) + 5);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(brushX - 8 + spray() * 26, brushY + 8 + spray() * 9, 1 + spray() * 1.8, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The glowing brush trail: two polished lanes where the brooms worked,
// layered cyan glow under a white-hot core, fading behind the stone and
// sparkling where the pebble melted.
export function drawBrushTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const passes = [
    [36, 'rgba(18,104,255,', 0.30], [22, 'rgba(56,182,255,', 0.48],
    [11, 'rgba(170,230,255,', 0.78], [4.4, 'rgba(255,255,255,', 0.95],
  ];
  for (const [width, colour, peak] of passes) {
    ctx.lineWidth = width;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 13, ny = (dx / len) * 13;
      ctx.strokeStyle = `${colour}${(peak * (0.16 + 0.84 * (i / trail.length))).toFixed(3)})`;
      line(ctx, a.x - nx, a.y - ny, b.x - nx, b.y - ny);
      line(ctx, a.x + nx, a.y + ny, b.x + nx, b.y + ny);
    }
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 4; i < trail.length; i += 5) {
    const p = trail[i];
    ctx.globalAlpha = 0.35 + 0.6 * (i / trail.length);
    ctx.beginPath(); ctx.arc(p.x + ((i * 37) % 17) - 8, p.y + ((i * 53) % 15) - 7, 1.9, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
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
    ctx.beginPath(); ctx.arc(p.x, p.y, 5.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
  });
  ctx.globalAlpha = 1;
  if (rest && !rest.out) {
    ctx.strokeStyle = colour; ctx.lineWidth = 3.6;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_R + 7, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(rest.x, rest.y, 4, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Caliper measure in world space: steel arms from the button pivot to the
// two stones deciding the count, jaws gripping each stone, rings lit.
// Labels are drawn screen-space by the caller so they stay readable.
export function drawMeasureArms(ctx, stoneA, stoneB) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const stone of [stoneA, stoneB]) {
    if (!stone) continue;
    const team = TEAMS[stone.team] || TEAMS.you;
    ctx.strokeStyle = 'rgba(20,34,56,0.9)'; ctx.lineWidth = 7;
    line(ctx, HOUSE.x, HOUSE.y, stone.x, stone.y);
    ctx.strokeStyle = '#d9e4ef'; ctx.lineWidth = 3.6;
    line(ctx, HOUSE.x, HOUSE.y, stone.x, stone.y);
    // Jaw ticks across the arm at the stone's near edge.
    const ang = Math.atan2(stone.y - HOUSE.y, stone.x - HOUSE.x);
    const jx = stone.x - Math.cos(ang) * STONE_DRAW_R;
    const jy = stone.y - Math.sin(ang) * STONE_DRAW_R;
    ctx.strokeStyle = team.stone; ctx.lineWidth = 5;
    line(ctx, jx - Math.sin(ang) * 13, jy + Math.cos(ang) * 13,
      jx + Math.sin(ang) * 13, jy - Math.cos(ang) * 13);
    ctx.strokeStyle = team.stone; ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_DRAW_R + 6, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Pivot on the button.
  ctx.fillStyle = '#22314d';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 3.2, 0, 7); ctx.fill();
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
