/**
 * Projectile and hull math shared by the run scene. Positions use world pixels
 * and velocities use pixels per 1/60 s step, matching Matter's integration.
 */

import type { WeaponId } from './vehicles';
import type { EnemyDef } from './enemies';

export type ProjectileOwner = 'player' | 'enemy';

export interface WeaponDef {
  speed: number;
  damage: number;
  /** Lifetime in seconds. */
  life: number;
  /** Seconds between shots. */
  cooldown: number;
  radius: number;
  tint: number;
  /** Downward acceleration multiplier; 0 flies straight. */
  gravity: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  bolt: { speed: 15, damage: 1, life: 1.5, cooldown: 0.3, radius: 7, tint: 0xffe07a, gravity: 0.08 },
  venom: { speed: 14, damage: 1, life: 1.4, cooldown: 0.24, radius: 7, tint: 0x9df07a, gravity: 0.02 },
  shard: { speed: 13, damage: 2, life: 1.3, cooldown: 0.5, radius: 8, tint: 0xd8ecff, gravity: 0.14 },
  star: { speed: 17, damage: 1, life: 1.4, cooldown: 0.18, radius: 6, tint: 0xfff2a8, gravity: 0 },
  plasma: { speed: 14, damage: 2, life: 1.6, cooldown: 0.4, radius: 9, tint: 0x9ad7ff, gravity: 0.03 },
  hex: { speed: 16, damage: 1, life: 1.5, cooldown: 0.22, radius: 7, tint: 0xd6a8ff, gravity: 0.04 },
  rocket: { speed: 12, damage: 3, life: 1.8, cooldown: 0.62, radius: 10, tint: 0xffa060, gravity: 0.02 },
};

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Remaining lifetime in seconds. */
  life: number;
  damage: number;
  radius: number;
  tint: number;
  owner: ProjectileOwner;
  weapon: WeaponId | 'enemy';
}

export interface Point {
  x: number;
  y: number;
}

export function weaponDef(weapon: WeaponId): WeaponDef {
  return WEAPONS[weapon] ?? WEAPONS.bolt;
}

export function spawnProjectile(
  origin: Point,
  angle: number,
  weapon: WeaponId,
  owner: ProjectileOwner = 'player',
): Projectile {
  const def = weaponDef(weapon);
  return {
    x: origin.x,
    y: origin.y,
    vx: Math.cos(angle) * def.speed,
    vy: Math.sin(angle) * def.speed,
    life: def.life,
    damage: def.damage,
    radius: def.radius,
    tint: def.tint,
    owner,
    weapon,
  };
}

/** Enemy projectiles use their own stat block instead of the vehicle table. */
export function enemyProjectile(
  origin: Point,
  angle: number,
  enemy: EnemyDef,
): Projectile {
  const speed = 9.5;
  return {
    x: origin.x,
    y: origin.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 2.2,
    damage: enemy.shotDamage,
    radius: 8,
    tint: 0xff6a5a,
    owner: 'enemy',
    weapon: 'enemy',
  };
}

/** Gravity pull per step for a projectile in a world. */
export function projectileGravity(projectile: Projectile, worldGravity: number): number {
  if (projectile.weapon === 'enemy') return 0;
  return weaponDef(projectile.weapon).gravity * worldGravity;
}

/**
 * Advances one projectile. `dt` is in seconds; velocity is per 60 Hz step.
 * Returns null when the projectile has expired.
 */
export function stepProjectile(
  projectile: Projectile,
  dt: number,
  worldGravity = 0.8,
): Projectile | null {
  const steps = dt * 60;
  const life = projectile.life - dt;
  if (life <= 0) return null;
  const pull = projectileGravity(projectile, worldGravity);
  return {
    ...projectile,
    x: projectile.x + projectile.vx * steps,
    y: projectile.y + projectile.vy * steps + 0.5 * pull * steps * steps,
    vy: projectile.vy + pull * steps,
    life,
  };
}

/** Circle overlap used for projectile vs. creature and contact checks. */
export function overlaps(
  projectile: Pick<Projectile, 'x' | 'y' | 'radius'>,
  target: { x: number; y: number; radius: number },
): boolean {
  const dx = projectile.x - target.x;
  const dy = projectile.y - target.y;
  const reach = projectile.radius + target.radius;
  return dx * dx + dy * dy <= reach * reach;
}

export function damageHp(hp: number, damage: number): number {
  if (!Number.isFinite(damage)) return hp;
  return Math.max(0, hp - Math.max(0, damage));
}

export interface KillReward {
  coins: number;
  points: number;
}

export function killReward(enemy: EnemyDef): KillReward {
  return { coins: enemy.coins, points: enemy.points };
}

/** A creature fires only when its cooldown is ready and the player is close. */
export function shouldEnemyFire(
  enemy: EnemyDef,
  distance: number,
  cooldown: number,
): boolean {
  return enemy.fireInterval > 0 && cooldown <= 0 && distance < 760;
}
