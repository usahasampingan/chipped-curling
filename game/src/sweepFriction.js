// Sweeping: two brooms scrub the pebble ahead of the stone, warming the ice
// so friction drops and the curl straightens. This module owns that trade:
// sweepFriction() is the drag a stone feels, curlAccel() the sideways bend.
import { ICE, clamp } from './config.js';

export function sweepFriction(sweeping, sweepHeat = 1) {
  if (!sweeping) return ICE.friction;
  const heat = clamp(sweepHeat, 0, 1);
  return ICE.friction + (ICE.sweptFriction - ICE.friction) * heat;
}

// Curl grows as the stone slows: a fast takeout barely bends, a dying draw
// hooks hard in its last metres. Spin sign picks in-turn vs out-turn.
export function curlAccel(spin, speed, sweeping, chips = 0) {
  const slowFactor = clamp(1 - speed / 540, 0.04, 1);
  const straighten = sweeping ? ICE.sweptCurlFactor : 1;
  // A chipped running band grips and hooks: +18% curl per chip.
  const chipHook = 1 + 0.18 * Math.min(chips, 3);
  return spin * ICE.curlAccel * slowFactor * straighten * chipHook;
}

// How far a stone thrown at `power` travels before friction stops it,
// ignoring curl and collisions. The AI skip and the weight readout use it.
export function stoppingDistance(power, sweeping = false) {
  const a = sweepFriction(sweeping);
  return (power * power) / (2 * a);
}
export function powerForDistance(distance, sweeping = false) {
  return Math.sqrt(2 * sweepFriction(sweeping) * Math.max(0, distance));
}

// A named weight for the HUD: what the chosen power means in skip language.
export function weightName(power) {
  if (power < 245) return 'GUARD WEIGHT';
  if (power < 300) return 'DRAW WEIGHT';
  if (power < 372) return 'BUTTON WEIGHT';
  if (power < 445) return 'HIT & STAY';
  if (power < 535) return 'TAKEOUT WEIGHT';
  return 'PEEL WEIGHT';
}
