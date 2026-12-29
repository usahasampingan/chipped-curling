// HUD and scoreboard: the championship board across the top (ends, totals,
// hammer, stones in hand), the power/weight meter, shot callouts, and the
// menu / bracket / final panels. Everything is drawn big enough to read at
// thumbnail size: END, hammer and score are the loudest things on screen.
import { TEAMS, VIEW } from './config.js';
import { roundRect } from './renderArena.js';
import { weightName } from './sweepFriction.js';

const FONT = 'system-ui, sans-serif';

export function drawScoreboard(ctx, g) {
  // g: {youName, aiName, endsYou[], endsAi[], end, totalEnds, hammer,
  //     stonesLeftYou, stonesLeftAi, turn, modeLabel, liveLeader, livePoints}
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,40,0.94)';
  roundRect(ctx, 14, 52, VIEW.width - 28, 102, 14); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.5; ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 25px ${FONT}`;
  ctx.fillText(`END ${g.end} / ${g.totalEnds}`, 34, 86);
  ctx.fillStyle = '#9fc3ee';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText(g.modeLabel, 34, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 17px ${FONT}`;
  const live = g.liveLeader
    ? `LYING: ${g.liveLeader === 'you' ? g.youName : g.aiName} +${g.livePoints}`
    : 'HOUSE EMPTY';
  ctx.fillText(live, 34, 140);

  const colX = 408, colW = 44;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 15px ${FONT}`;
  for (let e = 0; e < g.totalEnds; e++) ctx.fillText(String(e + 1), colX + e * colW + colW / 2, 76);
  ctx.fillText('TOTAL', colX + g.totalEnds * colW + 42, 76);
  drawTeamRow(ctx, g.youName, TEAMS.you, g.endsYou, colX, colW, g.totalEnds, 104, g.hammer === 'you', g.turn === 'you');
  drawTeamRow(ctx, g.aiName, TEAMS.ai, g.endsAi, colX, colW, g.totalEnds, 140, g.hammer === 'ai', g.turn === 'ai');

  // Stones in hand as pips on the right.
  const pipX = VIEW.width - 250;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText('STONES LEFT', pipX, 76);
  drawPips(ctx, pipX, 96, g.stonesLeftYou, TEAMS.you.stone);
  drawPips(ctx, pipX, 130, g.stonesLeftAi, TEAMS.ai.stone);
  ctx.restore();
}

function drawTeamRow(ctx, name, team, ends, colX, colW, totalEnds, y, hammer, active) {
  ctx.textAlign = 'left';
  ctx.fillStyle = team.stone;
  ctx.beginPath(); ctx.arc(268, y - 8, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillText(name.slice(0, 12), 286, y);
  if (active) { ctx.fillStyle = '#ffd76a'; ctx.fillText('▶', 248, y); }
  ctx.textAlign = 'center';
  ctx.font = `900 24px ${FONT}`;
  let total = 0;
  for (let e = 0; e < totalEnds; e++) {
    const v = ends[e];
    if (typeof v === 'number') total += v;
    ctx.fillStyle = v ? '#ffffff' : 'rgba(255,255,255,0.28)';
    ctx.fillText(typeof v === 'number' ? String(v) : '·', colX + e * colW + colW / 2, y);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(String(total), colX + totalEnds * colW + 42, y + 2);
  if (hammer) {
    ctx.font = `900 17px ${FONT}`;
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('🔨 HAMMER', colX + totalEnds * colW + 108, y);
  }
}

function drawPips(ctx, x, y, left, colour) {
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < left ? colour : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x + i * 26, y, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
}

// Power meter with named weight zones, shown while charging a delivery.
export function drawPowerMeter(ctx, power, charging) {
  const x = 70, y = 596, w = 430, h = 30;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,40,0.9)';
  roundRect(ctx, x - 14, y - 40, w + 28, 92, 12); ctx.fill();
  ctx.strokeStyle = charging ? '#ffd76a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4; ctx.stroke();
  const zones = [[185, 245, '#7fb3d5', 'GUARD'], [245, 372, '#9bc53d', 'DRAW'], [372, 470, '#f4b41a', 'HIT'], [470, 585, '#d7263d', 'PEEL']];
  for (const [lo, hi, colour, label] of zones) {
    const zx = x + ((lo - 185) / 400) * w, zw = ((hi - lo) / 400) * w;
    ctx.fillStyle = colour; ctx.globalAlpha = 0.75;
    ctx.fillRect(zx, y, zw, h);
    ctx.globalAlpha = 1; ctx.fillStyle = '#0a1e42';
    ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(label, zx + zw / 2, y + 20);
  }
  const px = x + ((power - 185) / 400) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px, y - 12); ctx.lineTo(px - 9, y - 26); ctx.lineTo(px + 9, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2.4, y - 8, 4.8, h + 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 21px ${FONT}`;
  ctx.fillText(weightName(power), x, y - 14 + 2);
  ctx.restore();
}

export function drawCallout(ctx, text, sub = '') {
  if (!text) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${FONT}`;
  const w = ctx.measureText(text).width + 70;
  ctx.fillStyle = 'rgba(5,16,40,0.88)';
  roundRect(ctx, VIEW.width / 2 - w / 2, 196, w, sub ? 104 : 78, 16); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, VIEW.width / 2, 252);
  if (sub) {
    ctx.fillStyle = '#ffd76a'; ctx.font = `800 21px ${FONT}`;
    ctx.fillText(sub, VIEW.width / 2, 286);
  }
  ctx.restore();
}

export function drawPromptBar(ctx, text) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,40,0.9)';
  roundRect(ctx, VIEW.width / 2 - 430, 690, 860, 27, 9); ctx.fill();
  ctx.fillStyle = '#eaf3ff';
  ctx.font = `700 16.5px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 709);
  ctx.restore();
}

