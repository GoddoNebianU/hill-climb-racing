/**
 * Stage roster and terrain shaping. Pure data + math only: no Phaser import,
 * so the unlock chain and the height profile stay unit-testable.
 */

export const STAGE_IDS = ['meadows', 'dunes', 'canyon', 'alpine', 'volcano'] as const;
export type StageId = (typeof STAGE_IDS)[number];

export interface StageTerrain {
  step: number;
  baseY: number;
  /** Maximum climb per step; keeps hills drivable. */
  slopeLimit: number;
  /** Maximum fall per step; higher values make launchable cliffs. */
  dropLimit: number;
  /** Noise amplitude before and after the distance ramp. */
  ampBase: number;
  ampMax: number;
  rampStart: number;
  rampLength: number;
  /** Frequencies and weights of the three noise octaves. */
  freq: readonly [number, number, number];
  weights: readonly [number, number, number];
  crestSpacing: number;
  crestHeight: number;
  crestVar: number;
  crestSigma: number;
  kickerSpacing: number;
  kickerStart: number;
  kickerHeight: number;
  kickerVar: number;
  runUp: number;
  lip: number;
  /** Ground friction handed to the static terrain slabs. */
  friction: number;
  seedOffset: number;
}

export interface StagePalette {
  deep: number;
  soil: number;
  soilEdge: number;
  grass: number;
  grassLight: number;
  speck: number;
  /** Multiplied over the backdrop layers; 0xffffff leaves the art untouched. */
  skyTint: number;
  hillTint: number;
  sunTint: number;
}

/** Anything the heightfield can render, including campaign levels. */
export interface TerrainTheme {
  id: string;
  terrain: StageTerrain;
  palette: StagePalette;
}

export interface StageDef extends TerrainTheme {
  id: StageId;
  number: number;
  unlock: { previous: StageId | null; meters: number };
}

function stage(
  id: StageId,
  number: number,
  terrain: StageTerrain,
  palette: StagePalette,
  unlock: StageDef['unlock'],
): StageDef {
  return { id, number, terrain, palette, unlock };
}

