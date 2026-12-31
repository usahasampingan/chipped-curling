// Bob-rendered 3D arena backdrops: a championship curling rink with
// tiered stands and a seated crowd of individual figures (torso, head,
// hair, raised arms), LED ribbons and a polished sheet, rendered offline
// in Bob and shipped as JPG plates in entry/assets/. The game draws its
// own sheet, stones, sweepers and HUD panels in code over the plate, so
// physics geometry and every label stay live state, never baked text.
// If a plate has not loaded yet (or fails), callers fall back to the
// procedural arena in renderArena.js — the game never waits on art.
import { VIEW } from './config.js';

const PLATES = {
  cover: '../assets/bg-cover.jpg',
  bracket: '../assets/bg-bracket.jpg',
  challenge: '../assets/bg-challenge.jpg',
  final: '../assets/bg-final.jpg',
};

const images = {};
for (const [scene, src] of Object.entries(PLATES)) {
  const img = new Image();
  img.src = src;
  images[scene] = img;
}

export function bobSceneFor(screen, mode) {
  if (screen === 'bracket') return 'bracket';
  if (screen === 'final') return 'final';
  if (mode === 'challenge') return 'challenge';
  return 'cover';
}

// Draw the Bob plate for a scene full-frame with a soft top/bottom
// vignette so code-drawn scoreboards and banners stay readable over the
// stands. Returns true when a plate was painted.
export function drawBobBackdrop(ctx, scene) {
  const img = images[scene] || images.cover;
  if (!img || !img.complete || !img.naturalWidth) return false;
  ctx.drawImage(img, 0, 0, VIEW.width, VIEW.height);
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(4,12,34,0.42)');
  shade.addColorStop(0.22, 'rgba(4,12,34,0.05)');
  shade.addColorStop(0.78, 'rgba(4,12,34,0.05)');
  shade.addColorStop(1, 'rgba(4,12,34,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  return true;
}
