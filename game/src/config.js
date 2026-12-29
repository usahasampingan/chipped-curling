// CHIPPED — sheet geometry and tuning for a top-down curling sheet.
// The sheet runs left (hack) to right (house) so the whole end fits one
// 1280x720 frame: delivery, guards, house and scoreboard all readable.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { x0: 36, x1: 1244, y0: 162, y1: 646 };
export const CENTRE_Y = (SHEET.y0 + SHEET.y1) / 2; // 404
export const HOUSE = { x: 1042, y: CENTRE_Y, r12: 150, r8: 100, r4: 50, button: 17 };
export const STONE_R = 17;
export const HACK_X = 122;
export const HOG_NEAR_X = 316; // a stone must cross this to count
export const HOG_FAR_X = 792; // guard zone starts here
export const BACK_X = HOUSE.x + HOUSE.r12 + 6; // past this a stone is out
export const TEE_X = HOUSE.x;

// Ice physics (pixels and seconds). A draw-weight stone leaves the hack at
// about 330 px/s and dies on the button; a takeout leaves near 540.
export const ICE = {
  friction: 58, // px/s^2 of pebble drag on a plain slide
  sweptFriction: 33, // sweeping melts the pebble: the stone runs farther
  curlAccel: 15.5, // lateral bend at full spin as the stone slows
  sweptCurlFactor: 0.42, // sweeping also straightens the line
  restitution: 0.92, // granite on granite: lively but not billiards
  stopSpeed: 4, // below this a stone is at rest
  minPower: 185,
  maxPower: 585,
};
export const WEIGHTS = { guard: 288, draw: 332, hit: 505, peel: 560 }; // guard dies at x≈835, inside the free-guard zone

export const TEAMS = {
  you: { id: 'you', name: 'YOU', stone: '#d7263d', dark: '#8f1224', light: '#ff7a8a' },
  ai: { id: 'ai', name: 'AI SKIP', stone: '#f4b41a', dark: '#9a6d05', light: '#ffd76a' },
};
export const AI_LEVELS = [
  { id: 'club', label: 'CLUB', aimSigma: 30, powerSigma: 0.045, takeoutSense: 0.35, guardSense: 0.25 },
  { id: 'provincial', label: 'PROVINCIAL', aimSigma: 16, powerSigma: 0.024, takeoutSense: 0.7, guardSense: 0.55 },
  { id: 'world', label: 'WORLD', aimSigma: 8, powerSigma: 0.012, takeoutSense: 0.95, guardSense: 0.85 },
];
export const STONES_PER_END = 8;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
