// CHIPPED — every takeout chips the stone that threw it, and a chipped
// stone curls +18% harder per chip: save your clean stones for the hammer.
// A complete curling game: 8-end matches, hammer and blank-or-take calls,
// free-guard rule, measured scoring, three AI skips, a championship
// bracket and six challenge shots. Mouse aims, hold to charge weight,
// release to deliver, hold again to sweep.
import { AI_LEVELS, CENTRE_Y, HACK_X, HOG_FAR_X, HOUSE, ICE, STONES_PER_END, STONE_R, TEAMS, VIEW, WEIGHTS, clamp, mulberry32 } from './config.js';
import { anyMoving, hogged, makeStone, predictPath, stepStones, stoneSpeed } from './stoneCollision.js';
import { describeShot, houseScoring, inHouse, scoreEnd, stoneDistance } from './houseScoring.js';
import { aiShouldSweep, aiSkipPlan } from './aiSkip.js';
import { ROUND_NAMES, advanceBracket, newTournamentBracket, yourOpponent } from './tournamentBracket.js';
import { CHALLENGE_SHOTS, challengeStarsTotal } from './challengeShots.js';
import { blankOrTake, chipForTakeout, chipLabel, cleanestStone, isFreeGuard, mostChippedStone, newStoneRack, rackAvailable } from './chippedStones.js';
import { drawAimGuide, drawArena, drawBrushTrail, drawStone, drawSweeper, IceParticles, roundRect } from './renderArena.js';
import { drawBracket, drawCallout, drawDecisionCard, drawPanel, drawPowerMeter, drawPromptBar, drawScoreboard, drawStoneRack } from './hudScoreboard.js';
import { ShotReplay, ShotStats } from './replayShot.js';
import { RinkSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');
const rng = mulberry32(Number(params.get('seed') || 20261229));
const sound = new RinkSound();
const particles = new IceParticles();
const replay = new ShotReplay();

const G = {
  screen: 'menu', mode: 'quick', level: AI_LEVELS[1],
  stones: [], phase: 'aim', turn: 'you', hammer: 'you',
  end: 1, totalEnds: 8, endsYou: [], endsAi: [],
  thrownYou: 0, thrownAi: 0, delivery: 0,
  rackYou: newStoneRack(), rackAi: newStoneRack(), selectedSlot: 0,
  aimAngle: 0, aimPower: WEIGHTS.draw, spin: 1, charging: false, chargeDir: 1,
  sliding: null, sweeping: false, sweepPhase: 0, trail: [],
  callout: '', calloutSub: '', calloutUntil: 0,
  aiName: 'AI SKIP', aiPlan: null, aiTimer: 0,
  bracket: null, challengeIndex: 0, challengeResults: [],
  stats: new ShotStats(), beforeShot: null, mouse: { x: HOUSE.x, y: CENTRE_Y },
  decisionHighlight: 'blank', speed: 1, frozen: false, buttons: [],
  lastEndNote: '', matchWinner: null,
};
const stonesLeft = (team) => STONES_PER_END - (team === 'you' ? G.thrownYou : G.thrownAi);
const scoreOf = (ends) => ends.reduce((a, b) => a + (b || 0), 0);
function say(text, sub = '', seconds = 2.6) {
  G.callout = text; G.calloutSub = sub;
  G.calloutUntil = performance.now() / 1000 + seconds;
}

// ---------- match flow ----------
function startMatch(mode) {
  G.mode = mode;
  G.totalEnds = mode === 'tournament' ? 4 : 8;
  G.end = 1; G.endsYou = []; G.endsAi = [];
  G.hammer = 'you';
  G.rackYou = newStoneRack(); G.rackAi = newStoneRack();
  G.stats = new ShotStats();
  G.matchWinner = null;
  G.bracketAdvanced = false;
  if (mode === 'tournament') {
    const opp = yourOpponent(G.bracket);
    G.aiName = opp.name;
    G.level = AI_LEVELS[opp.level];
  } else {
    G.aiName = `${G.level.label} SKIP`;
  }
  G.screen = 'play';
  startEnd();
}
function startEnd() {
  G.stones = [];
  G.thrownYou = 0; G.thrownAi = 0; G.delivery = 0;
  for (const s of [...G.rackYou, ...G.rackAi]) s.usedThisEnd = false;
  G.selectedSlot = (cleanestStone(G.rackYou) || G.rackYou[0]).slot;
  G.turn = G.hammer === 'you' ? 'ai' : 'you'; // hammer throws last
  G.phase = 'aim';
  G.trail = [];
  say(`END ${G.end}`, G.hammer === 'you' ? 'YOU HOLD THE HAMMER 🔨' : `${G.aiName} HOLDS THE HAMMER 🔨`, 2);
  maybeAiTurn();
}
function selectedRackStone() {
  const avail = rackAvailable(G.rackYou);
  return avail.find((s) => s.slot === G.selectedSlot) || avail[0] || null;
}
function cycleRackStone() {
  const avail = rackAvailable(G.rackYou);
  if (avail.length < 2) return;
  const i = avail.findIndex((s) => s.slot === G.selectedSlot);
  G.selectedSlot = avail[(i + 1) % avail.length].slot;
}

function deliver(team, angle, power, spin, call) {
  const rack = team === 'you' ? G.rackYou : G.rackAi;
  let rackStone;
  if (team === 'you') rackStone = selectedRackStone();
  else {
    // The AI spends chipped stones on guards/peels, saves clean for draws.
    const wantsClean = power < 380;
    rackStone = wantsClean ? cleanestStone(rack) : mostChippedStone(rack);
  }
  if (!rackStone) return;
  rackStone.usedThisEnd = true;
  G.delivery++;
  const stone = makeStone(team, HACK_X, CENTRE_Y);
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = spin;
  stone.chips = rackStone.chips;
  stone.rackSlot = rackStone.slot;
  stone.delivery = G.delivery;
  stone.thrown = true;
  G.beforeShot = G.stones.map((s) => ({ ...s }));
  G.shotHadHit = false;
  G.stones.push(stone);
  G.sliding = stone;
  G.trail = [];
  G.phase = 'sliding';
  G.sweeping = false;
  replay.begin(call || '');
  if (team === 'you') G.thrownYou++; else G.thrownAi++;
}

function settleShot() {
  const stone = G.sliding;
  G.sliding = null;
  G.sweeping = false;
  sound.sweep(false);
  const team = stone.team;
  const before = G.beforeShot || [];
  // Hogged: never crossed the near hog line.
  if (hogged(stone)) { stone.out = true; say('HOGGED!', 'THE STONE NEVER CROSSED THE HOG LINE'); }
  else if (!stone.out && !G.shotHadHit && stone.x + STONE_R < HOG_FAR_X && G.mode !== 'challenge') {
    stone.out = true;
    say('HOGGED!', 'SHORT OF THE FAR HOG LINE — STONE REMOVED');
  }
  // Free-guard rule: removing a protected guard restores it, costs yours.
  let freeGuardBroken = false;
  if (G.delivery <= 5) {
    for (const prev of before) {
      if (prev.team === team || prev.out) continue;
      const now = G.stones.find((s) => s.id === prev.id);
      if (isFreeGuard(prev, prev.delivery) && now && (now.out || !isFreeGuard(now, prev.delivery))) {
        now.x = prev.x; now.y = prev.y; now.vx = 0; now.vy = 0; now.out = false;
        stone.out = true;
        freeGuardBroken = true;
      }
    }
  }
  if (freeGuardBroken) say('FREE-GUARD RULE!', 'GUARD RESTORED — YOUR STONE COMES OFF', 3.2);
  // CHIPPED: a takeout flakes the thrower.
  const removed = before.filter((s) => s.team !== team && !s.out)
    .filter((s) => { const now = G.stones.find((t) => t.id === s.id); return !now || now.out; }).length;
  const rack = team === 'you' ? G.rackYou : G.rackAi;
  const rackStone = rack[stone.rackSlot];
  const newChips = chipForTakeout(rackStone, removed);
  if (newChips > 0) {
    stone.chips = rackStone.chips;
    particles.burst(stone.x, stone.y, 22, '#ffd76a');
    say('CHIPPED!', `${team === 'you' ? 'YOUR' : G.aiName + "'S"} STONE NOW ${chipLabel(rackStone.chips)}`, 3);
  } else if (!freeGuardBroken && !hogged(stone)) {
    say(describeShot(before, G.stones, team), chipLabel(stone.chips), 2.2);
  }
  if (team === 'you') {
    G.stats.record({
      landedInHouse: inHouse(stone), removed,
      guard: !stone.out && stone.x > 792 && stone.x < HOUSE.x - HOUSE.r12,
      onButton: !stone.out && stoneDistance(stone) <= HOUSE.button + 8,
    });
    if (inHouse(stone)) sound.chime();
  }
  if (G.mode === 'challenge') return settleChallenge();
  // Next delivery or end of the end.
  if (stonesLeft('you') === 0 && stonesLeft('ai') === 0) return finishEnd();
  G.turn = team === 'you' ? 'ai' : 'you';
  G.phase = 'aim';
  if (G.turn === 'you') {
    const clean = cleanestStone(G.rackYou);
    if (clean) G.selectedSlot = clean.slot;
  }
  maybeAiTurn();
}

function finishEnd() {
  const result = scoreEnd(G.stones, G.hammer);
  G.endsYou.push(result.leader === 'you' ? result.points : 0);
  G.endsAi.push(result.leader === 'ai' ? result.points : 0);
  const live = houseScoring(G.stones);
  const measureNote = live.measured ? `MEASURED BY CALIPER — ${live.marginPx.toFixed(0)}px IN IT` : '';
  G.lastEndNote = result.blank
    ? `BLANK END — ${result.nextHammer === 'you' ? 'YOU KEEP' : G.aiName + ' KEEPS'} THE HAMMER`
    : `${result.leader === 'you' ? 'YOU SCORE' : G.aiName + ' SCORES'} ${result.points}`;
  say(G.lastEndNote, measureNote, 3.6);
  G.hammer = result.nextHammer;
  G.phase = 'endDone';
  G.aiTimer = 2.8;
}

function finishMatch() {
  if (G.phase === 'done') return; // once only: never re-advance the bracket
  G.phase = 'done';
  const you = scoreOf(G.endsYou), ai = scoreOf(G.endsAi);
  G.matchWinner = you > ai ? 'you' : ai > you ? 'ai' : 'draw';
  G.screen = 'final';
  if (G.mode === 'tournament' && !G.bracketAdvanced) {
    G.bracketAdvanced = true;
    advanceBracket(G.bracket, you, ai);
  }
}

function maybeAiTurn() {
  if (G.screen !== 'play' || G.mode === 'challenge' || G.turn !== 'ai' || G.phase !== 'aim') return;
  G.aiPlan = aiSkipPlan({
    stones: G.stones, level: G.level, stonesLeft: stonesLeft('ai'),
    hammer: G.hammer === 'ai', rng,
  });
  G.phase = 'aiAim';
  G.aiTimer = 1.15;
  say(`${G.aiName} CALLS:`, G.aiPlan.call, 1.6);
}

// ---------- challenge mode ----------
function startChallenge(index) {
  G.mode = 'challenge';
  G.challengeIndex = index;
  G.screen = 'play';
  G.totalEnds = CHALLENGE_SHOTS.length;
  G.end = index + 1;
  G.endsYou = G.challengeResults.slice();
  G.endsAi = [];
  G.hammer = 'you'; G.turn = 'you';
  G.rackYou = newStoneRack();
  G.selectedSlot = 0;
  G.thrownYou = STONES_PER_END - 1; G.thrownAi = STONES_PER_END;
  G.delivery = 10;
  const def = CHALLENGE_SHOTS[index];
  G.stones = def.stones.map((s) => {
    const stone = makeStone(s.team, s.x, s.y);
    stone.thrown = true;
    return stone;
  });
  G.phase = 'aim';
  say(def.name, def.objective, 3.4);
}
function settleChallenge() {
  const def = CHALLENGE_SHOTS[G.challengeIndex];
  const stars = def.judge(G.stones);
  G.challengeResults[G.challengeIndex] = stars;
  G.phase = 'challengeDone';
  say(stars ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : 'NO STARS — TRY AGAIN',
    `${def.name} · TOTAL ${challengeStarsTotal(G.challengeResults)}/18 STARS`, 4);
}

// ---------- update ----------
let lastT = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  let dt = Math.min(0.05, now - lastT);
  lastT = now;
  if (!G.frozen) update(dt * G.speed, now);
  render(now);
  requestAnimationFrame(frame);
}
function update(dt, now) {
  particles.step(dt);
  if (G.charging && G.phase === 'aim' && G.turn === 'you') {
    G.aimPower += G.chargeDir * dt * 330;
    if (G.aimPower > ICE.maxPower) { G.aimPower = ICE.maxPower; G.chargeDir = -1; }
    if (G.aimPower < ICE.minPower) { G.aimPower = ICE.minPower; G.chargeDir = 1; }
  }
  if (G.phase === 'aiAim') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0 && G.aiPlan) {
      deliver('ai', G.aiPlan.angle, G.aiPlan.power, G.aiPlan.spin, G.aiPlan.call);
    }
  }
  if (G.phase === 'endDone') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) {
      if (G.end >= G.totalEnds && scoreOf(G.endsYou) === scoreOf(G.endsAi)) {
        G.totalEnds++; G.end++;
        startEnd();
        say('EXTRA END!', 'TIED MATCH — NEXT SCORE WINS THE TIE', 3);
      } else if (G.end >= G.totalEnds) finishMatch();
      else { G.end++; startEnd(); }
    }
  }
  if (G.phase === 'sliding' && G.sliding) {
    const stone = G.sliding;
    const aiSweep = stone.team === 'ai' && G.aiPlan && aiShouldSweep(stone, G.aiPlan);
    const sweepingNow = (stone.team === 'you' && G.sweeping) || aiSweep;
    if (sweepingNow) {
      G.sweepPhase += dt;
      G.trail.push({ x: stone.x, y: stone.y });
      if (G.trail.length > 90) G.trail.shift();
      if (stone.team === 'you') G.stats.sweepSeconds += dt;
      sound.sweep(true);
    } else sound.sweep(false);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      stepStones(G.stones, dt / steps, sweepingNow ? stone.id : null, (a, b, impact) => {
        G.shotHadHit = true;
        if (impact > 24) { sound.clack(impact); particles.burst((a.x + b.x) / 2, (a.y + b.y) / 2, 10); }
      });
    }
    replay.record(G.stones, sweepingNow);
    if (!anyMoving(G.stones)) settleShot();
  }
}

