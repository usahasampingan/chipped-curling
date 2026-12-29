// Tournament: an eight-skip single-elimination bracket. You play your own
// quarter-final, semi-final and final over four ends each; the other ties
// are simulated between your matches, and every round the skip across the
// sheet gets sharper (club, then provincial, then world class).
import { mulberry32 } from './config.js';

export const TOURNAMENT_SKIPS = [
  { name: 'YOU', country: 'HOME', level: 0 },
  { name: 'M. LINDQVIST', country: 'SWE', level: 0 },
  { name: 'J. MacALLISTER', country: 'SCO', level: 1 },
  { name: 'A. TREMBLAY', country: 'CAN', level: 1 },
  { name: 'K. FUJIMORI', country: 'JPN', level: 1 },
  { name: 'S. HAUGEN', country: 'NOR', level: 2 },
  { name: 'R. DELACROIX', country: 'SUI', level: 2 },
  { name: 'E. VASQUEZ', country: 'USA', level: 2 },
];
export const ROUND_NAMES = ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'];

export function newTournamentBracket(seed = 7) {
  const rng = mulberry32(seed);
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  // You always draw a club skip first; the world-class names wait deeper.
  const ties = [];
  for (let i = 0; i < 4; i++) {
    ties.push({ round: 0, a: TOURNAMENT_SKIPS[order[i * 2]], b: TOURNAMENT_SKIPS[order[i * 2 + 1]], scoreA: null, scoreB: null, winner: null });
  }
  return { seed, rngState: rng, round: 0, ties, champion: null, eliminated: false };
}

export function yourTie(bracket) {
  return bracket.ties.find((t) => t.round === bracket.round && (t.a.name === 'YOU' || t.b.name === 'YOU') && !t.winner) || null;
}
export function yourOpponent(bracket) {
  const tie = yourTie(bracket);
  if (!tie) return null;
  return tie.a.name === 'YOU' ? tie.b : tie.a;
}

function simulateTie(tie, rng) {
  const edge = (tie.a.level - tie.b.level) * 1.6;
  let a = 0, b = 0;
  for (let end = 0; end < 4; end++) {
    const roll = rng() * 10 - 5 + edge;
    if (roll > 2.6) a += roll > 4.2 ? 2 : 1;
    else if (roll < -2.6) b += roll < -4.2 ? 2 : 1;
  }
  if (a === b) { if (rng() < 0.5 + edge * 0.05) a++; else b++; }
  tie.scoreA = a; tie.scoreB = b;
  tie.winner = a > b ? tie.a : tie.b;
}

// Record your result, simulate the rest of the round, build the next one.
export function advanceBracket(bracket, yourScore, oppScore) {
  const rng = bracket.rngState;
  const tie = yourTie(bracket);
  if (!tie) return bracket;
  const youAreA = tie.a.name === 'YOU';
  tie.scoreA = youAreA ? yourScore : oppScore;
  tie.scoreB = youAreA ? oppScore : yourScore;
  tie.winner = yourScore > oppScore ? (youAreA ? tie.a : tie.b) : (youAreA ? tie.b : tie.a);
  for (const t of bracket.ties.filter((x) => x.round === bracket.round && !x.winner)) simulateTie(t, rng);
  if (tie.winner.name !== 'YOU') { bracket.eliminated = true; return bracket; }
  if (bracket.round === 2) { bracket.champion = tie.winner; return bracket; }
  const winners = bracket.ties.filter((t) => t.round === bracket.round).map((t) => t.winner);
  bracket.round++;
  for (let i = 0; i < winners.length; i += 2) {
    bracket.ties.push({ round: bracket.round, a: winners[i], b: winners[i + 1], scoreA: null, scoreB: null, winner: null });
  }
  return bracket;
}
