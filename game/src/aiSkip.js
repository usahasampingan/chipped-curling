// The AI skip reads the house like a skip should: protect a lead with a
// guard, take out shot stone when it can, draw to the button when the house
// is open, and chase with the hammer. Skill level sets aim/power error and
// how often it sees the right call at all.
import { CENTRE_Y, HACK_X, HOUSE, WEIGHTS, clamp } from './config.js';
import { houseScoring, inHouse, stoneDistance } from './houseScoring.js';
import { powerForDistance } from './sweepFriction.js';

function gauss(rng) {
  let u = 0, v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Decide a delivery. Returns {angle, power, spin, call} from the hack.
export function aiSkipPlan({ stones, level, stonesLeft, hammer, rng }) {
  const score = houseScoring(stones);
  const mine = stones.filter((s) => !s.out && s.team === 'ai');
  const theirs = stones.filter((s) => !s.out && s.team === 'you');
  const myGuards = mine.filter((s) => s.x < HOUSE.x - HOUSE.r12 && Math.abs(s.y - CENTRE_Y) < 90);
  const late = stonesLeft <= 2;
  let target = { x: HOUSE.x, y: CENTRE_Y };
  let power = WEIGHTS.draw;
  let call = 'DRAW TO THE BUTTON';

  const theirShot = score.shot && score.shot.team === 'you' ? score.shot : null;
  const seesTakeout = rng() < level.takeoutSense;
  if (theirShot && seesTakeout && (late || stoneDistance(theirShot) < HOUSE.r8 || score.points >= 2)) {
    target = { x: theirShot.x, y: theirShot.y };
    power = WEIGHTS.hit;
    call = score.points >= 2 ? 'DOUBLE OR NOTHING' : 'TAKEOUT ON SHOT';
  } else if (score.leader === 'ai' && myGuards.length === 0 && !late && rng() < level.guardSense) {
    target = { x: HOUSE.x - HOUSE.r12 - 70, y: CENTRE_Y + (score.shot.y > CENTRE_Y ? 26 : -26) };
    power = powerForDistance(target.x - HACK_X);
    call = 'GUARD THE SHOT';
  } else if (score.leader === 'you' && theirs.length > 0 && rng() < level.takeoutSense * 0.8) {
    // Freeze or tap their counting stone back.
    const t = theirs.filter(inHouse).sort((a, b) => stoneDistance(a) - stoneDistance(b))[0];
    if (t) { target = { x: t.x - 40, y: t.y }; power = WEIGHTS.draw + 26; call = 'FREEZE ON SHOT'; }
  } else if (hammer && late && score.leader !== 'ai') {
    target = { x: HOUSE.x - 14, y: CENTRE_Y + (rng() < 0.5 ? -30 : 30) };
    power = WEIGHTS.draw - 4;
    call = 'HAMMER DRAW FOR TWO';
  } else if (mine.length === 0 && theirs.length === 0 && rng() < level.guardSense) {
    target = { x: HOUSE.x - HOUSE.r12 - 60, y: CENTRE_Y };
    power = powerForDistance(target.x - HACK_X);
    call = 'CENTRE GUARD';
  } else {
    // Draw around whatever is sitting in front.
    const blockers = stones.filter((s) => !s.out && s.x > HOUSE.x - HOUSE.r12 - 190 && s.x < HOUSE.x);
    const side = blockers.length && blockers[0].y > CENTRE_Y ? -1 : 1;
    target = { x: HOUSE.x - 8, y: CENTRE_Y + side * 34 };
    power = WEIGHTS.draw;
    call = 'DRAW AROUND THE GUARD';
  }

  const spin = target.y >= CENTRE_Y ? 1 : -1;
  // Aim off-line so the curl brings the stone back onto the target.
  const aimY = target.y - spin * 58;
  const angle = Math.atan2(aimY - CENTRE_Y, target.x - HACK_X);
  const errAngle = gauss(rng) * level.aimSigma / 920;
  const errPower = 1 + gauss(rng) * level.powerSigma;
  return {
    angle: angle + errAngle,
    power: clamp(power * errPower, 190, 580),
    spin,
    call,
    target,
  };
}

// The AI sweepers work when the stone looks light for its call.
export function aiShouldSweep(stone, plan) {
  if (!stone || stone.out) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  const remaining = Math.max(0, plan.target.x - stone.x);
  const needed = powerForDistance(remaining, true);
  return speed > 40 && speed < needed * 1.04 && stone.x > 420;
}