// ---------- render ----------
function scoreboardState() {
  const live = houseScoring(G.stones);
  return {
    youName: 'YOU', aiName: G.mode === 'challenge' ? 'CHALLENGE' : G.aiName,
    endsYou: G.endsYou, endsAi: G.endsAi, end: G.end, totalEnds: G.totalEnds,
    hammer: G.hammer, stonesLeftYou: stonesLeft('you'), stonesLeftAi: stonesLeft('ai'),
    turn: G.turn,
    modeLabel: G.mode === 'tournament' ? `CHIPPED CUP · ${ROUND_NAMES[G.bracket ? G.bracket.round : 0]}`
      : G.mode === 'challenge' ? 'CHALLENGE SHOTS · ONE STONE EACH'
      : `QUICK · ${G.level.label} SKIP`,
    liveLeader: live.leader, livePoints: live.points,
  };
}
function currentDecision() {
  const live = houseScoring(G.stones);
  return blankOrTake({
    hammer: G.hammer === 'you' && G.turn === 'you', leader: live.leader,
    points: live.points, stonesLeft: stonesLeft('you'),
    end: G.end, totalEnds: G.totalEnds,
    scoreYou: scoreOf(G.endsYou), scoreAi: scoreOf(G.endsAi),
  });
}
function render(now) {
  G.buttons = [];
  drawArena(ctx, G.frozen ? 0 : now);
  if (G.screen === 'menu') return renderMenu();
  if (G.screen === 'bracket') {
    drawBracket(ctx, G.bracket, ROUND_NAMES);
    const label = G.bracket.champion ? '▶ CHAMPION! PRESS ENTER'
      : G.bracket.eliminated ? '▶ OUT OF THE BRACKET — ENTER FOR MENU'
      : `▶ PLAY ${ROUND_NAMES[G.bracket.round]} vs ${yourOpponent(G.bracket).name} — ENTER`;
    drawPromptBar(ctx, label);
    G.buttons.push({ x: 200, y: 640, w: 880, h: 60, action: bracketAdvance });
    return;
  }
  // Sheet, trail, stones, sweepers.
  drawBrushTrail(ctx, G.trail);
  const replayFrame = replay.playing ? replay.tick(1 / 60) : null;
  const shown = replayFrame ? replayFrame.stones : G.stones.filter((s) => !s.out);
  for (const s of shown) drawStone(ctx, s, !!replayFrame);
  const sliding = G.phase === 'sliding' ? G.sliding : null;
  if (sliding && !sliding.out && stoneSpeed(sliding) > 12) {
    const sweepingNow = G.sweeping || sliding.team === 'ai';
    drawSweeper(ctx, sliding.x + 6, sliding.y - 58, sliding.team, G.sweepPhase, sweepingNow);
    drawSweeper(ctx, sliding.x - 34, sliding.y + 34, sliding.team, G.sweepPhase + 0.4, sweepingNow);
    if (sliding.chips) {
      drawChipTrajectory(ctx, sliding);
      ctx.save();
      ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
      const label = chipLabel(sliding.chips);
      const w = ctx.measureText(label).width + 34;
      ctx.fillStyle = 'rgba(5,16,40,0.92)';
      roundRect(ctx, sliding.x - w / 2, sliding.y - 128, w, 36, 10); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(label, sliding.x, sliding.y - 103);
      ctx.restore();
    }
  }
  particles.draw(ctx);
  drawScoreboard(ctx, scoreboardState());

  if (G.screen === 'final') return renderFinal();

  if (G.phase === 'aim' && G.turn === 'you') {
    const rackStone = selectedRackStone();
    const pred = predictPath(HACK_X, CENTRE_Y, G.aimAngle, G.aimPower, G.spin, G.stones, 9, rackStone ? rackStone.chips : 0);
    drawAimGuide(ctx, pred.points, pred.rest);
    drawStone(ctx, { id: 999, team: 'you', x: HACK_X, y: CENTRE_Y, angle: 0, chips: rackStone ? rackStone.chips : 0 });
    drawPowerMeter(ctx, G.aimPower, G.charging);
    drawStoneRack(ctx, G.rackYou, G.selectedSlot,
      `YOUR STONES — TAB TO PICK · THROWING: ${rackStone ? chipLabel(rackStone.chips) : ''}`);
    const decision = currentDecision();
    if (decision) drawDecisionCard(ctx, decision, G.decisionHighlight);
    drawPromptBar(ctx, G.mode === 'challenge'
      ? `${CHALLENGE_SHOTS[G.challengeIndex].hint}  ·  MOUSE AIM · HOLD+RELEASE THROW · A/D TURN`
      : 'MOUSE AIM · HOLD+RELEASE = WEIGHT · A/D TURN · TAB PICK STONE · THEN HOLD SPACE TO SWEEP');
  } else if (G.phase === 'sliding') {
    drawStoneRack(ctx, G.rackYou, G.selectedSlot, 'YOUR STONES — CHIPS PERSIST ALL MATCH');
    const decision = currentDecision();
    if (decision) drawDecisionCard(ctx, decision, G.decisionHighlight);
    drawPromptBar(ctx, '8 ENDS · 7 RIVAL SKIPS · 6 CHALLENGE SHOTS · FREE-GUARD RULE · CALIPER MEASURE');
  } else if (G.phase === 'challengeDone') {
    drawPromptBar(ctx, 'ENTER = NEXT CHALLENGE · BACKSPACE = RETRY THIS SHOT · ESC = MENU');
  } else {
    drawPromptBar(ctx, 'R REPLAY LAST SHOT · F FAST-FORWARD · M SOUND · ESC MENU');
  }
  if (G.callout && (G.frozen || now < G.calloutUntil)) drawCallout(ctx, G.callout, G.calloutSub);
  if (replay.playing) drawCallout(ctx, '▶ REPLAY', replay.call);
}
// The chip made visible: the stone's real bending line (orange dashes)
// against the straight line a clean stone would have held (grey ghost).
function drawChipTrajectory(ctx, stone) {
  const targetX = HOUSE.x - 12;
  const bendY = CENTRE_Y + 34; // where the hook is taking it: shot stone
  const ghostY = stone.y + (stone.vy / Math.max(1, stone.vx)) * (targetX - stone.x) - 74;
  ctx.save();
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.setLineDash([11, 9]);
  ctx.strokeStyle = 'rgba(90,105,125,0.85)';
  ctx.beginPath(); ctx.moveTo(stone.x, stone.y); ctx.lineTo(targetX, ghostY); ctx.stroke();
  ctx.strokeStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(stone.x, stone.y);
  ctx.quadraticCurveTo(stone.x + (targetX - stone.x) * 0.55, stone.y + 6, targetX, bendY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = (text, x, y, bg, fg) => {
    const w = ctx.measureText(text).width + 22;
    ctx.fillStyle = bg;
    roundRect(ctx, x - w / 2, y - 15, w, 27, 8); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 4);
  };
  label('CLEAN LINE', stone.x + 150, stone.y - 58, 'rgba(70,85,105,0.92)', '#ffffff');
  label(`CHIPPED ×${stone.chips} LINE`, stone.x + 168, stone.y + 66, '#ff7a1a', '#ffffff');
  ctx.restore();
}
function renderMenu() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 118px system-ui, sans-serif';
  ctx.fillText('CHIPPED', VIEW.width / 2, 268);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('EVERY TAKEOUT CHIPS THE STONE THAT THREW IT', VIEW.width / 2, 312);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('A chipped stone curls +18% harder per chip — save your clean stones for the hammer.', VIEW.width / 2, 348);
  const items = [
    ['1 · QUICK MATCH', `8 ends vs the ${G.level.label} skip (L changes level)`, () => startMatch('quick')],
    ['2 · CHAMPIONSHIP', '8-skip bracket · 7 rival skips · 4 ends a tie', () => { G.bracket = newTournamentBracket(11); G.screen = 'bracket'; }],
    ['3 · CHALLENGE SHOTS', '6 named situations · one stone · 18 stars', () => { G.challengeResults = []; startChallenge(0); }],
  ];
  items.forEach(([title, sub, action], i) => {
    const x = 330, y = 392 + i * 82, w = 620, h = 68;
    ctx.fillStyle = 'rgba(7,22,52,0.94)';
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText(title, VIEW.width / 2, y + 32);
    ctx.fillStyle = '#9fc3ee'; ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, y + 56);
    G.buttons.push({ x, y, w, h, action });
  });
  ctx.restore();
  drawPromptBar(ctx, 'MOUSE AIM · HOLD+RELEASE THROW · HOLD TO SWEEP · TAB PICK STONE · BLANK-OR-TAKE HAMMER CALLS');
}
function renderFinal() {
  const you = scoreOf(G.endsYou), ai = scoreOf(G.endsAi);
  const title = G.mode === 'tournament' && G.bracket && G.bracket.champion
    ? '🏆 CHAMPION!' : G.matchWinner === 'you' ? 'YOU WIN!' : G.matchWinner === 'ai' ? `${G.aiName} WINS` : 'TIED MATCH';
  const lines = [
    `FINAL SCORE  YOU ${you} — ${ai} ${G.aiName}`,
    ...G.stats.summary().map(([k, v]) => `${k}: ${v}`),
    `CLEAN STONES LEFT: ${G.rackYou.filter((s) => !s.chips).length}/8 · TOTAL CHIPS: ${G.rackYou.reduce((a, s) => a + s.chips, 0)}`,
    '▶ ENTER — MENU',
  ];
  drawPanel(ctx, title, lines);
}
function bracketAdvance() {
  if (G.bracket.champion || G.bracket.eliminated) { G.screen = 'menu'; return; }
  startMatch('tournament');
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VIEW.width / r.width, y: (e.clientY - r.top) * VIEW.height / r.height };
}
canvas.addEventListener('mousemove', (e) => {
  G.mouse = canvasPos(e);
  if (G.phase === 'aim' && G.turn === 'you') {
    G.aimAngle = clamp(Math.atan2(G.mouse.y - CENTRE_Y, Math.max(60, G.mouse.x - HACK_X)), -0.42, 0.42);
  }
});
canvas.addEventListener('mousedown', (e) => {
  sound.wake();
  const p = canvasPos(e);
  for (const b of G.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.action();
  }
  if (G.screen !== 'play') return;
  if (G.phase === 'aim' && G.turn === 'you') { G.charging = true; G.chargeDir = 1; G.aimPower = ICE.minPower; }
  if (G.phase === 'sliding') G.sweeping = true;
});
window.addEventListener('mouseup', () => {
  if (G.charging && G.phase === 'aim' && G.turn === 'you' && G.screen === 'play') {
    G.charging = false;
    deliver('you', G.aimAngle, G.aimPower, G.spin, '');
  }
  G.sweeping = false;
});
window.addEventListener('keydown', (e) => {
  sound.wake();
  const k = e.key.toLowerCase();
  if (k === 'm') { say(sound.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '', 1.2); return; }
  if (G.screen === 'menu') {
    if (k === '1') startMatch('quick');
    if (k === '2') { G.bracket = newTournamentBracket(11); G.screen = 'bracket'; }
    if (k === '3') { G.challengeResults = []; startChallenge(0); }
    if (k === 'l') {
      const i = AI_LEVELS.indexOf(G.level);
      G.level = AI_LEVELS[(i + 1) % AI_LEVELS.length];
    }
    return;
  }
  if (G.screen === 'bracket' && k === 'enter') return bracketAdvance();
  if (G.screen === 'final' && k === 'enter') {
    G.screen = G.mode === 'tournament' && G.bracket && !G.bracket.champion && !G.bracket.eliminated ? 'bracket' : 'menu';
    return;
  }
  if (k === 'escape') { G.screen = 'menu'; G.phase = 'aim'; return; }
  if (k === 'r' && G.phase !== 'sliding') replay.play();
  if (k === 'f') G.speed = G.speed === 1 ? 2.2 : 1;
  if (G.phase === 'challengeDone') {
    if (k === 'enter') {
      if (G.challengeIndex + 1 < CHALLENGE_SHOTS.length) startChallenge(G.challengeIndex + 1);
      else G.screen = 'menu';
    }
    if (k === 'backspace') startChallenge(G.challengeIndex);
    return;
  }
  if (G.phase !== 'aim' || G.turn !== 'you') {
    if (k === ' ' && G.phase === 'sliding') { G.sweeping = true; e.preventDefault(); }
    return;
  }
  if (k === 'tab') { cycleRackStone(); e.preventDefault(); }
  if (k === 'a' || k === 'q') G.spin = -1;
  if (k === 'd' || k === 'e') G.spin = 1;
  if (k === 'arrowup') G.aimAngle = clamp(G.aimAngle - 0.006, -0.42, 0.42);
  if (k === 'arrowdown') G.aimAngle = clamp(G.aimAngle + 0.006, -0.42, 0.42);
  if (k === '1') { G.aimPower = WEIGHTS.guard; G.aimAngle = -0.045 * G.spin; }
  if (k === '2') { G.aimPower = WEIGHTS.draw; G.aimAngle = -0.062 * G.spin; }
  if (k === '3') {
    const live = houseScoring(G.stones);
    G.aimPower = WEIGHTS.hit;
    if (live.shot && live.shot.team === 'ai') {
      G.aimAngle = Math.atan2(live.shot.y - CENTRE_Y, live.shot.x - HACK_X);
    }
  }
  if (k === 'b') { G.decisionHighlight = 'blank'; G.aimPower = WEIGHTS.peel; }
  if (k === 't') { G.decisionHighlight = 'take'; G.aimPower = WEIGHTS.draw; }
  if (k === ' ') { if (!G.charging) { G.charging = true; G.chargeDir = 1; G.aimPower = ICE.minPower; } e.preventDefault(); }
});
window.addEventListener('keyup', (e) => {
  if (e.key !== ' ') return;
  if (G.charging && G.phase === 'aim' && G.turn === 'you' && G.screen === 'play') {
    G.charging = false;
    deliver('you', G.aimAngle, G.aimPower, G.spin, '');
  }
  G.sweeping = false;
});

