import { Howl, Howler } from 'howler';
import { loadMuted, saveMuted } from './save';

const SAMPLE_RATE = 22050;

/* ------------------------------------------------------------------ */
/* WAV encoding                                                        */
/* ------------------------------------------------------------------ */

function encodeWav(samples: Float32Array): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeTag = (offset: number, tag: string) => {
    for (let i = 0; i < tag.length; i++) view.setUint8(offset + i, tag.charCodeAt(i));
  };

  writeTag(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeTag(8, 'WAVE');
  writeTag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeTag(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }

  return 'data:audio/wav;base64,' + btoa(binary);
}

/* ------------------------------------------------------------------ */
/* Synthesis helpers                                                   */
/* ------------------------------------------------------------------ */

type Voice = (t: number) => number;

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function render(duration: number, voice: Voice, fadeIn = 0.004, fadeOut = 0.03): Float32Array {
  const length = Math.max(1, Math.floor(duration * SAMPLE_RATE));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / fadeIn) * Math.min(1, (duration - t) / fadeOut);
    out[i] = voice(t) * Math.max(0, env);
  }
  return out;
}

function pianoTone(freq: number, t: number, decay: number): number {
  return (
    Math.sin(TAU * freq * t) * Math.exp(-t * decay) * 0.7 +
    Math.sin(TAU * freq * 2 * t) * Math.exp(-t * decay * 1.6) * 0.18 +
    Math.sin(TAU * freq * 3 * t) * Math.exp(-t * decay * 2.2) * 0.07
  );
}

function coinSound(): Float32Array {
  return render(
    0.24,
    (t) => {
      const first = t < 0.055 ? pianoTone(1046.5, t, 20) : 0;
      const second = t >= 0.05 ? pianoTone(1568, t - 0.05, 9) : 0;
      return (first + second) * 0.85;
    },
    0.002,
    0.05,
  );
}

function fuelSound(): Float32Array {
  return render(
    0.48,
    (t) => {
      const glide = 240 - 130 * clamp01(t / 0.42);
      const wobble = 1 + 0.08 * Math.sin(TAU * 13 * t);
      const body = Math.sin(TAU * glide * t * wobble) * 0.55;
      const fizz = Math.sin(TAU * (glide * 2.1) * t) * 0.16;
      const noise = (Math.random() * 2 - 1) * 0.05 * Math.exp(-t * 5);
      return (body + fizz) * Math.exp(-t * 2.4) + noise;
    },
    0.004,
    0.08,
  );
}

function crashSound(): Float32Array {
  return render(
    0.7,
    (t) => {
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 5.5) * 0.75;
      const thud = Math.sin(TAU * (78 - 40 * clamp01(t / 0.5)) * t) * Math.exp(-t * 6) * 0.8;
      const crunch = Math.sin(TAU * 230 * t + Math.sin(TAU * 30 * t) * 2) * Math.exp(-t * 12) * 0.22;
      return Math.tanh((noise + thud + crunch) * 1.4);
    },
    0.001,
    0.05,
  );
}

function clickSound(): Float32Array {
  return render(0.06, (t) => Math.sin(TAU * 760 * t) * Math.exp(-t * 55) * 0.6, 0.001, 0.01);
}

function flipSound(): Float32Array {
  return render(
    0.4,
    (t) => {
      const p = clamp01(t / 0.34);
      const freq = 320 + 900 * p * p;
      const tone = Math.sin(TAU * freq * t) * 0.35 * Math.sin(Math.PI * p);
      const air = (Math.random() * 2 - 1) * 0.1 * Math.sin(Math.PI * p);
      return tone + air;
    },
    0.01,
    0.06,
  );
}

function landSound(): Float32Array {
  return render(
    0.16,
    (t) => {
      const thud = Math.sin(TAU * (95 - 30 * t) * t) * Math.exp(-t * 22) * 0.9;
      const grit = (Math.random() * 2 - 1) * Math.exp(-t * 40) * 0.2;
      return thud + grit;
    },
    0.001,
    0.03,
  );
}

