// HUD and scoreboard: the championship board across the top (ends, totals,
// hammer, stones in hand), the skip's side panel while a stone slides
// (blank-or-take futures, weight/curl/sweep meters, the persistent chip
// rack), challenge and final panels, the bracket board with a mini sheet,
// and shot callouts. Everything is drawn big enough to read at thumbnail
// size: END, hammer, score and the chip labels are the loudest things on
// screen.
import { TEAMS, VIEW } from './config.js';
import { roundRect } from './renderArena.js';
import { weightName } from './sweepFriction.js';

const FONT = 'system-ui, sans-serif';
const PANEL_BG = 'rgba(5,16,40,0.94)';

function panel(ctx, x, y, w, h, accent = '#ffd76a') {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(10,30,70,0.96)');
  grad.addColorStop(1, 'rgba(4,14,38,0.96)');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2.6; ctx.stroke();
}
function meter(ctx, x, y, w, label, value, frac, colour) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = `900 16px ${FONT}`;
  ctx.fillText(value, x + w, y);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y + 7, w, 10, 5); ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, x, y + 7, Math.max(12, w * Math.min(1, Math.max(0, frac))), 10, 5); ctx.fill();
}

export function drawScoreboard(ctx, g) {
  // g: {youName, aiName, endsYou[], endsAi[], end, totalEnds, hammer,
  //     stonesLeftYou, stonesLeftAi, turn, modeLabel, liveLeader, livePoints}
  ctx.save();
  panel(ctx, 14, 12, VIEW.width - 28, 98);
  ctx.fillStyle = TEAMS.you.stone;
  ctx.fillRect(14, 12, 7, 98);
  ctx.fillStyle = TEAMS.ai.stone;
  ctx.fillRect(VIEW.width - 21, 12, 7, 98);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText(`END ${g.end} / ${g.totalEnds}`, 36, 48);
  ctx.fillStyle = '#9fc3ee';
  ctx.font = `700 15.5px ${FONT}`;
  ctx.fillText(g.modeLabel, 36, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 17px ${FONT}`;
  const live = g.liveLeader
    ? `LYING: ${g.liveLeader === 'you' ? g.youName : g.aiName} +${g.livePoints}`
    : 'HOUSE EMPTY';
  ctx.fillText(live, 36, 98);

  const colX = 408, colW = 44;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 15px ${FONT}`;
  for (let e = 0; e < g.totalEnds; e++) ctx.fillText(String(e + 1), colX + e * colW + colW / 2, 36);
  ctx.fillText('TOTAL', colX + g.totalEnds * colW + 42, 36);
  drawTeamRow(ctx, g.youName, TEAMS.you, g.endsYou, colX, colW, g.totalEnds, 66, g.hammer === 'you', g.turn === 'you');
  drawTeamRow(ctx, g.aiName, TEAMS.ai, g.endsAi, colX, colW, g.totalEnds, 100, g.hammer === 'ai', g.turn === 'ai');

  // Stones in hand as pips on the right.
  const pipX = VIEW.width - 250;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText('STONES LEFT', pipX, 36);
  drawPips(ctx, pipX, 58, g.stonesLeftYou, TEAMS.you.stone);
  drawPips(ctx, pipX, 92, g.stonesLeftAi, TEAMS.ai.stone);
  ctx.restore();
}

function drawTeamRow(ctx, name, team, ends, colX, colW, totalEnds, y, hammer, active) {
  ctx.textAlign = 'left';
  const dot = ctx.createRadialGradient(264, y - 12, 2, 268, y - 8, 11);
  dot.addColorStop(0, team.light); dot.addColorStop(1, team.dark);
  ctx.fillStyle = dot;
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
export function drawPowerMeter(ctx, power, charging, pos = null) {
  const x = pos ? pos.x : 70, y = pos ? pos.y : 596;
  const w = pos && pos.w ? pos.w : 430, h = 30;
  ctx.save();
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, x - 14, y - 40, w + 28, 92, 12); ctx.fill();
  ctx.strokeStyle = charging ? '#ffd76a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4; ctx.stroke();
  const zones = [[185, 245, '#7fb3d5', 'GUARD'], [245, 372, '#9bc53d', 'DRAW'], [372, 470, '#f4b41a', 'HIT'], [470, 585, '#d7263d', 'PEEL']];
  for (const [lo, hi, colour, label] of zones) {
    const zx = x + ((lo - 185) / 400) * w, zw = ((hi - lo) / 400) * w;
    ctx.fillStyle = colour; ctx.globalAlpha = 0.8;
    ctx.fillRect(zx, y, zw, h);
    ctx.globalAlpha = 1; ctx.fillStyle = '#0a1e42';
    ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center';
    if (zw > 44) ctx.fillText(label, zx + zw / 2, y + 20);
  }
  const px = x + ((power - 185) / 400) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px, y - 12); ctx.lineTo(px - 9, y - 26); ctx.lineTo(px + 9, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2.4, y - 8, 4.8, h + 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 21px ${FONT}`;
  ctx.fillText(weightName(power), x, y - 12);
  ctx.restore();
}

export function drawCallout(ctx, text, sub = '') {
  if (!text) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${FONT}`;
  const w = ctx.measureText(text).width + 70;
  ctx.fillStyle = 'rgba(5,16,40,0.9)';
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
  ctx.font = `700 16.5px ${FONT}`;
  const w = Math.min(1190, ctx.measureText(text).width + 56);
  ctx.fillStyle = 'rgba(5,16,40,0.92)';
  roundRect(ctx, VIEW.width / 2 - w / 2, 690, w, 27, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#eaf3ff';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 709);
  ctx.restore();
}

export function drawPanel(ctx, title, lines, accent = '#ffd76a') {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,32,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 780, h = 150 + lines.length * 40;
  const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, accent);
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

// Tournament bracket board: every tie big enough to read, connector lines
// to the next round, and a mini sheet strip along the bottom so the frame
// still shows ice, house and stones — not just a menu.
export function drawBracket(ctx, bracket, roundNames, nextLabel = '') {
  ctx.save();
  // Translucent night overlay: the Bob crowd banks stay visible around
  // and between the cards instead of a flat menu void.
  ctx.fillStyle = 'rgba(5,15,40,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText('🏆 CHIPPED CHAMPIONSHIP', VIEW.width / 2, 66);
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 22px ${FONT}`;
  ctx.fillText(bracket.champion ? 'CHAMPION DECIDED' : bracket.eliminated ? 'YOU ARE OUT — THE BRACKET PLAYS ON' : `YOUR ROAD: ${roundNames[bracket.round]} NEXT · 4 ENDS A TIE · CHIPS CARRY OVER`, VIEW.width / 2, 100);
  const colW = 392, cardW = 344, cardH = 92;
  // Connector elbows between rounds.
  ctx.strokeStyle = 'rgba(159,195,238,0.45)'; ctx.lineWidth = 3;
  for (let round = 0; round < 2; round++) {
    const x0 = 46 + round * colW + cardW, x1 = 46 + (round + 1) * colW;
    const tiesHere = bracket.ties.filter((t) => t.round === round).length;
    for (let i = 0; i < tiesHere; i++) {
      const y0 = 146 + i * 104 + round * 52 + cardH / 2;
      const y1 = 146 + ((i / 2) | 0) * 104 + (round + 1) * 52 + cardH / 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo((x0 + x1) / 2, y0);
      ctx.lineTo((x0 + x1) / 2, y1);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }
  for (let round = 0; round < 3; round++) {
    const x = 46 + round * colW;
    ctx.fillStyle = '#ffffff'; ctx.font = `900 25px ${FONT}`;
    ctx.fillText(roundNames[round], x + cardW / 2, 132);
    const ties = bracket.ties.filter((t) => t.round === round);
    ties.forEach((tie, i) => {
      const y = 146 + i * 104 + round * 52;
      const yours = tie.a.name === 'YOU' || tie.b.name === 'YOU';
      ctx.fillStyle = yours ? 'rgba(150,18,40,0.88)' : 'rgba(7,22,52,0.88)';
      roundRect(ctx, x, y, cardW, cardH, 14); ctx.fill();
      ctx.strokeStyle = yours ? '#ffd76a' : 'rgba(255,255,255,0.32)';
      ctx.lineWidth = yours ? 3.4 : 1.8; ctx.stroke();
      if (yours && !tie.winner) {
        ctx.fillStyle = '#ffd76a'; ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'right';
        ctx.fillText('▶ YOUR TIE', x + cardW - 16, y + 24);
        ctx.textAlign = 'center';
      }
      drawTieSide(ctx, tie.a, tie.scoreA, tie.winner, x, y + 40, cardW);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x + 16, y + 50); ctx.lineTo(x + cardW - 16, y + 50); ctx.stroke();
      drawTieSide(ctx, tie.b, tie.scoreB, tie.winner, x, y + 82, cardW);
    });
  }
  if (nextLabel) {
    ctx.font = `900 24px ${FONT}`;
    const tw = ctx.measureText(nextLabel).width + 56;
    ctx.fillStyle = 'rgba(5,16,40,0.94)';
    roundRect(ctx, VIEW.width / 2 - tw / 2, 574, tw, 48, 14); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'center';
    ctx.fillText(nextLabel, VIEW.width / 2, 606);
  }
  ctx.restore();
}
function drawTieSide(ctx, skip, score, winner, x, y, cardW) {
  const won = winner && winner.name === skip.name;
  ctx.textAlign = 'left';
  ctx.fillStyle = won ? '#ffd76a' : '#eaf3ff';
  ctx.font = `${won ? '900' : '800'} 25px ${FONT}`;
  ctx.fillText(`${won ? '★ ' : ''}${skip.name} (${skip.country})`, x + 20, y);
  ctx.textAlign = 'right';
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText(score === null ? '–' : String(score), x + cardW - 20, y + 2);
}

// One rack stone with its chip notches, shared by rack layouts.
function drawRackStone(ctx, s, cx, cy, r, selected) {
  ctx.save();
  ctx.globalAlpha = s.usedThisEnd ? 0.48 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx + 2, cy + r * 0.72, r * 0.95, r * 0.4, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(cx - 5, cy - 6, 3, cx, cy, r);
  body.addColorStop(0, '#fbfcfd'); body.addColorStop(0.55, '#c3ccd6'); body.addColorStop(1, '#6b7684');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = selected && !s.usedThisEnd ? '#ffd76a' : '#4c5866';
  ctx.lineWidth = selected && !s.usedThisEnd ? 4 : 2;
  ctx.stroke();
  const grip = ctx.createLinearGradient(0, cy - 5, 0, cy + 5);
  grip.addColorStop(0, TEAMS.you.light); grip.addColorStop(1, TEAMS.you.dark);
  ctx.fillStyle = grip;
  roundRect(ctx, cx - r * 0.55, cy - 4.4, r * 1.1, 8.8, 4.4); ctx.fill();
  if (s.chips) {
    for (let c = 0; c < s.chips; c++) {
      const a = -0.7 + c * 1.15;
      const notch = 5 + c * 2.6;
      ctx.fillStyle = '#ff7a1a';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - 0.34) * r, cy + Math.sin(a - 0.34) * r);
      ctx.lineTo(cx + Math.cos(a) * (r - notch), cy + Math.sin(a) * (r - notch));
      ctx.lineTo(cx + Math.cos(a + 0.34) * r, cy + Math.sin(a + 0.34) * r);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - notch), cy + Math.sin(a) * (r - notch));
      ctx.lineTo(cx + Math.cos(a) * 6 + 3, cy + Math.sin(a) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.font = `900 13px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`×${s.chips}`, cx + r - 3, cy - r + 6);
  }
  ctx.restore();
}

