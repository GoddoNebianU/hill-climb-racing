import Phaser from 'phaser';
import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';

export interface SurfacePoint {
  x: number;
  y: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Endless heightfield. The polyline drives both the visual fill and a chain of
 * thin static slabs fed to Matter, so the car can never tunnel through a seam.
 */
export class Terrain {
  readonly step = 22;
  readonly baseY = 460;
  readonly points: SurfacePoint[] = [];

  private readonly noise: NoiseFunction2D;
  private readonly slabs: { body: MatterJS.BodyType; x: number }[] = [];
  private readonly seed: number;

  constructor(seed: number) {
    this.seed = seed;
    this.noise = createNoise2D(mulberry32(Math.floor(seed)));
  }

  get maxX(): number {
    return this.points.length === 0 ? -Infinity : this.points[this.points.length - 1].x;
  }

  private profile(x: number): number {
    const ramp = Phaser.Math.Clamp((x - 900) / 6000, 0, 1);
    const amp = 50 + 155 * ramp;
    const n1 = this.noise(x * 0.00115, 1.7);
    const n2 = this.noise(x * 0.0031, 5.1);
    const n3 = this.noise(x * 0.0085, 9.4);
    const raw = this.baseY - amp * (n1 * 0.82 + n2 * 0.26 + n3 * 0.08);
    const start = Phaser.Math.Clamp((x - 620) / 1000, 0, 1);

    // Periodic crests give the car something to launch from.
    const spacing = 1300;
    const offset = ((x % spacing) + spacing) % spacing - spacing / 2;
    const crestHeight = 20 + 18 * (0.5 + 0.5 * Math.sin(Math.floor(x / spacing) * 2.399));
    const crest = Math.exp(-(offset * offset) / (2 * 60 * 60)) * crestHeight;

    // A steeper kicker: smooth run-up followed by a lip that falls away quickly.
    const kickerSpacing = 1900;
    const kickerPhase = ((x - 700) % kickerSpacing + kickerSpacing) % kickerSpacing;
    const kickerHeight =
      78 + 32 * (0.5 + 0.5 * Math.sin(Math.floor((x - 700) / kickerSpacing) * 3.1 + 0.7));
    const runUp = 190;
    const lip = 95;
    let kicker = 0;
    if (kickerPhase > 200 && kickerPhase <= 200 + runUp) {
      const t = (kickerPhase - 200) / runUp;
      kicker = t * t * (3 - 2 * t) * kickerHeight;
    } else if (kickerPhase > 200 + runUp && kickerPhase <= 200 + runUp + lip) {
      kicker = kickerHeight * (1 - (kickerPhase - 200 - runUp) / lip);
    }

    return this.baseY + (raw - this.baseY) * start - crest * start - kicker * start;
  }

  /** Extends the heightfield and its physics slabs until `untilX` is covered. */
  ensure(scene: Phaser.Scene, untilX: number): void {
    if (this.points.length === 0) {
      this.pushPoint(scene, -1200, this.profile(-1200));
    }

    while (this.maxX < untilX) {
      const last = this.points[this.points.length - 1];
      const x = last.x + this.step;
      const desired = this.profile(x);
      const slopeLimit = 15.5;
      const y = Phaser.Math.Clamp(desired, last.y - slopeLimit, last.y + slopeLimit);
      this.pushPoint(scene, x, y);
    }
  }

  private pushPoint(scene: Phaser.Scene, x: number, y: number): void {
    const previous = this.points[this.points.length - 1];
    this.points.push({ x, y });
    if (!previous) return;

    const dx = x - previous.x;
    const dy = y - previous.y;
    const angle = Math.atan2(dy, dx);
    const length = Math.hypot(dx, dy) + 6;
    const halfThickness = 46;
    const cx = (previous.x + x) / 2 - Math.sin(angle) * halfThickness;
    const cy = (previous.y + y) / 2 + Math.cos(angle) * halfThickness;

    const body = scene.matter.add.rectangle(cx, cy, length, halfThickness * 2, {
      isStatic: true,
      angle,
      friction: 1,
      frictionStatic: 2,
      restitution: 0,
      label: 'terrain',
    });
    this.slabs.push({ body, x: cx });
  }

  /** Interpolated polyline height at a world x. Clamps outside the generated span. */
  heightAt(x: number): number {
    const points = this.points;
    if (points.length === 0) return this.baseY;
    if (x <= points[0].x) return points[0].y;

    const last = points[points.length - 1];
    if (x >= last.x) return last.y;

    const raw = (x - points[0].x) / this.step;
    const index = Phaser.Math.Clamp(Math.floor(raw), 0, points.length - 2);
    const a = points[index];
    const b = points[index + 1];
    if (!a || !b) return last.y;
    const t = (x - a.x) / (b.x - a.x);
    return a.y + (b.y - a.y) * t;
  }

  /** Drops physics slabs and old polyline points that are safely behind the car. */
  prune(scene: Phaser.Scene, beforeX: number): void {
    while (this.slabs.length > 0 && this.slabs[0].x + 70 < beforeX) {
      const slab = this.slabs.shift();
      if (slab) scene.matter.world.remove(slab.body);
    }
    while (this.points.length > 2 && this.points[1].x < beforeX) {
      this.points.shift();
    }
  }

  /** Deterministic scenery jitter per surface point index. */
  hash(index: number): number {
    const value = Math.sin(index * 127.1 + this.seed * 0.017) * 43758.5453;
    return value - Math.floor(value);
  }
}
