import { describe, expect, test } from 'bun:test';
import {
  BASE_TOP_SPEED,
  BASE_WHEEL_RADIUS,
  ENGINE_TORQUE,
  MAX_UPGRADE_LEVEL,
  SUSPENSION_STIFFNESS_SCALE,
  VEHICLES,
  VEHICLE_IDS,
  WHEEL_RADIUS_SCALE,
  aetherSpec,
  isVehicleId,
  vehicleSpec,
} from '../src/vehicles';

const stock = (id: (typeof VEHICLE_IDS)[number]) =>
  vehicleSpec({ vehicle: id, upgrades: { engine: 0, wheels: 0, suspension: 0 } });

describe('vehicle roster', () => {
  test('eleven vehicles span cars, a walker, a mount and flying forms', () => {
    expect(VEHICLE_IDS).toHaveLength(11);
    expect(new Set(VEHICLE_IDS.map((id) => VEHICLES[id].kind))).toEqual(
      new Set(['wheel', 'walker', 'gallop', 'hover', 'thrust']),
    );
    expect(VEHICLE_IDS.slice(5)).toEqual(['spider', 'horse', 'cloud', 'alien', 'broom', 'rocket']);
  });

  test('every vehicle has sane ratings, proportions and a weapon', () => {
    for (const id of VEHICLE_IDS) {
      const def = VEHICLES[id];
      expect(def.bodyW).toBeGreaterThan(def.wheelRadius * 4);
      expect(def.wheelRadius).toBeGreaterThan(9);
      expect(def.wheelDrop).toBeGreaterThan(def.bodyH / 2 - def.wheelRadius);
      expect(def.hoverHeight).toBeGreaterThan(30);
      expect(def.weapon.length).toBeGreaterThan(2);
      for (const rating of Object.values(def.ratings)) {
        expect(rating).toBeGreaterThanOrEqual(1);
        expect(rating).toBeLessThanOrEqual(5);
      }
      const spec = stock(id);
      expect(spec.id).toBe(id);
      expect(spec.kind).toBe(def.kind);
      expect(spec.wheelRadius).toBeCloseTo(def.wheelRadius, 5);
      expect(spec.topSpeed).toBeGreaterThan(7);
      expect(spec.grip).toBeGreaterThan(0);
    }
  });

  test('non-car vehicles handle on different curves than the jeep', () => {
    const jeep = stock('jeep');
    const spider = stock('spider');
    const horse = stock('horse');
    const cloud = stock('cloud');
    const rocket = stock('rocket');

    expect(spider.kind).toBe('walker');
    expect(spider.grip).toBeGreaterThan(jeep.grip);
    expect(spider.topSpeed).toBeLessThan(jeep.topSpeed);
    expect(spider.axleX).toBeLessThan(jeep.axleX);

    expect(horse.kind).toBe('gallop');
    expect(horse.topSpeed).toBeGreaterThan(jeep.topSpeed);
    expect(horse.grip).toBeLessThan(jeep.grip);

    expect(cloud.kind).toBe('hover');
    expect(cloud.hoverHeight).toBeGreaterThan(jeep.hoverHeight);
    expect(cloud.grip).toBeLessThan(0.6);

    expect(rocket.kind).toBe('thrust');
    expect(rocket.topSpeed).toBeGreaterThan(horse.topSpeed);
    expect(rocket.torque).toBeGreaterThan(jeep.torque);
  });

  test('stock jeep matches its base dimensions and base speed', () => {
    const spec = stock('jeep');
    expect(spec.bodyW).toBe(176);
    expect(spec.bodyH).toBe(42);
    expect(spec.axleX).toBe(66);
    expect(spec.wheelRadius).toBe(BASE_WHEEL_RADIUS);
    expect(spec.torque).toBe(ENGINE_TORQUE[0]);
    expect(spec.topSpeed).toBeCloseTo(BASE_TOP_SPEED, 5);
  });

  test('max upgrades scale every vehicle and respect the cap', () => {
    const spec = vehicleSpec({
      vehicle: 'rally',
      upgrades: { engine: 3, wheels: 3, suspension: 3 },
    });
    expect(spec.torque).toBeCloseTo(1.45 * VEHICLES.rally.torque, 5);
    expect(spec.wheelRadius).toBeCloseTo(VEHICLES.rally.wheelRadius * WHEEL_RADIUS_SCALE[3], 5);
    expect(spec.suspensionStiffness).toBeCloseTo(
      0.3 * SUSPENSION_STIFFNESS_SCALE[3] * VEHICLES.rally.suspension,
      5,
    );
    expect(vehicleSpec({ vehicle: 'rally', upgrades: { engine: 99, wheels: 0, suspension: 0 } }).torque).toBe(
      1.45 * VEHICLES.rally.torque,
    );
    expect(MAX_UPGRADE_LEVEL).toBe(3);
  });

  test('invalid ids fall back to the jeep', () => {
    expect(isVehicleId('boat')).toBe(false);
    expect(vehicleSpec({ vehicle: 'boat' as never, upgrades: { engine: 0, wheels: 0, suspension: 0 } }).id).toBe(
      'jeep',
    );
  });
});

describe('aether transformation', () => {
  test('turns ground vehicles into faster winged hover forms', () => {
    const jeep = stock('jeep');
    const aether = aetherSpec(jeep);
    expect(aether.kind).toBe('hover');
    expect(aether.weapon).toBe('star');
    expect(aether.topSpeed).toBeGreaterThan(jeep.topSpeed);
    expect(aether.airControl).toBeGreaterThan(jeep.airControl);
    expect(aether.grip).toBeLessThan(jeep.grip);
    expect(aether.hoverHeight).toBeGreaterThanOrEqual(52);
    expect(aether.bodyW).toBe(jeep.bodyW);
  });

  test('already flying vehicles still gain a distinct aether form', () => {
    const broom = stock('broom');
    const aether = aetherSpec(broom);
    expect(aether.kind).toBe('hover');
    expect(aether.topSpeed).toBeGreaterThan(broom.topSpeed);
    expect(aether.airControl).toBeLessThanOrEqual(2.2);
  });
});
