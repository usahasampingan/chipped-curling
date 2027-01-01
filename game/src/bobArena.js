// Bob-rendered 3D arena plates: a championship curling rink with tiered
// stands and a seated crowd of individual figures (torso, head, hair,
// raised arms), LED ribbons and a polished sheet, rendered offline in
// Bob and shipped as JPG plates in game/assets/ so they travel with the
// playable game. Each scene is staged with its own crop/zoom: the cover
// plate is pushed in until the house fills well over half the frame
// width, the challenge and final plates likewise, and the bracket plate
// stays wide so both crowd banks frame the cards. The broadcast view in
// main.js draws the live HUD, house-zoom inset and shot-call strip over
// the plate; if a plate has not loaded yet (or fails), callers fall back
// to the procedural arena in renderArena.js — the game never waits on art.
import { VIEW } from './config.js';

const PLATES = {
  cover: 'assets/bg-cover.jpg',
  bracket: 'assets/bg-bracket.jpg',
  challenge: 'assets/bg-challenge.jpg',
  final: 'assets/bg-final.jpg',
};

// Crop/zoom staging per scene: scale multiplies the 1280x720 plate,
// ox/oy place its top-left corner. Cover house ≈694px wide (54% of
// frame), challenge ≈659px (51%), final ≈627px (49%).
const STAGING = {
  cover: { scale: 1.24, ox: -150, oy: -100 },
  bracket: { scale: 1.06, ox: -40, oy: -30 },
  challenge: { scale: 1.22, ox: -140, oy: -95 },
  final: { scale: 1.12, ox: -90, oy: -55 },
};

const images = {};
if (typeof Image !== 'undefined') {
  for (const [scene, src] of Object.entries(PLATES)) {
    const img = new Image();
    img.src = src;
    images[scene] = img;
  }
}

export function bobSceneFor(screen, mode) {
  if (screen === 'bracket') return 'bracket';
  if (screen === 'final') return 'final';
  if (mode === 'challenge') return 'challenge';
  return 'cover';
}

export function bobPlateLoaded(scene) {
  const img = images[scene] || images.cover;
  return !!(img && img.complete && img.naturalWidth);
}

// Draw the Bob plate for a scene at its staged crop/zoom, with a soft
// top/bottom vignette so code-drawn scoreboards and banners stay
// readable over the stands. Returns true when a plate was painted.
export function drawBobBackdrop(ctx, scene) {
  const img = images[scene] || images.cover;
  if (!img || !img.complete || !img.naturalWidth) return false;
  const stage = STAGING[scene] || STAGING.cover;
  ctx.drawImage(img, stage.ox, stage.oy,
    VIEW.width * stage.scale, VIEW.height * stage.scale);
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(4,12,34,0.38)');
  shade.addColorStop(0.22, 'rgba(4,12,34,0.04)');
  shade.addColorStop(0.78, 'rgba(4,12,34,0.04)');
  shade.addColorStop(1, 'rgba(4,12,34,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  return true;
}
