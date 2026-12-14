/**
 * World rules: gravity, surface friction, drag, fuel burn and the visual
 * identity of each chapter. Pure data so the differences are testable.
 */

import type { StagePalette, StageTerrain } from './stages';
import type { EnemyKind, NpcKind } from './enemies';

export const WORLD_IDS = ['earth', 'moon', 'mars', 'space', 'heaven', 'hell'] as const;
export type WorldId = (typeof WORLD_IDS)[number];

export type HazardKind = 'none' | 'meteor' | 'storm' | 'vents' | 'updraft';

export interface WorldPhysics {
  /** Matter gravity y for the whole scene. */
  gravity: number;
  /** Multiplier on terrain and tyre friction. */
  friction: number;
  /** Multiplier on speed-squared drag and the speed cap. */
  drag: number;
  /** Multiplier on fuel burn. */
  fuelBurn: number;
  /** Multiplier on mid-air rotation authority. */
  airControl: number;
}

export interface WorldSky {
  sunTint: number;
  sunScale: number;
  hillTint: number;
  cloudAlpha: number;
  cloudTint: number;
  /** 0 hides the star layer; 1 is a bright deep-space field. */
  starAlpha: number;
  /** Planet disc tint and scale; 0 hides it. */
  planetTint: number;
  planetScale: number;
  planetAlpha: number;
}

export interface WorldDef {
  id: WorldId;
  number: number;
  physics: WorldPhysics;
  palette: StagePalette;
  /** Base heightfield profile; chapters vary it per level. */
  terrain: StageTerrain;
  enemies: readonly EnemyKind[];
  enemySpacing: number;
  npc: NpcKind;
  npcSpacing: number;
  hazard: HazardKind;
  sky: WorldSky;
}

const palette = (
  deep: number,
  soil: number,
  soilEdge: number,
  grass: number,
  grassLight: number,
  speck: number,
  skyTint: number,
  hillTint: number,
  sunTint: number,
): StagePalette => ({ deep, soil, soilEdge, grass, grassLight, speck, skyTint, hillTint, sunTint });

