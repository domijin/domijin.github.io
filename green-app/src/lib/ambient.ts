// Gentle generative background music with the Web Audio API. No audio files
// and no network requests: a soft pad cycles slowly through a four-chord
// progression while a sparse pentatonic "music box" arpeggio floats above it,
// with a slow breathing LFO and a short echo. It is quiet enough to sit under
// reading and is switched on explicitly by the visitor.

// I–V–vi–IV in A, voiced low and warm. Frequencies in Hz.
const CHORDS: number[][] = [
  [110.0, 164.81, 220.0, 277.18], // A major
  [82.41, 123.47, 164.81, 207.65], // E major
  [92.5, 138.59, 220.0, 277.18], // F# minor
  [146.83, 220.0, 293.66, 369.99], // D major
];

// A-major pentatonic for the sparse "music box" voice.
const PENTATONIC = [440.0, 493.88, 554.37, 659.25, 739.99, 880.0];

const CHORD_DURATION = 8; // seconds per chord; 4 chords = 32 s cycle
const PAD_ATTACK = 2.2;
const PAD_RELEASE = 2.8;

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  running: boolean;
}

let engine: Engine | null = null;
let timer: number | null = null;
let chordIndex = 0;
let nextChordTime = 0;
let nextBellTime = 0;
let seed = 0x9e3779b9;

function rnd(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function schedulePad(e: Engine, time: number, chord: number[]): void {
  const { ctx, master } = e;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 950;
  filter.Q.value = 0.35;
  filter.connect(master);

  const padGain = ctx.createGain();
  padGain.gain.setValueAtTime(0.0001, time);
  padGain.gain.linearRampToValueAtTime(0.05, time + PAD_ATTACK);
  padGain.gain.setValueAtTime(0.05, time + CHORD_DURATION - PAD_RELEASE);
  padGain.gain.linearRampToValueAtTime(0.0001, time + CHORD_DURATION);
  padGain.connect(filter);

  for (const freq of chord) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = (rnd() - 0.5) * 6;
    osc.connect(padGain);
    osc.start(time);
    osc.stop(time + CHORD_DURATION + 0.1);
  }

  // A soft octave shimmer so the pad does not feel static.
  const shimmer = ctx.createOscillator();
  shimmer.type = "triangle";
  shimmer.frequency.value = chord[0] * 2;
  shimmer.detune.value = 3;
  const shimGain = ctx.createGain();
  shimGain.gain.setValueAtTime(0.0001, time);
  shimGain.gain.linearRampToValueAtTime(0.012, time + PAD_ATTACK);
  shimGain.gain.linearRampToValueAtTime(0.0001, time + CHORD_DURATION);
  shimGain.connect(filter);
  shimmer.connect(shimGain);
  shimmer.start(time);
  shimmer.stop(time + CHORD_DURATION + 0.1);
}

function scheduleBell(e: Engine, time: number): void {
  const { ctx, master } = e;
  const freq = PENTATONIC[Math.floor(rnd() * PENTATONIC.length)];
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = freq;

  const g = ctx.createGain();
  const peak = 0.026 + rnd() * 0.014;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(peak, time + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);

  const delay = ctx.createDelay(1.2);
  delay.delayTime.value = 0.42;
  const fb = ctx.createGain();
  fb.gain.value = 0.34;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  delay.connect(fb);
  fb.connect(delay);

  g.connect(master);
  g.connect(delay);
  delay.connect(wet);
  wet.connect(master);

  osc.connect(g);
  osc.start(time);
  osc.stop(time + 3.4);
}

export function startAmbient(): boolean {
  if (typeof window === "undefined") return false;
  if (engine?.running) return true;

  if (!engine) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new Ctor();
    if (ctx.state === "suspended") void ctx.resume();

    const master = ctx.createGain();
    master.gain.value = 0.11;
    master.connect(ctx.destination);

    // A slow breathing LFO so the level never sits still.
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);
    lfo.start();

    engine = { ctx, master, running: false };
  } else if (engine.ctx.state === "suspended") {
    void engine.ctx.resume();
  }

  engine.running = true;
  chordIndex = 0;
  nextChordTime = engine.ctx.currentTime + 0.08;
  nextBellTime = engine.ctx.currentTime + 1.2;

  const scheduler = () => {
    if (!engine?.running) return;
    while (nextChordTime < engine.ctx.currentTime + 2.2) {
      schedulePad(engine, nextChordTime, CHORDS[chordIndex % CHORDS.length]);
      chordIndex += 1;
      nextChordTime += CHORD_DURATION;
    }
    while (nextBellTime < engine.ctx.currentTime + 2.2) {
      scheduleBell(engine, nextBellTime);
      nextBellTime += 1.3 + rnd() * 1.1;
    }
  };

  scheduler();
  if (timer !== null) window.clearInterval(timer);
  timer = window.setInterval(scheduler, 900);
  return true;
}

export function stopAmbient(): void {
  if (!engine) return;
  engine.running = false;
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  const { ctx, master } = engine;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
  master.gain.linearRampToValueAtTime(0.0001, now + 0.5);
  window.setTimeout(() => {
    if (engine && !engine.running && engine.ctx.state !== "closed") {
      void engine.ctx.suspend();
    }
  }, 650);
}

export function isAmbientRunning(): boolean {
  return engine?.running ?? false;
}
