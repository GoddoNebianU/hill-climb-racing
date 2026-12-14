/**
 * Pure progression model: garage economy, vehicle specs, stage records and run
 * settlement. No DOM or Phaser imports, so the balance rules stay unit-testable.
 */

import {
  STAGE_IDS,
  isStageId,
  isStageUnlocked,
  stageById,
  type StageId,
} from './stages';

export const UPGRADE_KINDS = ['engine', 'wheels', 'suspension'] as const;
export type UpgradeKind = (typeof UPGRADE_KINDS)[number];

export const MAX_UPGRADE_LEVEL = 3;
export const UPGRADE_COSTS = [150, 400, 900] as const;

/** Torque multiplier per engine level (0..3). */
export const ENGINE_TORQUE = [1, 1.1, 1.25, 1.45] as const;
/** Wheel radius multiplier per wheel level. */
export const WHEEL_RADIUS_SCALE = [1, 1.05, 1.1, 1.15] as const;
/** Suspension stiffness multiplier per suspension level. */
export const SUSPENSION_STIFFNESS_SCALE = [1, 1.1, 1.2, 1.3] as const;

export const BASE_WHEEL_RADIUS = 21;
export const BASE_CHASSIS_DENSITY = 0.0017;
export const BASE_WHEEL_DENSITY = 0.0028;
export const BASE_SUSPENSION_STIFFNESS = 0.3;
/** Target cruise speed for the jeep, in world px per physics step. */
export const BASE_TOP_SPEED = 10.6;

export const VEHICLE_IDS = ['jeep', 'pickup', 'buggy', 'monster', 'rally'] as const;
export type VehicleId = (typeof VEHICLE_IDS)[number];

export function isVehicleId(value: unknown): value is VehicleId {
  return typeof value === 'string' && (VEHICLE_IDS as readonly string[]).includes(value);
}

export interface VehicleRatings {
  power: number;
  grip: number;
  air: number;
}

export interface VehicleDef {
  /** Long chassis box in world pixels; art matches it exactly. */
  bodyW: number;
  bodyH: number;
  /** Half the axle track, in world pixels. */
  axleX: number;
  wheelRadius: number;
  /** Wheel centre below the chassis centre. */
  wheelDrop: number;
  headX: number;
  headY: number;
  /** Density multiplier applied to chassis and wheels. */
  mass: number;
  /** Target cruise speed, in world px per physics step. */
  topSpeed: number;
  /** Engine strength; scales acceleration and low-speed pull. */
  torque: number;
  /** Mid-air rotation authority; lower means harder to flip. */
  airControl: number;
  /** Baseline suspension stiffness multiplier. */
  suspension: number;
  /** Tyre grip multiplier. */
  grip: number;
  ratings: VehicleRatings;
}

export const VEHICLES: Record<VehicleId, VehicleDef> = {
  jeep: {
    bodyW: 176,
    bodyH: 42,
    axleX: 66,
    wheelRadius: 21,
    wheelDrop: 28,
    headX: -22,
    headY: -31,
    mass: 1,
    topSpeed: BASE_TOP_SPEED,
    torque: 1,
    airControl: 1,
    suspension: 1,
    grip: 1,
    ratings: { power: 3, grip: 3, air: 3 },
  },
  pickup: {
    bodyW: 196,
    bodyH: 46,
    axleX: 74,
    wheelRadius: 23,
    wheelDrop: 30,
    headX: -6,
    headY: -22,
    mass: 1.2,
    topSpeed: BASE_TOP_SPEED * 0.92,
    torque: 1.12,
    airControl: 0.8,
    suspension: 1.15,
    grip: 1.06,
    ratings: { power: 3, grip: 4, air: 2 },
  },
  buggy: {
    bodyW: 156,
    bodyH: 36,
    axleX: 58,
    wheelRadius: 25,
    wheelDrop: 22,
    headX: -14,
    headY: -28,
    mass: 0.82,
    topSpeed: BASE_TOP_SPEED * 1.03,
    torque: 0.96,
    airControl: 1.25,
    suspension: 0.82,
    grip: 0.94,
    ratings: { power: 3, grip: 2, air: 5 },
  },
  monster: {
    bodyW: 184,
    bodyH: 52,
    axleX: 70,
    wheelRadius: 33,
    wheelDrop: 34,
    headX: -12,
    headY: -22,
    mass: 1.5,
    topSpeed: BASE_TOP_SPEED * 0.84,
    torque: 1.3,
    airControl: 0.72,
    suspension: 1.3,
    grip: 1.18,
    ratings: { power: 5, grip: 5, air: 1 },
  },
  rally: {
    bodyW: 168,
    bodyH: 34,
    axleX: 64,
    wheelRadius: 18,
    wheelDrop: 20,
    headX: -8,
    headY: -18,
    mass: 0.72,
    topSpeed: BASE_TOP_SPEED * 1.15,
    torque: 0.9,
    airControl: 1.1,
    suspension: 0.9,
    grip: 0.98,
    ratings: { power: 4, grip: 3, air: 4 },
  },
};

