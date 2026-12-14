import { describe, expect, test } from 'bun:test';
import {
  WORLD_IDS,
  WORLDS,
  isWorldId,
  worldById,
  worldIndex,
} from '../src/worlds';
import { ENEMIES, NPCS } from '../src/enemies';

describe('world roster', () => {
  test('six worlds in campaign order', () => {
    expect(WORLD_IDS).toEqual(['earth', 'moon', 'mars', 'space', 'heaven', 'hell']);
    WORLD_IDS.forEach((id, index) => {
      expect(WORLDS[id].number).toBe(index + 1);
      expect(worldIndex(id)).toBe(index);
    });
  });

  test('gravity and handling genuinely differ per world', () => {
    const gravity = WORLD_IDS.map((id) => WORLDS[id].physics.gravity);
    expect(new Set(gravity).size).toBe(WORLD_IDS.length);
    expect(WORLDS.moon.physics.gravity).toBeLessThan(WORLDS.earth.physics.gravity);
    expect(WORLDS.space.physics.gravity).toBeLessThan(WORLDS.moon.physics.gravity);
    expect(WORLDS.hell.physics.gravity).toBeGreaterThan(WORLDS.earth.physics.gravity);

    for (const id of WORLD_IDS) {
      const p = WORLDS[id].physics;
      expect(p.friction).toBeGreaterThan(0.5);
      expect(p.friction).toBeLessThan(1.3);
      expect(p.drag).toBeGreaterThan(0.4);
      expect(p.fuelBurn).toBeGreaterThan(0.6);
      expect(p.airControl).toBeGreaterThan(0.7);
    }
    expect(WORLDS.moon.physics.friction).toBeLessThan(WORLDS.hell.physics.friction);
    expect(WORLDS.space.physics.fuelBurn).toBeLessThan(WORLDS.hell.physics.fuelBurn);
  });

  test('each world has a distinct palette, terrain profile and hazard', () => {
    expect(new Set(WORLD_IDS.map((id) => WORLDS[id].palette.grass)).size).toBe(6);
    expect(new Set(WORLD_IDS.map((id) => WORLDS[id].terrain.seedOffset)).size).toBe(6);
    expect(new Set(WORLD_IDS.map((id) => JSON.stringify(WORLDS[id].terrain))).size).toBe(6);
    const hazards = new Set(WORLD_IDS.map((id) => WORLDS[id].hazard));
    expect(hazards.has('meteor')).toBe(true);
    expect(hazards.has('storm')).toBe(true);
    expect(hazards.has('vents')).toBe(true);
    expect(hazards.has('updraft')).toBe(true);
  });

  test('every world fields real enemies and a friendly NPC', () => {
    for (const id of WORLD_IDS) {
      const world = WORLDS[id];
      expect(world.enemies.length).toBeGreaterThan(0);
      for (const enemy of world.enemies) expect(ENEMIES[enemy]).toBeDefined();
      expect(NPCS[world.npc]).toBeDefined();
      expect(world.enemySpacing).toBeGreaterThan(800);
      expect(world.npcSpacing).toBeGreaterThan(1200);
    }
  });

  test('unknown world ids fall back to earth', () => {
    expect(isWorldId('moon')).toBe(true);
    expect(isWorldId('pluto')).toBe(false);
    expect(worldById('pluto').id).toBe('earth');
    expect(worldById(undefined).id).toBe('earth');
  });
});
