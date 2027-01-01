// CHIPPED verification: physics, house scoring, the chip mechanic,
// free-guard rule, blank-or-take, AI skip, bracket and challenge judges.
// Run: node verify.mjs  (exit 0 = all checks pass)
import { CENTRE_Y, HACK_X, HOG_FAR_X, HOUSE, WEIGHTS, mulberry32 } from './game/src/config.js';
import { anyMoving, makeStone, predictPath, stepStones } from './game/src/stoneCollision.js';
import { houseScoring, scoreEnd } from './game/src/houseScoring.js';
import { aiSkipPlan } from './game/src/aiSkip.js';
import { AI_LEVELS } from './game/src/config.js';
import { advanceBracket, newTournamentBracket, yourOpponent } from './game/src/tournamentBracket.js';
import { CHALLENGE_SHOTS } from './game/src/challengeShots.js';
import { blankOrTake, chipForTakeout, chipLabel, curlMultiplier, isFreeGuard, newStoneRack } from './game/src/chippedStones.js';
import { stoppingDistance } from './game/src/sweepFriction.js';
import { activeShotCall, SHOT_CALLS } from './game/src/shotCallStrip.js';
import { houseZoomLayout } from './game/src/houseZoomInset.js';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
function simulate(stones, sweepingId = null) {
  for (let t = 0; t < 14 && anyMoving(stones); t += 1 / 60) stepStones(stones, 1 / 60, sweepingId);
  return stones;
}
function throwStone(team, power, angle = -0.062, spin = 1, chips = 0) {
  const s = makeStone(team, HACK_X, CENTRE_Y);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.spin = spin; s.chips = chips; s.thrown = true;
  return s;
}