export const STAGES: Record<StageId, StageDef> = {
  meadows: stage(
    'meadows',
    1,
    {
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
    {
      deep: 0x1c1728,
      soil: 0x2b2139,
      soilEdge: 0x3a2d4d,
      grass: 0x3fae74,
      grassLight: 0x96f2b6,
      speck: 0x453858,
      skyTint: 0xffffff,
      hillTint: 0xffffff,
      sunTint: 0xffffff,
    },
    { previous: null, meters: 0 },
  ),

  dunes: stage(
    'dunes',
    2,
    {
      step: 22,
      baseY: 460,
      slopeLimit: 12.5,
      dropLimit: 22,
      ampBase: 60,
      ampMax: 240,
      rampStart: 900,
      rampLength: 5000,
      freq: [0.00062, 0.0022, 0.006],
      weights: [0.9, 0.2, 0.04],
      crestSpacing: 2100,
      crestHeight: 28,
      crestVar: 16,
      crestSigma: 110,
      kickerSpacing: 2800,
      kickerStart: 1100,
      kickerHeight: 95,
      kickerVar: 35,
      runUp: 260,
      lip: 80,
      friction: 0.95,
      seedOffset: 137,
    },
    {
      deep: 0x2a1b14,
      soil: 0x3c2a1c,
      soilEdge: 0x5a4029,
      grass: 0xd8a45a,
      grassLight: 0xffe0a0,
      speck: 0x7a5836,
      skyTint: 0xffd9b0,
      hillTint: 0xffc9a0,
      sunTint: 0xffe0b0,
    },
    { previous: 'meadows', meters: 120 },
  ),

  canyon: stage(
    'canyon',
    3,
    {
      step: 22,
      baseY: 460,
      slopeLimit: 17.5,
      dropLimit: 40,
      ampBase: 55,
      ampMax: 215,
      rampStart: 900,
      rampLength: 5500,
      freq: [0.0013, 0.0042, 0.0125],
      weights: [0.7, 0.3, 0.14],
      crestSpacing: 950,
      crestHeight: 26,
      crestVar: 20,
      crestSigma: 42,
      kickerSpacing: 1500,
      kickerStart: 820,
      kickerHeight: 85,
      kickerVar: 40,
      runUp: 150,
      lip: 35,
      friction: 1.02,
      seedOffset: 311,
    },
    {
      deep: 0x2a1219,
      soil: 0x3d1e22,
      soilEdge: 0x5c2c30,
      grass: 0xb6543e,
      grassLight: 0xffb08a,
      speck: 0x6b3630,
      skyTint: 0xffc2ac,
      hillTint: 0xffa38a,
      sunTint: 0xffcfa8,
    },
    { previous: 'dunes', meters: 220 },
  ),

  alpine: stage(
    'alpine',
    4,
    {
      step: 22,
      baseY: 460,
      slopeLimit: 16.5,
      dropLimit: 30,
      ampBase: 65,
      ampMax: 235,
      rampStart: 900,
      rampLength: 5800,
      freq: [0.001, 0.0027, 0.0105],
      weights: [0.78, 0.3, 0.1],
      crestSpacing: 1600,
      crestHeight: 24,
      crestVar: 22,
      crestSigma: 55,
      kickerSpacing: 2300,
      kickerStart: 950,
      kickerHeight: 105,
      kickerVar: 40,
      runUp: 210,
      lip: 55,
      friction: 0.74,
      seedOffset: 487,
    },
    {
      deep: 0x1a2733,
      soil: 0x263a47,
      soilEdge: 0x355061,
      grass: 0xbfe3f5,
      grassLight: 0xffffff,
      speck: 0x4c6880,
      skyTint: 0xd8ecff,
      hillTint: 0xc8e2f2,
      sunTint: 0xeaf4ff,
    },
    { previous: 'canyon', meters: 320 },
  ),

  volcano: stage(
    'volcano',
    5,
    {
      step: 22,
      baseY: 460,
      slopeLimit: 19,
      dropLimit: 46,
      ampBase: 75,
      ampMax: 260,
      rampStart: 900,
      rampLength: 4800,
      freq: [0.0015, 0.0048, 0.014],
      weights: [0.72, 0.34, 0.16],
      crestSpacing: 820,
      crestHeight: 34,
      crestVar: 22,
      crestSigma: 36,
      kickerSpacing: 1250,
      kickerStart: 640,
      kickerHeight: 100,
      kickerVar: 45,
      runUp: 140,
      lip: 30,
      friction: 1.04,
      seedOffset: 733,
    },
    {
      deep: 0x1a1012,
      soil: 0x2a1719,
      soilEdge: 0x3c2325,
      grass: 0xd4562f,
      grassLight: 0xffb347,
      speck: 0x7a2f24,
      skyTint: 0xffb0a0,
      hillTint: 0xd08a80,
      sunTint: 0xffb070,
    },
    { previous: 'alpine', meters: 440 },
  ),
};

export const STAGE_BY_ID: Record<StageId, StageDef> = STAGES;

export function isStageId(value: unknown): value is StageId {
  return typeof value === 'string' && (STAGE_IDS as readonly string[]).includes(value);
}

export function stageById(value: unknown): StageDef {
  return isStageId(value) ? STAGES[value] : STAGES.meadows;
}

export function stageIndex(value: unknown): number {
  const id = stageById(value).id;
  return STAGE_IDS.indexOf(id);
}

export type StageBests = Partial<Record<StageId, number>>;

/** The first stage is always open; later ones need a distance on the previous one. */
export function isStageUnlocked(bests: StageBests | undefined, value: unknown): boolean {
  const def = stageById(value);
  const previous = def.unlock.previous;
  if (!previous) return true;
  const best = bests?.[previous];
  return typeof best === 'number' && Number.isFinite(best) && best >= def.unlock.meters;
}

/** Lowest best the stage demands, for the locked-card hint. */
export function stageUnlockTarget(def: StageDef): { previous: StageDef; meters: number } | null {
  const previous = def.unlock.previous;
  if (!previous) return null;
  return { previous: STAGES[previous], meters: def.unlock.meters };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Height of a stage's surface at world x. Mirrors the visual polyline and the
 * physics slabs, so tests can assert stage shape without a browser.
 */
export function profileHeight(
  stage: TerrainTheme,
  noise: (x: number, y: number) => number,
  x: number,
): number {
  const s = stage.terrain;
  const ramp = clamp((x - s.rampStart) / s.rampLength, 0, 1);
  const amp = s.ampBase + (s.ampMax - s.ampBase) * ramp;
  const n1 = noise(x * s.freq[0], 1.7);
  const n2 = noise(x * s.freq[1], 5.1);
  const n3 = noise(x * s.freq[2], 9.4);
  const raw = s.baseY - amp * (n1 * s.weights[0] + n2 * s.weights[1] + n3 * s.weights[2]);
  const start = clamp((x - 620) / 1000, 0, 1);

  const crestOffset = (((x % s.crestSpacing) + s.crestSpacing) % s.crestSpacing) - s.crestSpacing / 2;
  const crestWave = 0.5 + 0.5 * Math.sin(Math.floor(x / s.crestSpacing) * 2.399);
  const crestHeight = s.crestHeight + s.crestVar * crestWave;
  const crest = Math.exp(-(crestOffset * crestOffset) / (2 * s.crestSigma * s.crestSigma)) * crestHeight;

  const kickerPhase = (((x - s.kickerStart) % s.kickerSpacing) + s.kickerSpacing) % s.kickerSpacing;
  const kickerHeight = s.kickerHeight + s.kickerVar * (0.5 + 0.5 * Math.sin(Math.floor((x - s.kickerStart) / s.kickerSpacing) * 3.1 + 0.7));
  let kicker = 0;
  if (kickerPhase > 200 && kickerPhase <= 200 + s.runUp) {
    kicker = smoothstep((kickerPhase - 200) / s.runUp) * kickerHeight;
  } else if (kickerPhase > 200 + s.runUp && kickerPhase <= 200 + s.runUp + s.lip) {
    kicker = kickerHeight * (1 - (kickerPhase - 200 - s.runUp) / s.lip);
  }

  return s.baseY + (raw - s.baseY) * start - crest * start - kicker * start;
}
