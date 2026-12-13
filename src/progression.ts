/**
 * Pure progression model: garage economy, vehicle specs and run settlement.
 * No DOM or Phaser imports, so the balance rules stay unit-testable.
 */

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

export const BASE_WHEEL_RADIUS = 24;
export const BASE_CHASSIS_DENSITY = 0.0019;
export const BASE_WHEEL_DENSITY = 0.0026;
export const BASE_SUSPENSION_STIFFNESS = 0.28;

export type VehicleId = 'jeep' | 'truck';

export interface VehicleDef {
  /** Mass multiplier applied to chassis and wheels. */
  weight: number;
  /** Half the axle track, in world pixels. */
  axleX: number;
  /** Wheel angular drive target, relative to the jeep. */
  topSpeed: number;
  /** Mid-air rotation authority; lower means harder to flip. */
  airControl: number;
  /** Baseline suspension stiffness multiplier. */
  suspension: number;
}

export const VEHICLES: Record<VehicleId, VehicleDef> = {
  jeep: { weight: 1, axleX: 36, topSpeed: 1, airControl: 1, suspension: 1 },
  truck: { weight: 1.22, axleX: 40, topSpeed: 0.92, airControl: 0.82, suspension: 1.12 },
};

export interface ProgressData {
  totalCoins: number;
  upgrades: Record<UpgradeKind, number>;
  vehicle: VehicleId;
  bests: Record<VehicleId, number>;
}

export interface VehicleSpec {
  id: VehicleId;
  wheelRadius: number;
  axleX: number;
  chassisDensity: number;
  wheelDensity: number;
  suspensionStiffness: number;
  torque: number;
  topSpeed: number;
  airControl: number;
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

export function createDefaultProgress(): ProgressData {
  return {
    totalCoins: 0,
    upgrades: { engine: 0, wheels: 0, suspension: 0 },
    vehicle: 'jeep',
    bests: { jeep: 0, truck: 0 },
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

/** Repairs partial, corrupt or pre-economy saves without discarding progress. */
export function normalizeProgress(raw: unknown, legacyBest = 0): ProgressData {
  const data = record(raw);
  const upgradesRaw = record(data.upgrades);
  const bestsRaw = record(data.bests);
  const legacy = Math.max(0, Math.floor(finiteOr(legacyBest, 0)));

  return {
    totalCoins: Math.max(0, Math.floor(finiteOr(data.totalCoins, 0))),
    upgrades: {
      engine: clampLevel(finiteOr(upgradesRaw.engine, 0)),
      wheels: clampLevel(finiteOr(upgradesRaw.wheels, 0)),
      suspension: clampLevel(finiteOr(upgradesRaw.suspension, 0)),
    },
    vehicle: data.vehicle === 'truck' ? 'truck' : 'jeep',
    bests: {
      jeep: Math.max(legacy, Math.floor(finiteOr(bestsRaw.jeep, 0))),
      truck: Math.max(0, Math.floor(finiteOr(bestsRaw.truck, 0))),
    },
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
  return { ...progress, vehicle: vehicle === 'truck' ? 'truck' : 'jeep' };
}

export function setVehicleBest(progress: ProgressData, vehicle: VehicleId, meters: number): ProgressData {
  const best = Number.isFinite(meters) ? Math.max(0, Math.floor(meters)) : 0;
  if (best <= progress.bests[vehicle]) return progress;
  return { ...progress, bests: { ...progress.bests, [vehicle]: best } };
}

export function vehicleSpec(progress: ProgressData): VehicleSpec {
  const def = VEHICLES[progress.vehicle] ?? VEHICLES.jeep;
  const engine = clampLevel(progress.upgrades.engine);
  const wheels = clampLevel(progress.upgrades.wheels);
  const suspension = clampLevel(progress.upgrades.suspension);

  return {
    id: def === VEHICLES.truck ? 'truck' : 'jeep',
    wheelRadius: BASE_WHEEL_RADIUS * (WHEEL_RADIUS_SCALE[wheels] ?? 1),
    axleX: def.axleX,
    chassisDensity: BASE_CHASSIS_DENSITY * def.weight,
    wheelDensity: BASE_WHEEL_DENSITY * def.weight,
    suspensionStiffness: Math.min(
      0.9,
      BASE_SUSPENSION_STIFFNESS * (SUSPENSION_STIFFNESS_SCALE[suspension] ?? 1) * def.suspension,
    ),
    torque: ENGINE_TORQUE[engine] ?? 1,
    topSpeed: def.topSpeed,
    airControl: def.airControl,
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
