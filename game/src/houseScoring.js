// House scoring: only stones biting the 12-foot ring can count, the team
// owning the stone nearest the button scores one for each of its stones
// nearer than the opponents' best. Hammer passes to the team that did not
// score; a blank end keeps the hammer where it is.
import { HOUSE, STONE_R, dist } from './config.js';

export function stoneDistance(stone) { return dist(stone, HOUSE); }
export function inHouse(stone) {
  return !stone.out && stoneDistance(stone) < HOUSE.r12 + STONE_R;
}
export function ringName(stone) {
  const d = stoneDistance(stone);
  if (d <= HOUSE.button) return 'ON THE BUTTON';
  if (d <= HOUSE.r4) return 'IN THE 4-FOOT';
  if (d <= HOUSE.r8) return 'IN THE 8-FOOT';
  if (d <= HOUSE.r12 + STONE_R) return 'BITING THE 12-FOOT';
  return 'OUTSIDE THE HOUSE';
}

// Live count while an end runs: who is shot, and how many they hold.
export function houseScoring(stones) {
  const counted = stones.filter(inHouse)
    .map((s) => ({ stone: s, d: stoneDistance(s) }))
    .sort((a, b) => a.d - b.d);
  if (counted.length === 0) return { leader: null, points: 0, counted, shot: null, measured: false, marginPx: null };
  const leader = counted[0].stone.team;
  let points = 0;
  for (const c of counted) {
    if (c.stone.team !== leader) break;
    points++;
  }
  // Measured scoring: when the two nearest stones are within a caliper's
  // width, the end is decided by measurement, not by eye.
  const measured = counted.length > 1 && counted[1].stone.team !== leader &&
    counted[1].d - counted[0].d < 9;
  return { leader, points, counted, shot: counted[0].stone, measured,
    marginPx: counted.length > 1 ? counted[1].d - counted[0].d : null };
}

// End result plus the hammer for the next end.
export function scoreEnd(stones, hammerTeam) {
  const { leader, points } = houseScoring(stones);
  const nextHammer = leader === null ? hammerTeam : leader === 'you' ? 'ai' : 'you';
  return { leader, points, blank: leader === null, nextHammer };
}

// Shot callouts the skip shouts, read off what a delivery actually did.
export function describeShot(before, after, thrownTeam) {
  const b = houseScoring(before), a = houseScoring(after);
  const removed = before.filter((s) => !s.out && s.team !== thrownTeam)
    .filter((s) => { const now = after.find((t) => t.id === s.id); return !now || now.out; }).length;
  if (removed >= 2) return 'DOUBLE TAKEOUT!';
  if (removed === 1) return 'TAKEOUT!';
  if (a.leader === thrownTeam && a.points >= 3) return `LYING ${a.points}!`;
  if (a.shot && a.shot.team === thrownTeam && stoneDistance(a.shot) <= HOUSE.button + 6) return 'ON THE BUTTON!';
  if (a.leader === thrownTeam && b.leader !== thrownTeam) return 'SHOT STONE!';
  if (a.leader && a.leader !== thrownTeam) return 'STILL THEIR SHOT';
  return 'STONE IN PLAY';
}
