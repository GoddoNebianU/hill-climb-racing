/**
 * Hostile and friendly creature roster. Pure data; behaviour is executed by
 * the run scene and the combat math lives in `combat.ts`.
 */

export const ENEMY_KINDS = ['crawler', 'wisp', 'gunner', 'hound', 'drone', 'seraph', 'imp'] as const;
export type EnemyKind = (typeof ENEMY_KINDS)[number];

export interface EnemyDef {
  hp: number;
  /** Body radius used for projectile hits and contact. */
  radius: number;
  /** Horizontal approach speed in world px per step (0 for turrets). */
  speed: number;
  contactDamage: number;
  shotDamage: number;
  /** Seconds between shots; 0 means it never shoots. */
  fireInterval: number;
  coins: number;
  points: number;
  flying: boolean;
  /** Chases the player instead of holding its post. */
  chases: boolean;
  tint: number;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  crawler: {
    hp: 3,
    radius: 26,
    speed: 1.5,
    contactDamage: 10,
    shotDamage: 0,
    fireInterval: 0,
    coins: 2,
    points: 80,
    flying: false,
    chases: true,
    tint: 0x8bd450,
  },
  wisp: {
    hp: 2,
    radius: 20,
    speed: 1.9,
    contactDamage: 6,
    shotDamage: 0,
    fireInterval: 0,
    coins: 1,
    points: 60,
    flying: true,
    chases: true,
    tint: 0xbfe7ff,
  },
  gunner: {
    hp: 4,
    radius: 25,
    speed: 0.7,
    contactDamage: 8,
    shotDamage: 9,
    fireInterval: 2.2,
    coins: 3,
    points: 110,
    flying: false,
    chases: false,
    tint: 0xffb36b,
  },
  hound: {
    hp: 4,
    radius: 24,
    speed: 2.3,
    contactDamage: 12,
    shotDamage: 0,
    fireInterval: 0,
    coins: 2,
    points: 95,
    flying: false,
    chases: true,
    tint: 0xff7a4d,
  },
  drone: {
    hp: 3,
    radius: 22,
    speed: 1.2,
    contactDamage: 6,
    shotDamage: 8,
    fireInterval: 1.9,
    coins: 3,
    points: 120,
    flying: true,
    chases: true,
    tint: 0x9ad7ff,
  },
  seraph: {
    hp: 5,
    radius: 27,
    speed: 0.9,
    contactDamage: 10,
    shotDamage: 10,
    fireInterval: 2.5,
    coins: 4,
    points: 150,
    flying: true,
    chases: false,
    tint: 0xfff0a8,
  },
  imp: {
    hp: 5,
    radius: 24,
    speed: 1.0,
    contactDamage: 10,
    shotDamage: 11,
    fireInterval: 2.0,
    coins: 4,
    points: 140,
    flying: false,
    chases: false,
    tint: 0xff5c4a,
  },
};

export function enemyById(value: unknown): EnemyDef {
  return typeof value === 'string' && (ENEMY_KINDS as readonly string[]).includes(value)
    ? ENEMIES[value as EnemyKind]
    : ENEMIES.crawler;
}

export const NPC_KINDS = ['herder', 'astronaut', 'settler', 'trader', 'herald', 'soul'] as const;
export type NpcKind = (typeof NPC_KINDS)[number];

export interface NpcDef {
  /** How much fuel (units) and hull the traveller restores on first contact. */
  fuel: number;
  heal: number;
  points: number;
  tint: number;
  flying: boolean;
}

export const NPCS: Record<NpcKind, NpcDef> = {
  herder: { fuel: 12, heal: 8, points: 40, tint: 0xffd38a, flying: false },
  astronaut: { fuel: 16, heal: 6, points: 50, tint: 0xd8ecff, flying: false },
  settler: { fuel: 14, heal: 10, points: 50, tint: 0xffb06b, flying: false },
  trader: { fuel: 20, heal: 8, points: 60, tint: 0xa99bff, flying: true },
  herald: { fuel: 18, heal: 14, points: 70, tint: 0xfff8d0, flying: true },
  soul: { fuel: 10, heal: 16, points: 60, tint: 0x9fd8ff, flying: true },
};