export const WORLDS: Record<WorldId, WorldDef> = {
  earth: {
    id: 'earth',
    number: 1,
    physics: { gravity: 0.8, friction: 1, drag: 1, fuelBurn: 1, airControl: 1 },
    palette: palette(
      0x1c1728, 0x2b2139, 0x3a2d4d, 0x3fae74, 0x96f2b6, 0x453858,
      0xffffff, 0xffffff, 0xffffff,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 15.5,
      dropLimit: 30,
      ampBase: 50,
      ampMax: 205,
      rampStart: 900,
      rampLength: 6000,
      freq: [0.00115, 0.0031, 0.0085],
      weights: [0.82, 0.26, 0.08],
      crestSpacing: 1300,
      crestHeight: 20,
      crestVar: 18,
      crestSigma: 60,
      kickerSpacing: 1900,
      kickerStart: 700,
      kickerHeight: 78,
      kickerVar: 32,
      runUp: 190,
      lip: 45,
      friction: 1,
      seedOffset: 0,
    },
    enemies: ['crawler', 'wisp', 'gunner'],
    enemySpacing: 1600,
    npc: 'herder',
    npcSpacing: 2400,
    hazard: 'none',
    sky: {
      sunTint: 0xffffff,
      sunScale: 1,
      hillTint: 0xffffff,
      cloudAlpha: 0.45,
      cloudTint: 0xffffff,
      starAlpha: 0,
      planetTint: 0xffffff,
      planetScale: 1,
      planetAlpha: 0,
    },
  },
  moon: {
    id: 'moon',
    number: 2,
    physics: { gravity: 0.32, friction: 0.82, drag: 0.62, fuelBurn: 0.9, airControl: 1.18 },
    palette: palette(
      0x0b0f1a, 0x171d2a, 0x2a3245, 0xb9c4d6, 0xf4f8ff, 0x4b5568,
      0x8ea6c8, 0xaebdd4, 0xe6efff,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 11,
      dropLimit: 44,
      ampBase: 70,
      ampMax: 285,
      rampStart: 900,
      rampLength: 5200,
      freq: [0.00055, 0.0018, 0.0052],
      weights: [0.92, 0.18, 0.04],
      crestSpacing: 2400,
      crestHeight: 40,
      crestVar: 22,
      crestSigma: 140,
      kickerSpacing: 3300,
      kickerStart: 1100,
      kickerHeight: 132,
      kickerVar: 46,
      runUp: 300,
      lip: 90,
      friction: 0.82,
      seedOffset: 449,
    },
    enemies: ['wisp', 'crawler', 'drone'],
    enemySpacing: 1900,
    npc: 'astronaut',
    npcSpacing: 2600,
    hazard: 'none',
    sky: {
      sunTint: 0xdfe9ff,
      sunScale: 0.55,
      hillTint: 0x9aa9bd,
      cloudAlpha: 0,
      cloudTint: 0xffffff,
      starAlpha: 0.85,
      planetTint: 0x7fd0ff,
      planetScale: 1,
      planetAlpha: 0.9,
    },
  },
  mars: {
    id: 'mars',
    number: 3,
    physics: { gravity: 0.62, friction: 0.9, drag: 1.06, fuelBurn: 1.08, airControl: 1.1 },
    palette: palette(
      0x23100c, 0x391b13, 0x5c2e1d, 0xc8613a, 0xffb07a, 0x7a3a25,
      0xffb9a0, 0xd08a72, 0xffd0a0,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 14.5,
      dropLimit: 34,
      ampBase: 66,
      ampMax: 244,
      rampStart: 900,
      rampLength: 5000,
      freq: [0.0009, 0.0038, 0.011],
      weights: [0.78, 0.28, 0.12],
      crestSpacing: 1500,
      crestHeight: 30,
      crestVar: 20,
      crestSigma: 64,
      kickerSpacing: 2100,
      kickerStart: 900,
      kickerHeight: 96,
      kickerVar: 38,
      runUp: 220,
      lip: 60,
      friction: 0.9,
      seedOffset: 619,
    },
    enemies: ['gunner', 'hound', 'wisp'],
    enemySpacing: 1500,
    npc: 'settler',
    npcSpacing: 2300,
    hazard: 'storm',
    sky: {
      sunTint: 0xffc9a0,
      sunScale: 0.8,
      hillTint: 0xffa98a,
      cloudAlpha: 0.3,
      cloudTint: 0xffb898,
      starAlpha: 0.15,
      planetTint: 0xff9a70,
      planetScale: 0.55,
      planetAlpha: 0.55,
    },
  },
  space: {
    id: 'space',
    number: 4,
    physics: { gravity: 0.2, friction: 0.68, drag: 0.5, fuelBurn: 0.78, airControl: 1.4 },
    palette: palette(
      0x070914, 0x111527, 0x232a47, 0x5f7fd8, 0xbcd4ff, 0x3a4470,
      0x6f7fd6, 0x8194e8, 0xd8e6ff,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 20,
      dropLimit: 72,
      ampBase: 88,
      ampMax: 310,
      rampStart: 800,
      rampLength: 4600,
      freq: [0.00048, 0.0024, 0.0088],
      weights: [0.86, 0.24, 0.1],
      crestSpacing: 2800,
      crestHeight: 52,
      crestVar: 30,
      crestSigma: 150,
      kickerSpacing: 3600,
      kickerStart: 1200,
      kickerHeight: 145,
      kickerVar: 55,
      runUp: 320,
      lip: 100,
      friction: 0.68,
      seedOffset: 887,
    },
    enemies: ['drone', 'wisp', 'gunner'],
    enemySpacing: 1700,
    npc: 'trader',
    npcSpacing: 2700,
    hazard: 'meteor',
    sky: {
      sunTint: 0xbfe9ff,
      sunScale: 0.4,
      hillTint: 0x7f92e8,
      cloudAlpha: 0.16,
      cloudTint: 0xb8a8ff,
      starAlpha: 1,
      planetTint: 0xb68cff,
      planetScale: 1.6,
      planetAlpha: 0.55,
    },
  },
  heaven: {
    id: 'heaven',
    number: 5,
    physics: { gravity: 0.44, friction: 0.96, drag: 0.84, fuelBurn: 0.82, airControl: 1.25 },
    palette: palette(
      0x2a2140, 0x4b3a63, 0x7a5f8c, 0xf4e6c0, 0xfffbe8, 0xb9a0c6,
      0xfff2d0, 0xffe4b8, 0xfff8e0,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 13,
      dropLimit: 26,
      ampBase: 44,
      ampMax: 168,
      rampStart: 900,
      rampLength: 6000,
      freq: [0.0008, 0.0026, 0.0072],
      weights: [0.9, 0.2, 0.05],
      crestSpacing: 1150,
      crestHeight: 18,
      crestVar: 12,
      crestSigma: 70,
      kickerSpacing: 2500,
      kickerStart: 1000,
      kickerHeight: 108,
      kickerVar: 30,
      runUp: 260,
      lip: 70,
      friction: 0.96,
      seedOffset: 1091,
    },
    enemies: ['seraph', 'wisp', 'drone'],
    enemySpacing: 1900,
    npc: 'herald',
    npcSpacing: 2500,
    hazard: 'updraft',
    sky: {
      sunTint: 0xfff4cc,
      sunScale: 1.25,
      hillTint: 0xfff0d0,
      cloudAlpha: 0.8,
      cloudTint: 0xfff6e0,
      starAlpha: 0.2,
      planetTint: 0xffffff,
      planetScale: 0.8,
      planetAlpha: 0.35,
    },
  },
  hell: {
    id: 'hell',
    number: 6,
    physics: { gravity: 1.02, friction: 1.12, drag: 1.16, fuelBurn: 1.2, airControl: 0.9 },
    palette: palette(
      0x160708, 0x2a0d10, 0x4a1518, 0xd63c22, 0xff9a3c, 0x6b1e1c,
      0xff7a58, 0xb83a2e, 0xff9c60,
    ),
    terrain: {
      step: 22,
      baseY: 460,
      slopeLimit: 22,
      dropLimit: 58,
      ampBase: 82,
      ampMax: 282,
      rampStart: 800,
      rampLength: 4200,
      freq: [0.0017, 0.0056, 0.0165],
      weights: [0.66, 0.36, 0.2],
      crestSpacing: 760,
      crestHeight: 38,
      crestVar: 24,
      crestSigma: 34,
      kickerSpacing: 1080,
      kickerStart: 620,
      kickerHeight: 124,
      kickerVar: 48,
      runUp: 130,
      lip: 28,
      friction: 1.12,
      seedOffset: 1307,
    },
    enemies: ['imp', 'hound', 'gunner'],
    enemySpacing: 1280,
    npc: 'soul',
    npcSpacing: 2200,
    hazard: 'vents',
    sky: {
      sunTint: 0xff5a3c,
      sunScale: 1.1,
      hillTint: 0xc05040,
      cloudAlpha: 0.55,
      cloudTint: 0x8a2a22,
      starAlpha: 0,
      planetTint: 0xffffff,
      planetScale: 1,
      planetAlpha: 0,
    },
  },
};

export function isWorldId(value: unknown): value is WorldId {
  return typeof value === 'string' && (WORLD_IDS as readonly string[]).includes(value);
}

export function worldById(value: unknown): WorldDef {
  return isWorldId(value) ? WORLDS[value] : WORLDS.earth;
}

export function worldIndex(value: unknown): number {
  return WORLD_IDS.indexOf(worldById(value).id);
}