// The stone rack: your eight stones with their chips, the selected one lit.
// This is the CHIPPED decision made visible — spend a chipped stone or save
// a clean one for the hammer. layout {x,y,w,cols} reflows it into the side
// panel as two rows of four.
export function drawStoneRack(ctx, rack, selectedSlot, label, layout = null) {
  const x = layout ? layout.x : 548, y = layout ? layout.y : 556;
  const w = layout ? layout.w : 486, cols = layout ? layout.cols : 8;
  const rows = Math.ceil(rack.length / cols);
  const h = layout && layout.h ? layout.h : 44 + rows * 46;
  ctx.save();
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 16px ${FONT}`;
  ctx.fillText(label, x + 16, y + 25);
  const cellW = (w - 24) / cols;
  rack.forEach((s, i) => {
    const cx = x + 12 + cellW * (i % cols) + cellW / 2;
    const cy = y + 58 + Math.floor(i / cols) * 46;
    drawRackStone(ctx, s, cx, cy, 19, i === selectedSlot);
  });
  ctx.restore();
}

// Blank-or-take decision card: both hammer futures, projected. Used while
// aiming on the full sheet; while the stone slides the same call moves
// into the side panel.
export function drawDecisionCard(ctx, decision, highlight = 'blank') {
  if (!decision) return;
  const y = 488, w = 340, h = 60;
  ctx.save();
  [['blank', 70], ['take', 870]].forEach(([key, x]) => {
    const d = decision[key];
    const lit = highlight === key;
    ctx.fillStyle = lit ? 'rgba(215,38,61,0.95)' : PANEL_BG;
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

function decisionStack(ctx, x, y, w, decision, highlight) {
  let cy = y;
  for (const key of ['blank', 'take']) {
    const d = decision[key];
    const lit = highlight === key;
    ctx.fillStyle = lit ? 'rgba(215,38,61,0.96)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, cy, w, 54, 12); ctx.fill();
    ctx.strokeStyle = lit ? '#ffd76a' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = lit ? 3.4 : 1.8; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.font = `900 18px ${FONT}`;
    ctx.fillText(d.label, x + w / 2, cy + 24);
    ctx.fillStyle = lit ? '#ffe9a8' : '#9fc3ee'; ctx.font = `700 13.5px ${FONT}`;
    ctx.fillText(d.projected, x + w / 2, cy + 44);
    cy += 54;
    if (key === 'blank') {
      ctx.fillStyle = '#ffd76a'; ctx.font = `900 13px ${FONT}`;
      ctx.fillText('— OR —', x + w / 2, cy + 15);
      cy += 20;
    }
  }
  return cy;
}

// The skip's side panel while a stone slides and the camera is in the
// house: the blank-or-take call stacked, live weight/curl/sweep meters,
// and the persistent chip rack in two rows.
export function drawSidePanel(ctx, { decision, highlight, rack, selectedSlot, shot }) {
  const x = 18, y = 118, w = 300, h = 486;
  ctx.save();
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 21px ${FONT}`;
  ctx.fillText("SKIP'S CALL", x + 16, y + 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 13.5px ${FONT}`;
  ctx.fillText(shot.call || '', x + w - 16, y + 30);
  let cy = y + 42;
  if (decision) {
    cy = decisionStack(ctx, x + 16, cy, w - 32, decision, highlight) + 14;
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.font = `900 19px ${FONT}`;
    ctx.fillText(shot.headline || 'STONE RUNNING', x + w / 2, cy + 34);
    ctx.fillStyle = '#9fc3ee'; ctx.font = `700 15px ${FONT}`;
    ctx.fillText(shot.sub || '', x + w / 2, cy + 60);
    cy += 140;
  }
  meter(ctx, x + 16, cy + 16, w - 32, 'WEIGHT', shot.weightLabel, shot.weightFrac, '#7fb3d5');
  meter(ctx, x + 16, cy + 54, w - 32, 'CURL', shot.curlLabel, shot.curlFrac, '#ff7a1a');
  meter(ctx, x + 16, cy + 92, w - 32, 'SWEEP', shot.sweepLabel, shot.sweepFrac, '#38b6ff');
  const rackY = y + h - 142;
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 14, rackY - 12); ctx.lineTo(x + w - 14, rackY - 12); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 14.5px ${FONT}`;
  ctx.fillText('YOUR STONES — CHIPS PERSIST', x + 16, rackY + 12);
  ctx.fillStyle = '#9fc3ee'; ctx.font = `800 13px ${FONT}`;
  ctx.fillText('ALL MATCH · SAVE CLEAN FOR HAMMER', x + 16, rackY + 31);
  rack.forEach((s, i) => {
    const cx = x + 42 + (i % 4) * 72;
    const cyy = rackY + 60 + Math.floor(i / 4) * 44;
    drawRackStone(ctx, s, cx, cyy, 18, i === selectedSlot);
  });
  ctx.restore();
}

// Challenge panel: the named situation, its objective, the star card for
// all six shots, and the live weight/turn read-out — the composition that
// separates a challenge frame from a match frame.
export function drawChallengePanel(ctx, { defs, index, results, weightLabel, weightFrac, turnLabel, hint }) {
  const x = 18, y = 118, w = 300, h = 486;
  ctx.save();
  panel(ctx, x, y, w, h, '#c9a7ff');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9a7ff'; ctx.font = `900 15.5px ${FONT}`;
  ctx.fillText(`CHALLENGE SHOTS · ${index + 1} / ${defs.length}`, x + 16, y + 30);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 23px ${FONT}`;
  ctx.fillText(defs[index].name, x + 16, y + 62);
  ctx.fillStyle = '#d9e8fa'; ctx.font = `700 16px ${FONT}`;
  wrapText(ctx, defs[index].objective, x + 16, y + 88, w - 32, 20);
  // Star card: every situation, earned stars lit, this one outlined.
  let cy = y + 140;
  defs.forEach((def, i) => {
    const stars = results[i] || 0;
    if (i === index) {
      ctx.fillStyle = 'rgba(201,167,255,0.18)';
      roundRect(ctx, x + 12, cy - 19, w - 24, 30, 8); ctx.fill();
      ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = i === index ? '#ffffff' : 'rgba(217,232,250,0.75)';
    ctx.font = `${i === index ? '900' : '700'} 15.5px ${FONT}`;
    ctx.fillText(def.name, x + 18, cy + 2);
    ctx.textAlign = 'right';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('●'.repeat(stars) + '○'.repeat(3 - stars), x + w - 18, cy + 2);
    cy += 31;
  });
  const total = results.reduce((a, b) => a + (b || 0), 0);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a'; ctx.font = `900 16px ${FONT}`;
  ctx.fillText(`TOTAL ${total} / 18 STARS`, x + 16, cy + 14);
  meter(ctx, x + 16, cy + 42, w - 32, 'WEIGHT', weightLabel, weightFrac, '#9bc53d');
  meter(ctx, x + 16, cy + 80, w - 32, 'TURN', turnLabel, 0.72, '#c9a7ff');
  ctx.fillStyle = '#9fc3ee'; ctx.font = `700 14.5px ${FONT}`;
  wrapText(ctx, hint, x + 16, y + h - 46, w - 32, 19);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  ctx.textAlign = 'left';
  const words = text.split(' ');
  let lineText = '', cy = y;
  for (const word of words) {
    const trial = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && lineText) {
      ctx.fillText(lineText, x, cy);
      lineText = word; cy += lineH;
    } else lineText = trial;
  }
  if (lineText) ctx.fillText(lineText, x, cy);
  return cy;
}

// Final panel beside the measured house: result, score, match stats, the
// caliper verdict and the replay-ghost legend — the house stays visible
// instead of hiding behind a modal.
export function drawFinalPanel(ctx, { title, scoreLine, lines, verdict, accent = '#ffd76a' }) {
  const x = 18, y = 118, w = 400, h = 486;
  ctx.save();
  panel(ctx, x, y, w, h, accent);
  ctx.textAlign = 'left';
  ctx.fillStyle = accent; ctx.font = `900 46px ${FONT}`;
  ctx.fillText(title, x + 24, y + 62);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 19px ${FONT}`;
  ctx.fillText(scoreLine, x + 24, y + 100);
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 22, y + 118); ctx.lineTo(x + w - 22, y + 118); ctx.stroke();
  ctx.font = `700 19px ${FONT}`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = '#d9e8fa';
    ctx.fillText(ln, x + 24, y + 152 + i * 31);
  });
  const vy = y + h - 128;
  ctx.fillStyle = 'rgba(255,122,26,0.16)';
  roundRect(ctx, x + 18, vy, w - 36, 58, 12); ctx.fill();
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb27a'; ctx.font = `900 15px ${FONT}`;
  ctx.fillText('📐 CALIPER MEASURE', x + w / 2, vy + 24);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 19px ${FONT}`;
  ctx.fillText(verdict, x + w / 2, vy + 48);
  // Replay ghost legend: clean line against the chipped hook.
  const ly = y + h - 42;
  ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
  ctx.strokeStyle = 'rgba(170,185,205,0.95)';
  ctx.beginPath(); ctx.moveTo(x + 24, ly); ctx.lineTo(x + 84, ly); ctx.stroke();
  ctx.strokeStyle = '#ff7a1a';
  ctx.beginPath(); ctx.moveTo(x + 24, ly + 22);
  ctx.quadraticCurveTo(x + 56, ly + 26, x + 84, ly + 16); ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d9e8fa'; ctx.font = `800 15px ${FONT}`;
  ctx.fillText('REPLAY GHOST — CLEAN LINE', x + 96, ly + 5);
  ctx.fillStyle = '#ffb27a';
  ctx.fillText('CHIPPED LINE — THE HOOK', x + 96, ly + 27);
  ctx.restore();
}
