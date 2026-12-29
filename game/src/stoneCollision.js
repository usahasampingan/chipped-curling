// Stone physics: slide, curl, and granite-on-granite collision.
// stepStones() advances every stone one tick; stoneCollision() resolves a
// pair with equal-mass elastic exchange along the line of centres, which is
// what makes takeouts, raises, freezes and double takeouts all fall out of
// the same two lines of maths.
import { BACK_X, HOG_NEAR_X, ICE, SHEET, STONE_R } from './config.js';
import { curlAccel, sweepFriction } from './sweepFriction.js';

let nextStoneId = 1;
export function makeStone(team, x, y) {
  return { id: nextStoneId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, out: false, thrown: false, chips: 0, rackSlot: -1, delivery: 0 };
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) { return stones.some((s) => !s.out && stoneSpeed(s) > ICE.stopSpeed); }

// One physics tick. `sweepingId` is the stone the brooms are working on
// (only the thrown stone can be swept, and only while it runs).
export function stepStones(stones, dt, sweepingId = null, onHit = null) {
  for (const s of stones) {
    if (s.out) continue;
    const speed = stoneSpeed(s);
    if (speed <= 0) continue;
    const sweeping = s.id === sweepingId && speed > 30;
    const ux = s.vx / speed, uy = s.vy / speed;
    // Curl bends perpendicular to travel; spin +1 hooks toward +y.
    const bend = curlAccel(s.spin, speed, sweeping, s.chips);
    s.vx += -uy * bend * dt;
    s.vy += ux * bend * dt;
    const drag = sweepFriction(sweeping) * dt;
    const newSpeed = Math.max(0, speed - drag);
    if (newSpeed < ICE.stopSpeed) { s.vx = 0; s.vy = 0; }
    else { const k = newSpeed / speed; s.vx *= k; s.vy *= k; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    // Out of play: past the back line, or off the side of the sheet.
    if (s.x - STONE_R > BACK_X || s.y < SHEET.y0 - 6 || s.y > SHEET.y1 + 6 || s.x < SHEET.x0 - 30) {
      s.out = true; s.vx = 0; s.vy = 0;
    }
  }
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const hit = stoneCollision(stones[i], stones[j]);
      if (hit && onHit) onHit(stones[i], stones[j], hit);
    }
  }
}

// Equal-mass collision with restitution. Returns impact speed or 0.
export function stoneCollision(a, b) {
  if (a.out || b.out) return 0;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy, min = STONE_R * 2;
  if (d2 >= min * min || d2 === 0) return 0;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
  const overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const closing = rvx * nx + rvy * ny;
  if (closing >= 0) return 0;
  const impulse = (-(1 + ICE.restitution) / 2) * closing;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  // A struck stone picks up a whisper of the thrower's rotation.
  b.spin = a.spin * 0.35;
  return -closing;
}

// A stone that never crossed the near hog line is hogged: removed.
export function hogged(stone) {
  return stone.thrown && !stone.out && stone.x + STONE_R < HOG_NEAR_X;
}

// Simulate a delivery without touching the real stones: the aim guide dots
// and the AI skip both read this predicted path.
export function predictPath(x, y, angle, power, spin, stones, seconds = 9, chips = 0) {
  const ghost = makeStone('ghost', x, y);
  ghost.vx = Math.cos(angle) * power;
  ghost.vy = Math.sin(angle) * power;
  ghost.spin = spin; ghost.thrown = true; ghost.chips = chips;
  const clones = stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0 }));
  const all = [ghost, ...clones];
  const points = [];
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    stepStones(all, dt);
    if (Math.round(t / dt) % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.out || stoneSpeed(ghost) === 0) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y, out: ghost.out }, clones };
}
