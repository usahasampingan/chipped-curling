// Replay: every delivery is recorded frame by frame (stone positions only,
// a few KB), so pressing R re-runs the last shot as a ghost over the sheet
// with its callout — the broadcast replay a big takeout deserves.
export class ShotReplay {
  constructor() { this.frames = []; this.call = ''; this.playing = false; this.t = 0; }
  begin(call) { this.frames = []; this.call = call; this.playing = false; this.t = 0; }
  record(stones, sweeping) {
    this.frames.push({
      sweeping,
      stones: stones.filter((s) => !s.out).map((s) => ({ team: s.team, x: s.x, y: s.y, angle: s.angle })),
    });
  }
  get hasShot() { return this.frames.length > 20; }
  play() { if (this.hasShot) { this.playing = true; this.t = 0; } }
  // Advance playback; returns the frame to draw, or null when finished.
  tick(dt) {
    if (!this.playing) return null;
    this.t += dt * 60;
    const i = Math.floor(this.t);
    if (i >= this.frames.length) { this.playing = false; return null; }
    return this.frames[i];
  }
}

// Accuracy bookkeeping shown on the scoreboard and final screen.
export class ShotStats {
  constructor() {
    this.thrown = 0; this.inHouse = 0; this.takeouts = 0;
    this.guards = 0; this.buttonDraws = 0; this.sweepSeconds = 0;
  }
  record({ landedInHouse, removed, guard, onButton }) {
    this.thrown++;
    if (landedInHouse) this.inHouse++;
    this.takeouts += removed || 0;
    if (guard) this.guards++;
    if (onButton) this.buttonDraws++;
  }
  get accuracy() { return this.thrown ? Math.round((this.inHouse / this.thrown) * 100) : 0; }
  summary() {
    return [
      ['ACCURACY', `${this.accuracy}%`],
      ['TAKEOUTS', String(this.takeouts)],
      ['GUARDS', String(this.guards)],
      ['BUTTON DRAWS', String(this.buttonDraws)],
      ['SWEEP TIME', `${this.sweepSeconds.toFixed(0)}s`],
    ];
  }
}