function impactSound(): Float32Array {
  return render(
    0.4,
    (t) => {
      const thud = Math.sin(TAU * (70 - 32 * clamp01(t / 0.32)) * t) * Math.exp(-t * 9) * 0.95;
      const rattle = (Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.35;
      const creak = Math.sin(TAU * 180 * t + Math.sin(TAU * 24 * t) * 3) * Math.exp(-t * 14) * 0.12;
      return Math.tanh((thud + rattle + creak) * 1.5);
    },
    0.001,
    0.05,
  );
}

function shootSound(): Float32Array {
  return render(
    0.18,
    (t) => {
      const p = clamp01(t / 0.18);
      const freq = 960 - 620 * p;
      const zap = Math.sin(TAU * freq * t) * Math.exp(-t * 16) * 0.5;
      const fizz = (Math.random() * 2 - 1) * Math.exp(-t * 26) * 0.25;
      return Math.tanh((zap + fizz) * 1.4);
    },
    0.001,
    0.04,
  );
}

function hurtSound(): Float32Array {
  return render(
    0.3,
    (t) => {
      const thud = Math.sin(TAU * (150 - 70 * clamp01(t / 0.3)) * t) * Math.exp(-t * 8) * 0.85;
      const rattle = (Math.random() * 2 - 1) * Math.exp(-t * 13) * 0.3;
      return Math.tanh((thud + rattle) * 1.5);
    },
    0.001,
    0.04,
  );
}

function scrapeSound(): Float32Array {
  return render(
    0.2,
    (t) => {
      const grind = (Math.random() * 2 - 1) * 0.45 * Math.exp(-t * 6);
      const metal = Math.sin(TAU * 640 * t + Math.sin(TAU * 90 * t) * 2) * 0.12 * Math.exp(-t * 10);
      return Math.tanh((grind + metal) * 1.2);
    },
    0.002,
    0.04,
  );
}

function engineSound(): Float32Array {
  // Duration and every partial are chosen so the loop closes without a click.
  const duration = 0.8;
  const length = Math.floor(duration * SAMPLE_RATE);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const base = TAU * 80 * t;
    let s =
      Math.sin(base) * 0.5 +
      Math.sin(base * 2) * 0.26 +
      Math.sin(base * 3) * 0.15 +
      Math.sin(base * 4) * 0.09 +
      Math.sin(base * 5) * 0.05;
    const throb = 0.76 + 0.24 * Math.sin(TAU * 5 * t);
    s *= throb;
    out[i] = Math.tanh(s * 1.7) * 0.55;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Audio manager                                                       */
/* ------------------------------------------------------------------ */

export type SfxName =
  | 'coin'
  | 'fuel'
  | 'crash'
  | 'click'
  | 'flip'
  | 'land'
  | 'impact'
  | 'scrape'
  | 'shoot'
  | 'hurt';

class AudioManager {
  private sounds: Partial<Record<SfxName, Howl>> = {};
  private engine: Howl | null = null;
  private initialized = false;
  private engineOn = false;
  muted = loadMuted();

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const make = (samples: Float32Array, volume: number, loop = false): Howl =>
      new Howl({
        src: [encodeWav(samples)],
        format: ['wav'],
        volume,
        loop,
        html5: false,
        preload: true,
      });

    this.sounds.coin = make(coinSound(), 0.55);
    this.sounds.fuel = make(fuelSound(), 0.5);
    this.sounds.crash = make(crashSound(), 0.75);
    this.sounds.click = make(clickSound(), 0.4);
    this.sounds.flip = make(flipSound(), 0.4);
    this.sounds.land = make(landSound(), 0.35);
    this.sounds.impact = make(impactSound(), 0.6);
    this.sounds.scrape = make(scrapeSound(), 0.26);
    this.sounds.shoot = make(shootSound(), 0.32);
    this.sounds.hurt = make(hurtSound(), 0.5);
    this.engine = make(engineSound(), 0.3, true);

    Howler.mute(this.muted);
  }

  unlock(): void {
    this.init();
    const ctx = Howler.ctx as AudioContext | undefined;
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  play(name: SfxName): void {
    this.init();
    this.sounds[name]?.play();
  }

  startEngine(): void {
    this.init();
    const engine = this.engine;
    if (!engine) return;
    if (!engine.playing()) engine.play();
    this.engineOn = true;
  }

  stopEngine(): void {
    this.engineOn = false;
    this.engine?.stop();
  }

  updateEngine(throttle: number, speedRatio: number, alive: boolean): void {
    const engine = this.engine;
    if (!engine) return;
    if (!alive) {
      if (engine.playing()) engine.stop();
      this.engineOn = false;
      return;
    }
    if (!this.engineOn) {
      this.startEngine();
      return;
    }
    if (!engine.playing()) engine.play();
    const target = 0.62 + throttle * 0.36 + Math.min(1, speedRatio) * 0.42;
    engine.rate(Math.max(0.55, Math.min(1.65, target)));
    engine.volume(0.22 + throttle * 0.1);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    saveMuted(this.muted);
    this.play('click');
    return this.muted;
  }
}

export const audio = new AudioManager();