export function drawPanel(ctx, title, lines, accent = '#ffd76a') {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,32,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 780, h = 150 + lines.length * 40;
  const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(7,22,52,0.97)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, y + 66);
  ctx.font = `700 22px ${FONT}`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = ln.startsWith('★') || ln.startsWith('▶') ? '#ffd76a' : '#eaf3ff';
    ctx.fillText(ln, VIEW.width / 2, y + 122 + i * 40);
  });
  ctx.restore();
}

// Tournament bracket board: every tie, your road lit up.
export function drawBracket(ctx, bracket, roundNames) {
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0a1e42'); bg.addColorStop(1, '#081633');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText('🏆 CHIPPED CHAMPIONSHIP', VIEW.width / 2, 92);
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText(bracket.champion ? 'CHAMPION DECIDED' : bracket.eliminated ? 'YOU ARE OUT — THE BRACKET PLAYS ON' : `YOUR ROAD: ${roundNames[bracket.round]} NEXT`, VIEW.width / 2, 126);
  const colW = 386;
  for (let round = 0; round < 3; round++) {
    const x = 52 + round * colW;
    ctx.fillStyle = '#ffffff'; ctx.font = `900 21px ${FONT}`;
    ctx.fillText(roundNames[round], x + 168, 172);
    const ties = bracket.ties.filter((t) => t.round === round);
    ties.forEach((tie, i) => {
      const y = 196 + i * 118 + round * 58;
      const yours = tie.a.name === 'YOU' || tie.b.name === 'YOU';
      ctx.fillStyle = yours ? 'rgba(215,38,61,0.32)' : 'rgba(255,255,255,0.08)';
      roundRect(ctx, x, y, 336, 96, 14); ctx.fill();
      ctx.strokeStyle = yours ? '#ffd76a' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = yours ? 3 : 1.6; ctx.stroke();
      drawTieSide(ctx, tie.a, tie.scoreA, tie.winner, x, y + 36);
      drawTieSide(ctx, tie.b, tie.scoreB, tie.winner, x, y + 74);
    });
  }
  ctx.restore();
}
function drawTieSide(ctx, skip, score, winner, x, y) {
  ctx.textAlign = 'left';
  ctx.fillStyle = winner && winner.name === skip.name ? '#ffd76a' : '#eaf3ff';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(`${skip.name} (${skip.country})`, x + 20, y);
  ctx.textAlign = 'right';
  ctx.font = `900 26px ${FONT}`;
  ctx.fillText(score === null ? '–' : String(score), x + 312, y);
}

// The stone rack: your eight stones with their chips, the selected one lit.
// This is the CHIPPED decision made visible — spend a chipped stone or save
// a clean one for the hammer.
export function drawStoneRack(ctx, rack, selectedSlot, label) {
  const x = 548, y = 556, w = 486, h = 86;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,40,0.92)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 16px ${FONT}`;
  ctx.fillText(label, x + 16, y + 24);
  rack.forEach((s, i) => {
    const cx = x + 42 + i * 56, cy = y + 56;
    ctx.globalAlpha = s.usedThisEnd ? 0.48 : 1;
    const body = ctx.createRadialGradient(cx - 5, cy - 6, 3, cx, cy, 19);
    body.addColorStop(0, '#f4f6f8'); body.addColorStop(1, '#77828e');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = i === selectedSlot && !s.usedThisEnd ? '#ffd76a' : '#4c5866';
    ctx.lineWidth = i === selectedSlot && !s.usedThisEnd ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = '#d7263d';
    roundRect(ctx, cx - 10, cy - 4, 20, 8, 4); ctx.fill();
    if (s.chips) {
      for (let c = 0; c < s.chips; c++) {
        const a = -0.7 + c * 1.15;
        const notch = 5 + c * 2.6;
        ctx.fillStyle = '#ff7a1a';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.34) * 19, cy + Math.sin(a - 0.34) * 19);
        ctx.lineTo(cx + Math.cos(a) * (19 - notch), cy + Math.sin(a) * (19 - notch));
        ctx.lineTo(cx + Math.cos(a + 0.34) * 19, cy + Math.sin(a + 0.34) * 19);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (19 - notch), cy + Math.sin(a) * (19 - notch));
        ctx.lineTo(cx + Math.cos(a) * 6 + 3, cy + Math.sin(a) * 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff'; ctx.font = `900 13px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText(`×${s.chips}`, cx + 15, cy - 13);
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}

// Blank-or-take decision card: both hammer futures, projected.
export function drawDecisionCard(ctx, decision, highlight = 'blank') {
  if (!decision) return;
  const y = 488, w = 340, h = 60;
  ctx.save();
  [['blank', 70], ['take', 870]].forEach(([key, x]) => {
    const d = decision[key];
    const lit = highlight === key;
    ctx.fillStyle = lit ? 'rgba(215,38,61,0.94)' : 'rgba(5,16,40,0.92)';
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = lit ? '#ffd76a' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = lit ? 3.6 : 1.8; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.font = `900 20px ${FONT}`;
    ctx.fillText(d.label, x + w / 2, y + 27);
    ctx.fillStyle = lit ? '#ffe9a8' : '#9fc3ee'; ctx.font = `700 14.5px ${FONT}`;
    ctx.fillText(d.projected, x + w / 2, y + 49);
  });
  ctx.restore();
}
