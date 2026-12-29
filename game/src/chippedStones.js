// CHIPPED — the stateful heart of the game. Every takeout chips the stone
// that threw it: granite on granite at takeout weight costs the thrower a
// flake off its running band, and a chipped stone curls +18% harder per
// chip for the rest of the match. Your eight stones are a rack you manage
// across all 8 ends: spend chipped stones on guards and peels, save the
// clean ones for the hammer draw. The AI skip manages its rack too.
import { HOUSE, TEE_X, HOG_FAR_X } from './config.js';

export const CHIP_CURL_BONUS = 0.18; // +18% curl per chip, shown on the rack
export const MAX_CHIPS = 3;

export function curlMultiplier(chips) {
  return 1 + CHIP_CURL_BONUS * Math.min(chips, MAX_CHIPS);
}
export function chipLabel(chips) {
  if (!chips) return 'CLEAN · TRUE LINE';
  return `CHIPPED ×${chips} · CURL +${Math.round(CHIP_CURL_BONUS * Math.min(chips, MAX_CHIPS) * 100)}%`;
}

// A rack is eight named stones whose chips persist end after end.
export function newStoneRack() {
  return Array.from({ length: 8 }, (_, i) => ({ slot: i, chips: 0, usedThisEnd: false }));
}
export function rackAvailable(rack) { return rack.filter((s) => !s.usedThisEnd); }
export function cleanestStone(rack) {
  return rackAvailable(rack).sort((a, b) => a.chips - b.chips)[0] || null;
}
export function mostChippedStone(rack) {
  return rackAvailable(rack).sort((a, b) => b.chips - a.chips)[0] || null;
}
// Chip the thrower for a takeout: one flake per stone removed, capped.
export function chipForTakeout(rackStone, removedCount) {
  if (!rackStone || removedCount <= 0) return 0;
  const before = rackStone.chips;
  rackStone.chips = Math.min(MAX_CHIPS, rackStone.chips + removedCount);
  return rackStone.chips - before;
}

// Free-guard zone: for the first five deliveries of an end, a guard sitting
// between the far hog line and the tee cannot be removed by the opponents.
// Break it and the guard is restored and your stone comes off.
export function isFreeGuard(stone, deliveryNumber) {
  return deliveryNumber <= 5 && !stone.out &&
    stone.x > HOG_FAR_X && stone.x < TEE_X &&
    Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y) > HOUSE.r12;
}

// Blank-or-take: with the hammer and lying one on your last stone, scoring
// the single hands the hammer over. Blanking the end keeps it. The card
// shows both futures with the match score projected.
export function blankOrTake({ hammer, leader, points, stonesLeft, end, totalEnds, scoreYou, scoreAi }) {
  if (!hammer || stonesLeft !== 1 || leader !== 'you' || points !== 1) return null;
  return {
    blank: { label: 'BLANK IT — KEEP HAMMER', projected: `${scoreYou}–${scoreAi}, hammer stays, ${totalEnds - end} end${totalEnds - end === 1 ? '' : 's'} to play` },
    take: { label: 'TAKE 1 — LOSE HAMMER', projected: `${scoreYou + 1}–${scoreAi}, hammer passes over` },
  };
}