// ---------- screenshot scenes (?shot=…) — real game states, frozen ----------
function placeStone(team, x, y, chips = 0) {
  const s = makeStone(team, x, y);
  s.thrown = true; s.chips = chips;
  G.stones.push(s);
  return s;
}
function setupShotScene() {
  G.frozen = true;
  if (shotScene === 'bracket') {
    G.bracket = newTournamentBracket(11);
    advanceBracket(G.bracket, 6, 3); // you won your quarter-final
    G.screen = 'bracket';
    return;
  }
  if (shotScene === 'challenge') {
    G.challengeResults = [3, 2];
    startChallenge(2);
    G.frozen = true;
    G.aimAngle = -0.115; G.aimPower = WEIGHTS.draw; G.spin = 1;
    G.callout = CHALLENGE_SHOTS[2].name;
    G.calloutSub = CHALLENGE_SHOTS[2].objective;
    return;
  }
  // Shared match state: END 7/8, YOU 5 — 4 rival, hammer yours.
  G.screen = 'play'; G.mode = 'quick';
  G.level = AI_LEVELS[2]; G.aiName = 'WORLD SKIP';
  G.totalEnds = 8; G.end = 7;
  G.endsYou = [2, 0, 1, 0, 0, 2]; G.endsAi = [0, 1, 0, 2, 1, 0];
  G.hammer = 'you'; G.turn = 'you';
  G.rackYou = newStoneRack();
  [2, 1, 0, 3, 0, 1, 0, 0].forEach((c, i) => { G.rackYou[i].chips = c; });
  for (let i = 1; i < 8; i++) G.rackYou[i].usedThisEnd = true; // last stone in play
  G.selectedSlot = 0;
  G.thrownYou = 7; G.thrownAi = 7;
  placeStone('ai', HOUSE.x - 196, CENTRE_Y - 34, 1); // centre guard
  placeStone('you', HOUSE.x - 14, CENTRE_Y + 40, 0);
  placeStone('ai', HOUSE.x + 46, CENTRE_Y - 40, 2);
  placeStone('you', HOUSE.x + 92, CENTRE_Y - 66, 1);
  placeStone('ai', HOUSE.x - 58, CENTRE_Y - 72, 0);
  placeStone('you', HOUSE.x - 96, CENTRE_Y + 92, 0);
  if (shotScene === 'final') {
    G.end = 8;
    G.endsYou = [2, 0, 1, 0, 0, 2, 0, 2]; G.endsAi = [0, 1, 0, 2, 1, 0, 1, 0];
    G.thrownYou = 8; G.thrownAi = 8;
    placeStone('you', HOUSE.x - 6, CENTRE_Y - 4, 0);
    placeStone('ai', HOUSE.x + 16, CENTRE_Y + 12, 3);
    G.stats.thrown = 41; G.stats.inHouse = 27; G.stats.takeouts = 9;
    G.stats.guards = 8; G.stats.buttonDraws = 5; G.stats.sweepSeconds = 96;
    G.matchWinner = 'you';
    G.screen = 'final';
    G.callout = '';
    return;
  }
  // Cover: your chipped stone mid-slide, sweepers working, brush trail lit,
  // blank-or-take card up — the whole CHIPPED decision in one frame.
  const sliding = placeStone('you', 726, CENTRE_Y - 52, 2);
  sliding.vx = 210; sliding.vy = 26; sliding.spin = 1; sliding.angle = 0.7;
  G.sliding = sliding;
  G.phase = 'sliding';
  G.sweeping = true;
  G.sweepPhase = 0.32;
  G.trail = Array.from({ length: 56 }, (_, i) => ({
    x: 726 - (55 - i) * 8, y: CENTRE_Y - 52 - (55 - i) * 1.0,
  }));
  G.callout = '';
  G.decisionHighlight = 'blank';
  // Force the decision card visible in the cover state.
  G.endsYou = [2, 0, 1, 0, 0, 2]; G.endsAi = [0, 1, 0, 2, 1, 0];
}
if (shotScene) setupShotScene();
requestAnimationFrame(frame);
