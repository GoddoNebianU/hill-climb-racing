/**
 * Vehicle catalog and spec resolution. Pure data + math: no Phaser or DOM
 * imports, so garage stats, handling families and the aether transformation
 * stay unit-testable.
 */

export const UPGRADE_KINDS = ['engine', 'wheels', 'suspension'] as const;
export type UpgradeKind = (typeof UPGRADE_KINDS)[number];

export const MAX_UPGRADE_LEVEL = 3;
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

export const VEHICLE_IDS = [
  'jeep',
  'pickup',
  'buggy',
  'monster',
  'rally',
  'spider',
  'horse',
  'cloud',
  'alien',
  'broom',
  'rocket',
] as const;
export type VehicleId = (typeof VEHICLE_IDS)[number];

export function isVehicleId(value: unknown): value is VehicleId {
  return typeof value === 'string' && (VEHICLE_IDS as readonly string[]).includes(value);
}

/**
 * How the vehicle meets the ground.
 * - wheel: two driven tyres (the original cars)
 * - walker: two feet, slow but climbing
 * - gallop: hoofed, pulses forward in strides
 * - hover: no ground contact, floats a fixed height above the terrain
 * - thrust: wheels plus a jet that adds force and lift
 */
export type Locomotion = 'wheel' | 'walker' | 'gallop' | 'hover' | 'thrust';

export type WeaponId = 'bolt' | 'venom' | 'shard' | 'star' | 'plasma' | 'hex' | 'rocket';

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
  kind: Locomotion;
  weapon: WeaponId;
  /** Hover altitude above the surface, in world pixels. */
  hoverHeight: number;
  /** Whether a driver sprite is drawn above the body. */
  rider: boolean;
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
    kind: 'wheel',
    weapon: 'bolt',
    hoverHeight: 46,
    rider: true,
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
    kind: 'wheel',
    weapon: 'bolt',
    hoverHeight: 50,
    rider: true,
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
    kind: 'wheel',
    weapon: 'bolt',
    hoverHeight: 44,
    rider: true,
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
    kind: 'wheel',
    weapon: 'bolt',
    hoverHeight: 54,
    rider: true,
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
    kind: 'wheel',
    weapon: 'bolt',
    hoverHeight: 42,
    rider: true,
  },
  spider: {
    bodyW: 168,
    bodyH: 42,
    axleX: 64,
    wheelRadius: 16,
    wheelDrop: 44,
    headX: -6,
    headY: -20,
    mass: 0.9,
    topSpeed: BASE_TOP_SPEED * 0.8,
    torque: 1.35,
    airControl: 0.66,
    suspension: 1.45,
    grip: 1.32,
    ratings: { power: 4, grip: 5, air: 2 },
    kind: 'walker',
    weapon: 'venom',
    hoverHeight: 52,
    rider: false,
  },
  horse: {
    bodyW: 184,
    bodyH: 42,
    axleX: 64,
    wheelRadius: 16,
    wheelDrop: 34,
    headX: 58,
    headY: -34,
    mass: 0.84,
    topSpeed: BASE_TOP_SPEED * 1.12,
    torque: 0.9,
    airControl: 0.94,
    suspension: 0.96,
    grip: 0.86,
    ratings: { power: 3, grip: 2, air: 4 },
    kind: 'gallop',
    weapon: 'shard',
    hoverHeight: 46,
    rider: true,
  },
  cloud: {
    bodyW: 152,
    bodyH: 34,
    axleX: 48,
    wheelRadius: 12,
    wheelDrop: 26,
    headX: 4,
    headY: -23,
    mass: 0.55,
    topSpeed: BASE_TOP_SPEED * 1.04,
    torque: 0.86,
    airControl: 1.5,
    suspension: 1,
    grip: 0.4,
    ratings: { power: 3, grip: 1, air: 5 },
    kind: 'hover',
    weapon: 'star',
    hoverHeight: 74,
    rider: true,
  },
  alien: {
    bodyW: 164,
    bodyH: 40,
    axleX: 56,
    wheelRadius: 14,
    wheelDrop: 28,
    headX: -2,
    headY: -22,
    mass: 0.76,
    topSpeed: BASE_TOP_SPEED * 0.94,
    torque: 0.98,
    airControl: 1.32,
    suspension: 1.15,
    grip: 0.62,
    ratings: { power: 4, grip: 2, air: 4 },
    kind: 'hover',
    weapon: 'plasma',
    hoverHeight: 58,
    rider: false,
  },
  broom: {
    bodyW: 148,
    bodyH: 26,
    axleX: 50,
    wheelRadius: 11,
    wheelDrop: 22,
    headX: 18,
    headY: -20,
    mass: 0.5,
    topSpeed: BASE_TOP_SPEED * 1.28,
    torque: 0.8,
    airControl: 1.62,
    suspension: 1,
    grip: 0.36,
    ratings: { power: 4, grip: 1, air: 5 },
    kind: 'hover',
    weapon: 'hex',
    hoverHeight: 68,
    rider: true,
  },
  rocket: {
    bodyW: 188,
    bodyH: 36,
    axleX: 64,
    wheelRadius: 16,
    wheelDrop: 26,
    headX: 0,
    headY: -21,
    mass: 0.96,
    topSpeed: BASE_TOP_SPEED * 1.3,
    torque: 1.45,
    airControl: 0.9,
    suspension: 0.86,
    grip: 0.92,
    ratings: { power: 5, grip: 3, air: 3 },
    kind: 'thrust',
    weapon: 'rocket',
    hoverHeight: 44,
    rider: true,
  },
};

export interface VehicleLoadout {
  vehicle: VehicleId;
  upgrades: Record<UpgradeKind, number>;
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
  kind: Locomotion;
  weapon: WeaponId;
  hoverHeight: number;
  rider: boolean;
}

export function clampLevel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(value)));
}

/** Resolves garage upgrades into the concrete physics numbers the scene uses. */
export function vehicleSpec(loadout: VehicleLoadout): VehicleSpec {
  const id: VehicleId = isVehicleId(loadout.vehicle) ? loadout.vehicle : 'jeep';
  const def = VEHICLES[id];
  const engine = clampLevel(loadout.upgrades.engine);
  const wheels = clampLevel(loadout.upgrades.wheels);
  const suspension = clampLevel(loadout.upgrades.suspension);
  const torque = (ENGINE_TORQUE[engine] ?? 1) * def.torque;

  return {
    id,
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
    kind: def.kind,
    weapon: def.weapon,
    hoverHeight: def.hoverHeight,
    rider: def.rider,
  };
}

/**
 * Aether form: wings out, ground contact traded for thrust. Used by the
 * in-run transformation in every campaign level.
 */
export function aetherSpec(spec: VehicleSpec): VehicleSpec {
  return {
    ...spec,
    kind: 'hover',
    weapon: 'star',
    topSpeed: spec.topSpeed * 1.16,
    airControl: Math.min(2.2, spec.airControl * 1.45),
    grip: spec.grip * 0.6,
    hoverHeight: Math.max(78, spec.hoverHeight * 1.05),
  };
}