export interface ProgressData {
  totalCoins: number;
  upgrades: Record<UpgradeKind, number>;
  vehicle: VehicleId;
  bests: Record<VehicleId, number>;
  stage: StageId;
  stageBests: Record<StageId, number>;
}

export interface VehicleSpec {
  id: VehicleId;
  bodyW: number;
  bodyH: number;
  wheelRadius: number;
  axleX: number;
  wheelDrop: number;
  headX: number;
  headY: number;
  chassisDensity: number;
  wheelDensity: number;
  suspensionStiffness: number;
  torque: number;
  topSpeed: number;
  airControl: number;
  grip: number;
}

export interface RunTally {
  coins: number;
  banked: boolean;
}

export interface BankResult {
  progress: ProgressData;
  tally: RunTally;
  added: number;
  total: number;
}

function emptyVehicleBests(): Record<VehicleId, number> {
  return { jeep: 0, pickup: 0, buggy: 0, monster: 0, rally: 0 };
}

function emptyStageBests(): Record<StageId, number> {
  return { meadows: 0, dunes: 0, canyon: 0, alpine: 0, volcano: 0 };
}

export function createDefaultProgress(): ProgressData {
  return {
    totalCoins: 0,
    upgrades: { engine: 0, wheels: 0, suspension: 0 },
    vehicle: 'jeep',
    bests: emptyVehicleBests(),
    stage: 'meadows',
    stageBests: emptyStageBests(),
  };
}

export function clampLevel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(value)));
}

