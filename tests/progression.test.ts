import { describe, expect, test } from 'bun:test';
import {
  ENGINE_TORQUE,
  MAX_UPGRADE_LEVEL,
  SUSPENSION_STIFFNESS_SCALE,
  WHEEL_RADIUS_SCALE,
  bankRunCoins,
  createDefaultProgress,
  createRunTally,
  normalizeProgress,
  purchaseUpgrade,
  selectVehicle,
  setVehicleBest,
  tallyCoin,
  upgradeCost,
  upgradeEffect,
  vehicleSpec,
} from '../src/progression';

describe('garage prices and levels', () => {
  test('each upgrade costs 150 / 400 / 900 and caps at level 3', () => {
    for (const kind of ['engine', 'wheels', 'suspension'] as const) {
      expect(upgradeCost(kind, 0)).toBe(150);
      expect(upgradeCost(kind, 1)).toBe(400);
      expect(upgradeCost(kind, 2)).toBe(900);
      expect(upgradeCost(kind, MAX_UPGRADE_LEVEL)).toBeNull();
    }
  });

  test('purchases debit coins and advance one level at a time', () => {
    let progress = { ...createDefaultProgress(), totalCoins: 2000 };

    progress = purchaseUpgrade(progress, 'engine')!;
    expect(progress.totalCoins).toBe(1850);
    expect(progress.upgrades.engine).toBe(1);

    progress = purchaseUpgrade(progress, 'engine')!;
    expect(progress.totalCoins).toBe(1450);
    expect(progress.upgrades.engine).toBe(2);

    progress = purchaseUpgrade(progress, 'engine')!;
    expect(progress.totalCoins).toBe(550);
    expect(progress.upgrades.engine).toBe(3);
    expect(purchaseUpgrade(progress, 'engine')).toBeNull();
  });

  test('an unaffordable upgrade is rejected without mutating the save', () => {
    const progress = { ...createDefaultProgress(), totalCoins: 149 };
    expect(purchaseUpgrade(progress, 'wheels')).toBeNull();
    expect(progress.totalCoins).toBe(149);
    expect(progress.upgrades.wheels).toBe(0);
  });

  test('cards expose the current and next effect', () => {
    expect(upgradeEffect('engine', 0)).toEqual({ current: 1, next: 1.1 });
    expect(upgradeEffect('engine', 3)).toEqual({ current: 1.45, next: 1.45 });
    expect(upgradeEffect('wheels', 1)).toEqual({ current: 1.05, next: 1.1 });
    expect(upgradeEffect('suspension', 2)).toEqual({ current: 1.2, next: 1.3 });
  });
});

describe('upgrade and vehicle multipliers reach the physics spec', () => {
  test('stock jeep uses the original Matter parameters', () => {
    const spec = vehicleSpec(createDefaultProgress());
    expect(spec.id).toBe('jeep');
    expect(spec.torque).toBe(ENGINE_TORQUE[0]);
    expect(spec.wheelRadius).toBe(24);
    expect(spec.suspensionStiffness).toBeCloseTo(0.28, 5);
    expect(spec.topSpeed).toBe(1);
    expect(spec.airControl).toBe(1);
    expect(spec.axleX).toBe(36);
  });

  test('max engine, wheel and suspension levels scale the real spec', () => {
    const progress = {
      ...createDefaultProgress(),
      upgrades: { engine: 3, wheels: 3, suspension: 3 },
    };
    const spec = vehicleSpec(progress);
    expect(spec.torque).toBe(ENGINE_TORQUE[3]);
    expect(spec.torque).toBe(1.45);
    expect(spec.wheelRadius).toBeCloseTo(24 * WHEEL_RADIUS_SCALE[3], 5);
    expect(spec.wheelRadius).toBeCloseTo(27.6, 5);
    expect(spec.suspensionStiffness).toBeCloseTo(0.28 * SUSPENSION_STIFFNESS_SCALE[3], 5);
  });

  test('truck is heavier, wider, stiffer and 8% slower than the jeep', () => {
    const jeep = vehicleSpec(createDefaultProgress());
    const truck = vehicleSpec(selectVehicle(createDefaultProgress(), 'truck'));

    expect(truck.id).toBe('truck');
    expect(truck.chassisDensity).toBeGreaterThan(jeep.chassisDensity);
    expect(truck.wheelDensity).toBeGreaterThan(jeep.wheelDensity);
    expect(truck.axleX).toBeGreaterThan(jeep.axleX);
    expect(truck.suspensionStiffness).toBeGreaterThan(jeep.suspensionStiffness);
    expect(truck.airControl).toBeLessThan(jeep.airControl);
    expect(truck.topSpeed).toBeCloseTo(jeep.topSpeed * 0.92, 5);
  });

  test('engine upgrades improve both vehicles proportionally', () => {
    const jeep = vehicleSpec({
      ...createDefaultProgress(),
      upgrades: { engine: 3, wheels: 0, suspension: 0 },
    });
    const truck = vehicleSpec({
      ...createDefaultProgress(),
      vehicle: 'truck',
      upgrades: { engine: 3, wheels: 0, suspension: 0 },
    });
    expect(truck.torque).toBe(jeep.torque);
    expect(truck.topSpeed).toBeCloseTo(jeep.topSpeed * 0.92, 5);
  });
});

describe('run settlement', () => {
  test('banks collected coins exactly once across retries', () => {
    const tally = createRunTally();
    tallyCoin(tally);
    tallyCoin(tally);
    tallyCoin(tally);

    const first = bankRunCoins(createDefaultProgress(), tally);
    expect(first.added).toBe(3);
    expect(first.total).toBe(3);
    expect(first.tally.banked).toBe(true);

    const second = bankRunCoins(first.progress, first.tally);
    expect(second.added).toBe(0);
    expect(second.total).toBe(3);

    tallyCoin(first.tally);
    const third = bankRunCoins(second.progress, first.tally);
    expect(third.total).toBe(3);
  });

  test('an empty run still settles without changing the balance', () => {
    const first = bankRunCoins({ ...createDefaultProgress(), totalCoins: 40 }, createRunTally());
    expect(first.added).toBe(0);
    expect(first.total).toBe(40);
    expect(first.tally.banked).toBe(true);
  });

  test('best distance is tracked per vehicle and never decreases', () => {
    let progress = createDefaultProgress();
    progress = setVehicleBest(progress, 'jeep', 120);
    progress = setVehicleBest(progress, 'truck', 40);
    progress = setVehicleBest(progress, 'jeep', 90);
    expect(progress.bests).toEqual({ jeep: 120, truck: 40 });
  });
});

describe('normalization', () => {
  test('repairs corrupt levels and vehicle ids', () => {
    const progress = normalizeProgress({
      totalCoins: -50,
      upgrades: { engine: 9, wheels: '2', suspension: -1 },
      vehicle: 'boat',
      bests: { jeep: 10, truck: -7 },
    });
    expect(progress.totalCoins).toBe(0);
    expect(progress.upgrades).toEqual({ engine: 3, wheels: 2, suspension: 0 });
    expect(progress.vehicle).toBe('jeep');
    expect(progress.bests).toEqual({ jeep: 10, truck: 0 });
  });
});