// 1. Draw weight dies in the house; guard weight stops in the guard zone.
{
  const draw = simulate([throwStone('you', WEIGHTS.draw)])[0];
  check('draw weight reaches the house', Math.hypot(draw.x - HOUSE.x, draw.y - HOUSE.y) < HOUSE.r12,
    `rest ${draw.x.toFixed(0)},${draw.y.toFixed(0)}`);
  const guard = simulate([throwStone('you', WEIGHTS.guard, -0.04)])[0];
  check('guard weight dies inside the free-guard zone', guard.x > 792 && guard.x < HOUSE.x - HOUSE.r12,
    `rest x=${guard.x.toFixed(0)}`);
}
// 2. Sweeping carries a light stone farther.
{
  const plain = simulate([throwStone('you', 300)])[0];
  const sweptStone = throwStone('you', 300);
  simulate([sweptStone], sweptStone.id);
  check('sweeping extends the slide', sweptStone.x > plain.x + 60,
    `plain ${plain.x.toFixed(0)} swept ${sweptStone.x.toFixed(0)}`);
  check('stoppingDistance grows when swept', stoppingDistance(300, true) > stoppingDistance(300));
}
// 3. CHIPPED: a chipped stone curls measurably harder (+18% per chip).
{
  const clean = simulate([throwStone('you', WEIGHTS.draw, -0.062, 1, 0)])[0];
  const chipped = simulate([throwStone('you', WEIGHTS.draw, -0.062, 1, 2)])[0];
  check('chipped ×2 hooks farther sideways', chipped.y > clean.y + 14,
    `clean y=${clean.y.toFixed(0)} chipped y=${chipped.y.toFixed(0)}`);
  check('curl multiplier is +18%/chip', Math.abs(curlMultiplier(2) - 1.36) < 1e-9);
  check('chip label reads CURL +36%', chipLabel(2).includes('CURL +36%'));
  const rack = newStoneRack();
  check('takeout chips the thrower', chipForTakeout(rack[0], 1) === 1 && rack[0].chips === 1);
  check('double takeout chips twice, capped at 3',
    chipForTakeout(rack[0], 5) === 2 && rack[0].chips === 3);
}
// 4. Takeout physics: hit stone leaves, thrower stays near the house.
{
  const target = makeStone('ai', HOUSE.x, CENTRE_Y); target.thrown = true;
  const thrower = throwStone('you', WEIGHTS.hit, 0, 1);
  simulate([target, thrower]);
  check('takeout removes the target', target.out || Math.hypot(target.x - HOUSE.x, target.y - CENTRE_Y) > HOUSE.r12,
    `target ${target.x.toFixed(0)},${target.y.toFixed(0)} out=${target.out}`);
}
// 5. House scoring, hammer, blank end, measured scoring.
{
  const stones = [
    Object.assign(makeStone('you', HOUSE.x - 10, CENTRE_Y), { thrown: true }),
    Object.assign(makeStone('you', HOUSE.x + 40, CENTRE_Y), { thrown: true }),
    Object.assign(makeStone('ai', HOUSE.x + 80, CENTRE_Y), { thrown: true }),
  ];
  const s = houseScoring(stones);
  check('lying two scores two', s.leader === 'you' && s.points === 2);
  check('hammer passes to the team that did not score', scoreEnd(stones, 'you').nextHammer === 'ai');
  check('blank end keeps the hammer', scoreEnd([], 'you').nextHammer === 'you');
  const tight = [
    Object.assign(makeStone('you', HOUSE.x - 20, CENTRE_Y), { thrown: true }),
    Object.assign(makeStone('ai', HOUSE.x + 24, CENTRE_Y), { thrown: true }),
  ];
  check('close count is measured by caliper', houseScoring(tight).measured === true);
}
// 6. Free-guard zone and blank-or-take decision.
{
  const guard = Object.assign(makeStone('ai', HOUSE.x - HOUSE.r12 - 90, CENTRE_Y), { thrown: true });
  check('early centre guard is protected', isFreeGuard(guard, 3) === true);
  check('protection ends after five deliveries', isFreeGuard(guard, 6) === false);
  const decision = blankOrTake({
    hammer: true, leader: 'you', points: 1, stonesLeft: 1,
    end: 7, totalEnds: 8, scoreYou: 5, scoreAi: 4,
  });
  check('blank-or-take card appears lying one with hammer',
    !!decision && decision.blank.label.includes('KEEP HAMMER'));
  check('no card without the hammer', blankOrTake({
    hammer: false, leader: 'you', points: 1, stonesLeft: 1,
    end: 7, totalEnds: 8, scoreYou: 5, scoreAi: 4,
  }) === null);
}
// 7. AI skip plans legal deliveries at all three levels; bracket advances.
{
  const rng = mulberry32(99);
  for (const level of AI_LEVELS) {
    const plan = aiSkipPlan({ stones: [], level, stonesLeft: 8, hammer: false, rng });
    check(`AI ${level.label} plans a legal delivery`,
      plan.power >= 185 && plan.power <= 585 && Math.abs(plan.angle) < 0.45, JSON.stringify(plan));
  }
  const bracket = newTournamentBracket(11);
  check('bracket opens vs a club skip', yourOpponent(bracket).level === 0);
  advanceBracket(bracket, 6, 3);
  check('winning the quarter-final builds the semi', bracket.round === 1 && !!yourOpponent(bracket));
}
// 8. Challenge judges award stars for the textbook result.
{
  const button = [Object.assign(makeStone('you', HOUSE.x, CENTRE_Y), { thrown: true })];
  check('button draw earns 3 stars', CHALLENGE_SHOTS[0].judge(button) === 3);
  const cleared = [
    Object.assign(makeStone('ai', 1400, CENTRE_Y), { thrown: true, out: true }),
    Object.assign(makeStone('you', HOUSE.x, CENTRE_Y), { thrown: true }),
  ];
  check('takeout-and-stay earns 3 stars', CHALLENGE_SHOTS[1].judge(cleared) === 3);
  check('six challenge shots defined', CHALLENGE_SHOTS.length === 6);
}
// 9. Aim prediction agrees with the real slide (same physics, incl. chips).
{
  const pred = predictPath(HACK_X, CENTRE_Y, -0.062, WEIGHTS.draw, 1, [], 9, 2);
  const real = simulate([throwStone('you', WEIGHTS.draw, -0.062, 1, 2)])[0];
  check('predicted rest matches simulated rest',
    Math.hypot(pred.rest.x - real.x, pred.rest.y - real.y) < 6,
    `pred ${pred.rest.x.toFixed(0)},${pred.rest.y.toFixed(0)} real ${real.x.toFixed(0)},${real.y.toFixed(0)}`);
}

check('guard preset crosses the far hog line', WEIGHTS.guard > 280 && HOG_FAR_X === 792);
check('blank-or-take grammar: 1 end to play', (() => {
  const d = blankOrTake({ hammer: true, leader: 'you', points: 1, stonesLeft: 1, end: 7, totalEnds: 8, scoreYou: 5, scoreAi: 4 });
  return d.blank.projected.includes('1 end to play');
})());

// 10. Broadcast dual view: shot-call strip mapping and house-zoom plot
// agree with the weights and physics coordinates they display.
{
  check('shot-call strip lights sweep while sweeping, draw weight on draw',
    SHOT_CALLS.length === 5
    && activeShotCall({ phase: 'sliding', sweeping: true }) === 'sweep'
    && activeShotCall({ phase: 'aim', power: WEIGHTS.draw }) === 'draw'
    && activeShotCall({ phase: 'aim', power: WEIGHTS.peel }) === 'peel');
  const stones = [
    Object.assign(makeStone('you', HOUSE.x, CENTRE_Y), { thrown: true }),
    Object.assign(makeStone('ai', HOUSE.x + 300, CENTRE_Y), { thrown: true }),
  ];
  const layout = houseZoomLayout(stones, { x: 1002, y: 414, w: 260, h: 190 });
  check('house-zoom inset plots button stone at centre, guard outside ring',
    Math.abs(layout.plotted[0].x - layout.cx) < 0.01
    && layout.plotted[0].inHouse === true
    && layout.plotted[1].inHouse === false
    && layout.ringR > 55);
}

console.log(`\nCHIPPED verify: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
