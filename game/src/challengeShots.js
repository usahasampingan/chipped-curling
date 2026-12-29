// Challenge shots: six named situations a skip dreams about, one stone
// each, judged in stars. The setups are placed stones; the verdict reads
// the house after your delivery stops.
import { CENTRE_Y, HOUSE } from './config.js';
import { houseScoring, inHouse, stoneDistance } from './houseScoring.js';

const hx = HOUSE.x, cy = CENTRE_Y;
export const CHALLENGE_SHOTS = [
  {
    name: '1 · BUTTON DRAW', objective: 'Draw your stone onto the button.',
    hint: 'Button weight, let the curl bring it home. Sweep if it dies early.',
    stones: [],
    judge(stones) {
      const mine = stones.filter((s) => s.team === 'you' && !s.out);
      if (!mine.length) return 0;
      const d = Math.min(...mine.map(stoneDistance));
      return d <= 24 ? 3 : d <= 55 ? 2 : d <= HOUSE.r12 ? 1 : 0;
    },
  },
  {
    name: '2 · OPEN TAKEOUT', objective: 'Remove the yellow shot stone from the house.',
    hint: 'Takeout weight, hit it on the nose. Roll out is fine.',
    stones: [{ team: 'ai', x: hx - 6, y: cy + 4 }],
    judge(stones) {
      const theirs = stones.filter((s) => s.team === 'ai' && inHouse(s));
      const mine = stones.filter((s) => s.team === 'you' && inHouse(s));
      if (theirs.length) return 0;
      return mine.length ? 3 : 2;
    },
  },
  {
    name: '3 · AROUND THE GUARD', objective: 'Curl around the centre guard and lie shot.',
    hint: 'Aim wide, pick the turn that bends behind the guard, sweep late.',
    stones: [
      { team: 'ai', x: hx - HOUSE.r12 - 96, y: cy },
      { team: 'ai', x: hx + 26, y: cy - 38 },
    ],
    judge(stones) {
      const s = houseScoring(stones);
      if (s.leader !== 'you') return 0;
      return stoneDistance(s.shot) <= 46 ? 3 : 2;
    },
  },
  {
    name: '4 · THE DOUBLE', objective: 'One stone, both yellows gone.',
    hint: 'Hit the front stone into the back one: angle is everything.',
    stones: [
      { team: 'ai', x: hx - 44, y: cy - 20 },
      { team: 'ai', x: hx + 52, y: cy + 44 },
    ],
    judge(stones) {
      const gone = stones.filter((s) => s.team === 'ai' && (s.out || !inHouse(s))).length;
      const mine = stones.filter((s) => s.team === 'you' && inHouse(s)).length;
      return gone === 2 ? (mine ? 3 : 2) : gone === 1 ? 1 : 0;
    },
  },
  {
    name: '5 · FREEZE', objective: 'Freeze tight against shot stone without moving it out.',
    hint: 'Draw weight plus a touch. Stop touching their stone, lying second.',
    stones: [{ team: 'ai', x: hx + 4, y: cy - 6 }],
    judge(stones) {
      const theirs = stones.find((s) => s.team === 'ai' && !s.out);
      const mine = stones.filter((s) => s.team === 'you' && !s.out);
      if (!theirs || !mine.length || !inHouse(theirs)) return 0;
      const gap = Math.min(...mine.map((m) => Math.hypot(m.x - theirs.x, m.y - theirs.y)));
      return gap <= 42 ? 3 : gap <= 70 ? 2 : gap <= 110 ? 1 : 0;
    },
  },
  {
    name: '6 · HAMMER FOR THE WIN', objective: 'Last stone: score two to win the championship.',
    hint: 'You already lie one. Draw a second counter and steal the title.',
    stones: [
      { team: 'you', x: hx - 30, y: cy + 52 },
      { team: 'ai', x: hx + 64, y: cy - 20 },
      { team: 'ai', x: hx - HOUSE.r12 - 80, y: cy - 30 },
    ],
    judge(stones) {
      const s = houseScoring(stones);
      if (s.leader !== 'you') return 0;
      return s.points >= 2 ? 3 : 1;
    },
  },
];

export function challengeStarsTotal(results) {
  return results.reduce((sum, r) => sum + (r || 0), 0);
}
