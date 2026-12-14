import { describe, expect, test } from 'bun:test';
import {
  WEAPONS,
  damageHp,
  enemyProjectile,
  killReward,
  overlaps,
  projectileGravity,
  shouldEnemyFire,
  spawnProjectile,
  stepProjectile,
  weaponDef,
  type Projectile,
} from '../src/combat';
import { ENEMIES } from '../src/enemies';

describe('projectiles', () => {
  test('spawn along the aim angle at weapon speed', () => {
    const shot = spawnProjectile({ x: 10, y: 20 }, 0, 'bolt');
    expect(shot.x).toBe(10);
    expect(shot.y).toBe(20);
    expect(shot.vx).toBeCloseTo(WEAPONS.bolt.speed, 5);
    expect(shot.vy).toBeCloseTo(0, 5);
    expect(shot.owner).toBe('player');
    expect(shot.damage).toBe(WEAPONS.bolt.damage);

    const up = spawnProjectile({ x: 0, y: 0 }, -Math.PI / 2, 'star');
    expect(up.vx).toBeCloseTo(0, 5);
    expect(up.vy).toBeLessThan(0);
  });

  test('step moves, applies world gravity and expires', () => {
    const shot = spawnProjectile({ x: 0, y: 0 }, 0, 'shard');
    const next = stepProjectile(shot, 1 / 60);
    expect(next).not.toBeNull();
    expect(next!.x).toBeGreaterThan(12);
    expect(next!.y).toBeGreaterThan(0);
    expect(next!.life).toBeCloseTo(WEAPONS.shard.life - 1 / 60, 5);

    let current: Projectile | null = shot;
    for (let i = 0; i < 200 && current; i++) current = stepProjectile(current, 1 / 60);
    expect(current).toBeNull();
  });

  test('gravity scales with the world and hover shots fly straight', () => {
    const bolt = spawnProjectile({ x: 0, y: 0 }, 0, 'bolt');
    expect(projectileGravity(bolt, 1.02)).toBeGreaterThan(projectileGravity(bolt, 0.2));
    const star = spawnProjectile({ x: 0, y: 0 }, 0, 'star');
    expect(projectileGravity(star, 1)).toBe(0);
    const enemy = enemyProjectile({ x: 0, y: 0 }, Math.PI, ENEMIES.imp);
    expect(projectileGravity(enemy, 1)).toBe(0);
    expect(enemy.owner).toBe('enemy');
    expect(enemy.damage).toBe(ENEMIES.imp.shotDamage);
  });

  test('circle overlap detects creature hits', () => {
    const shot = spawnProjectile({ x: 100, y: 100 }, 0, 'bolt');
    expect(overlaps(shot, { x: 100, y: 100, radius: 20 })).toBe(true);
    expect(overlaps({ ...shot, x: 140 }, { x: 100, y: 100, radius: 20 })).toBe(false);
  });
});

describe('damage and rewards', () => {
  test('enemy hp floors at zero and kills pay out', () => {
    const imp = ENEMIES.imp;
    let hp = imp.hp;
    hp = damageHp(hp, 2);
    expect(hp).toBe(imp.hp - 2);
    hp = damageHp(hp, 99);
    expect(hp).toBe(0);
    expect(damageHp(5, Number.NaN)).toBe(5);
    expect(killReward(imp)).toEqual({ coins: imp.coins, points: imp.points });
  });

  test('player hull never goes negative', () => {
    expect(damageHp(100, 30)).toBe(70);
    expect(damageHp(10, 30)).toBe(0);
  });

  test('guns fire only in range and when off cooldown', () => {
    const gunner = ENEMIES.gunner;
    expect(shouldEnemyFire(gunner, 400, 0)).toBe(true);
    expect(shouldEnemyFire(gunner, 400, 1)).toBe(false);
    expect(shouldEnemyFire(gunner, 2000, 0)).toBe(false);
    expect(shouldEnemyFire(ENEMIES.crawler, 100, 0)).toBe(false);
  });

  test('every weapon has coherent stats', () => {
    for (const [id, def] of Object.entries(WEAPONS)) {
      expect(weaponDef(id as keyof typeof WEAPONS)).toBe(def);
      expect(def.speed).toBeGreaterThan(5);
      expect(def.damage).toBeGreaterThanOrEqual(1);
      expect(def.life).toBeGreaterThan(0.5);
      expect(def.cooldown).toBeGreaterThan(0);
      expect(def.radius).toBeGreaterThan(2);
    }
    expect(WEAPONS.rocket.damage).toBeGreaterThan(WEAPONS.bolt.damage);
    expect(WEAPONS.star.cooldown).toBeLessThan(WEAPONS.bolt.cooldown);
  });
});
