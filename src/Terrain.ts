import type * as Phaser from 'phaser';
import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';
import { clamp } from './math';
import { profileHeight, type StageTerrain, type TerrainTheme } from './stages';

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
 * Endless heightfield shaped by a stage profile. The polyline drives both the
 * visual fill and a chain of thin static slabs fed to Matter, so the car can
 * never tunnel through a seam.
 */
export class Terrain {
  readonly step: number;
  readonly baseY: number;
  readonly points: SurfacePoint[] = [];

  private readonly stage: TerrainTheme;
  private readonly noise: NoiseFunction2D;
  private readonly slabs: { body: MatterJS.BodyType; x: number }[] = [];
  private readonly seed: number;

  constructor(seed: number, stage: TerrainTheme) {
    this.seed = seed;
    this.stage = stage;
    const terrain: StageTerrain = stage.terrain;
    this.step = terrain.step;
    this.baseY = stage.terrain.baseY;
    this.noise = createNoise2D(mulberry32(Math.floor(seed + stage.terrain.seedOffset)));
  }

  get maxX(): number {
    return this.points.length === 0 ? -Infinity : this.points[this.points.length - 1].x;
  }

  /** Extends the heightfield and its physics slabs until `untilX` is covered. */
  ensure(scene: Phaser.Scene, untilX: number): void {
    if (this.points.length === 0) {
      this.pushPoint(scene, -1200, profileHeight(this.stage, this.noise, -1200));
    }

    while (this.maxX < untilX) {
      const last = this.points[this.points.length - 1];
      const x = last.x + this.step;
      const desired = profileHeight(this.stage, this.noise, x);
      const rise = this.stage.terrain.slopeLimit;
      const drop = this.stage.terrain.dropLimit;
      const y = clamp(desired, last.y - rise, last.y + drop);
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
      friction: this.stage.terrain.friction,
      frictionStatic: Math.min(2.4, 1.6 * this.stage.terrain.friction),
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
    const index = clamp(Math.floor(raw), 0, points.length - 2);
    const a = points[index];
    const b = points[index + 1];
    if (!a || !b) return last.y;
    const t = (x - a.x) / (b.x - a.x);
    return a.y + (b.y - a.y) * t;
  }

  /** Slope of the surface at x, for camera framing and landing checks. */
  slopeAt(x: number): number {
    const left = this.heightAt(x - 12);
    const right = this.heightAt(x + 12);
    return Math.atan2(right - left, 24);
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