function finiteOr(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function positiveMeters(value: unknown): number {
  return Math.max(0, Math.floor(finiteOr(value, 0)));
}

/** Repairs partial, corrupt or pre-economy saves without discarding progress. */
export function normalizeProgress(raw: unknown, legacyBest = 0): ProgressData {
  const data = record(raw);
  const upgradesRaw = record(data.upgrades);
  const bestsRaw = record(data.bests);
  const stageBestsRaw = record(data.stageBests);
  const legacy = positiveMeters(legacyBest);

  const bests = emptyVehicleBests();
  for (const id of VEHICLE_IDS) bests[id] = positiveMeters(bestsRaw[id]);
  bests.jeep = Math.max(legacy, bests.jeep);

  const stageBests = emptyStageBests();
  for (const id of STAGE_IDS) stageBests[id] = positiveMeters(stageBestsRaw[id]);

  const stage = isStageId(data.stage) ? data.stage : 'meadows';
  const vehicle = isVehicleId(data.vehicle) ? data.vehicle : 'jeep';

  return {
    totalCoins: positiveMeters(data.totalCoins),
    upgrades: {
      engine: clampLevel(finiteOr(upgradesRaw.engine, 0)),
      wheels: clampLevel(finiteOr(upgradesRaw.wheels, 0)),
      suspension: clampLevel(finiteOr(upgradesRaw.suspension, 0)),
    },
    vehicle,
    bests,
    // Keep the saved stage even if the save no longer proves the unlock: the
    // player may have earned it in a session that was not written back.
    stage,
    stageBests,
  };
}

export function upgradeCost(_kind: UpgradeKind, level: number): number | null {
  const current = clampLevel(level);
  if (current >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_COSTS[current] ?? null;
}

/** Current and next multiplier/level labels for a garage card. */
export function upgradeEffect(kind: UpgradeKind, level: number): { current: number; next: number } {
  const table =
    kind === 'engine' ? ENGINE_TORQUE : kind === 'wheels' ? WHEEL_RADIUS_SCALE : SUSPENSION_STIFFNESS_SCALE;
  const current = clampLevel(level);
  const next = Math.min(MAX_UPGRADE_LEVEL, current + 1);
  return { current: table[current] ?? 1, next: table[next] ?? 1 };
}

export function purchaseUpgrade(progress: ProgressData, kind: UpgradeKind): ProgressData | null {
  const level = clampLevel(progress.upgrades[kind]);
  const cost = upgradeCost(kind, level);
  if (cost === null || progress.totalCoins < cost) return null;

  return {
    ...progress,
    totalCoins: progress.totalCoins - cost,
    upgrades: { ...progress.upgrades, [kind]: level + 1 },
  };
}

export function selectVehicle(progress: ProgressData, vehicle: VehicleId): ProgressData {
  if (!isVehicleId(vehicle)) return progress;
  return { ...progress, vehicle };
}

export function setVehicleBest(progress: ProgressData, vehicle: VehicleId, meters: number): ProgressData {
  if (!isVehicleId(vehicle)) return progress;
  const best = positiveMeters(meters);
  if (best <= progress.bests[vehicle]) return progress;
  return { ...progress, bests: { ...progress.bests, [vehicle]: best } };
}

export function selectStage(progress: ProgressData, stage: StageId): ProgressData {
  if (!isStageId(stage)) return progress;
  return { ...progress, stage };
}

export function isStageUnlockedFor(progress: Pick<ProgressData, 'stageBests'>, stage: StageId): boolean {
  return isStageUnlocked(progress.stageBests, stage);
}

export function setStageBest(progress: ProgressData, stage: StageId, meters: number): ProgressData {
  const id = stageById(stage).id;
  const best = positiveMeters(meters);
  if (best <= progress.stageBests[id]) return progress;
  return { ...progress, stageBests: { ...progress.stageBests, [id]: best } };
}

export function vehicleSpec(progress: ProgressData): VehicleSpec {
  const def = VEHICLES[isVehicleId(progress.vehicle) ? progress.vehicle : 'jeep'];
  const engine = clampLevel(progress.upgrades.engine);
  const wheels = clampLevel(progress.upgrades.wheels);
  const suspension = clampLevel(progress.upgrades.suspension);
  const torque = ENGINE_TORQUE[engine] ?? 1;

  return {
    id: isVehicleId(progress.vehicle) ? progress.vehicle : 'jeep',
    bodyW: def.bodyW,
    bodyH: def.bodyH,
    wheelRadius: def.wheelRadius * (WHEEL_RADIUS_SCALE[wheels] ?? 1),
    axleX: def.axleX,
    wheelDrop: def.wheelDrop,
    headX: def.headX,
    headY: def.headY,
    chassisDensity: BASE_CHASSIS_DENSITY * def.mass,
    wheelDensity: BASE_WHEEL_DENSITY * def.mass,
    suspensionStiffness: Math.min(
      0.95,
      BASE_SUSPENSION_STIFFNESS * (SUSPENSION_STIFFNESS_SCALE[suspension] ?? 1) * def.suspension,
    ),
    torque,
    topSpeed: def.topSpeed * (0.94 + 0.06 * torque),
    airControl: def.airControl,
    grip: def.grip,
  };
}

export function createRunTally(): RunTally {
  return { coins: 0, banked: false };
}

/** Counts a collected coin once; a settled tally ignores late pickups. */
export function tallyCoin(tally: RunTally): void {
  if (!tally.banked) tally.coins += 1;
}

/**
 * Credits this run's coins exactly once. Calling it again with the returned
 * tally cannot double-count the same run.
 */
export function bankRunCoins(progress: ProgressData, tally: RunTally): BankResult {
  if (tally.banked) {
    return { progress, tally, added: 0, total: progress.totalCoins };
  }

  const added = Number.isFinite(tally.coins) ? Math.max(0, Math.floor(tally.coins)) : 0;
  const total = progress.totalCoins + added;
  return {
    progress: { ...progress, totalCoins: total },
    tally: { ...tally, banked: true },
    added,
    total,
  };
}
