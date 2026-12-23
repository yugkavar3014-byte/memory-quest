// Small sounds made in code, so there are no audio files to download.
let ctx: AudioContext | null = null;

function note(freq: number, at: number, length: number, volume = 0.12, type: OscillatorType = 'triangle') {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

const SOUNDS = {
  flip: () => note(520, 0, 0.07, 0.07),
  match: () => { note(660, 0, 0.14); note(990, 0.09, 0.25); },
  miss: () => { note(220, 0, 0.14, 0.09); note(175, 0.1, 0.2, 0.09); },
  crack: () => { note(1800, 0, 0.05, 0.06, 'square'); note(1300, 0.04, 0.07, 0.05, 'square'); },
  locked: () => { note(150, 0, 0.08, 0.1, 'square'); note(150, 0.1, 0.08, 0.1, 'square'); },
  boom: () => { note(90, 0, 0.5, 0.25, 'sawtooth'); note(55, 0.05, 0.6, 0.25, 'square'); },
  bonus: () => [784, 988, 1319].forEach((f, i) => note(f, i * 0.07, 0.2)),
  buy: () => [988, 1319, 1568, 2093].forEach((f, i) => note(f, i * 0.06, 0.22, 0.08)),
  move: () => { note(300, 0, 0.18, 0.07, 'sine'); note(450, 0.1, 0.18, 0.07, 'sine'); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.35)),
  lose: () => [392, 330, 262].forEach((f, i) => note(f, i * 0.16, 0.3, 0.1)),
};

export function play(name: keyof typeof SOUNDS, muted: boolean): void {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    SOUNDS[name]();
  } catch { /* No sound on this device: the game still works. */ }
}

// ---------- Boss music: a short looping tune ----------
const BASS = [110, 110, 165, 110, 131, 131, 196, 165];
const TUNE = [440, 0, 523, 494, 0, 440, 392, 0, 440, 0, 659, 587, 523, 494, 392, 0];
let musicTimer = 0;
let step = 0;

/** `isQuiet` is asked before every note, so muting works straight away. */
export function startMusic(isQuiet: () => boolean): void {
  stopMusic();
  step = 0;
  musicTimer = window.setInterval(() => {
    if (!isQuiet() && ctx?.state === 'running') {
      if (step % 2 === 0) note(BASS[(step / 2) % BASS.length], 0, 0.3, 0.06);
      const f = TUNE[step % TUNE.length];
      if (f) note(f, 0, 0.16, 0.025, 'square');
    }
    step++;
  }, 190);
}
export function stopMusic(): void { clearInterval(musicTimer); }
