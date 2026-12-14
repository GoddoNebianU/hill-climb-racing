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
  vehicleSpec,
  type VehicleSpec,
} from '../src/vehicles';
import {
  bankRunCoins,
  createDefaultProgress,
  createRunTally,
  isStageUnlockedFor,
  normalizeProgress,
  purchaseUpgrade,
  selectStage,
  selectVehicle,
  setStageBest,
  setVehicleBest,
  tallyCoin,
  upgradeCost,
  upgradeEffect,
} from '../src/progression';
import { STAGE_IDS } from '../src/stages';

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

describe('vehicle roster', () => {
  test('eleven vehicles with distinct shapes, wheels, mass and locomotion', () => {
    expect(VEHICLE_IDS).toHaveLength(11);
    const shapes = new Set(VEHICLE_IDS.map((id) => `${VEHICLES[id].bodyW}x${VEHICLES[id].bodyH}`));
    expect(shapes.size).toBe(11);
    const wheels = new Set(VEHICLE_IDS.map((id) => VEHICLES[id].wheelRadius));
    expect(wheels.size).toBeGreaterThanOrEqual(9);
    const masses = new Set(VEHICLE_IDS.map((id) => VEHICLES[id].mass));
    expect(masses.size).toBe(11);
    const kinds = new Set(VEHICLE_IDS.map((id) => VEHICLES[id].kind));
    expect(kinds.size).toBe(5);
  });

  test('every vehicle has sane ratings and physical proportions', () => {
    for (const id of VEHICLE_IDS) {
      const def = VEHICLES[id];
      expect(def.bodyW).toBeGreaterThan(def.wheelRadius * 4);
      expect(def.wheelRadius).toBeGreaterThan(9);
      expect(def.wheelDrop).toBeGreaterThan(def.bodyH / 2 - def.wheelRadius);
      for (const rating of Object.values(def.ratings)) {
        expect(rating).toBeGreaterThanOrEqual(1);
        expect(rating).toBeLessThanOrEqual(5);
      }
      const spec = vehicleSpec({ ...createDefaultProgress(), vehicle: id });
      expect(spec.id).toBe(id);
      expect(spec.wheelRadius).toBeCloseTo(def.wheelRadius, 5);
      expect(spec.topSpeed).toBeGreaterThan(7);
      expect(spec.grip).toBeGreaterThan(0);
    }
  });

  test('stock jeep matches its base dimensions and base speed', () => {
    const spec = vehicleSpec(createDefaultProgress());
    expect(spec.id).toBe('jeep');
    expect(spec.bodyW).toBe(176);
    expect(spec.bodyH).toBe(42);
    expect(spec.axleX).toBe(66);
    expect(spec.wheelRadius).toBe(BASE_WHEEL_RADIUS);
    expect(spec.wheelDrop).toBe(28);
    expect(spec.torque).toBe(ENGINE_TORQUE[0]);
    expect(spec.suspensionStiffness).toBeCloseTo(0.3, 5);
    expect(spec.topSpeed).toBeCloseTo(BASE_TOP_SPEED, 5);
  });

  test('max engine, wheel and suspension levels scale the real spec', () => {
    const progress = {
      ...createDefaultProgress(),
      upgrades: { engine: 3, wheels: 3, suspension: 3 },
    };
    const spec = vehicleSpec(progress);
    expect(spec.torque).toBe(ENGINE_TORQUE[3]);
    expect(spec.torque).toBe(1.45);
    expect(spec.wheelRadius).toBeCloseTo(BASE_WHEEL_RADIUS * WHEEL_RADIUS_SCALE[3], 5);
    expect(spec.suspensionStiffness).toBeCloseTo(0.3 * SUSPENSION_STIFFNESS_SCALE[3], 5);
    expect(spec.topSpeed).toBeGreaterThan(BASE_TOP_SPEED);
  });

  test('pickup is heavier, wider, stiffer and slower than the jeep', () => {
    const jeep = vehicleSpec(createDefaultProgress());
    const pickup = vehicleSpec(selectVehicle(createDefaultProgress(), 'pickup'));

    expect(pickup.chassisDensity).toBeGreaterThan(jeep.chassisDensity);
    expect(pickup.wheelDensity).toBeGreaterThan(jeep.wheelDensity);
    expect(pickup.axleX).toBeGreaterThan(jeep.axleX);
    expect(pickup.bodyW).toBeGreaterThan(jeep.bodyW);
    expect(pickup.suspensionStiffness).toBeGreaterThan(jeep.suspensionStiffness);
    expect(pickup.airControl).toBeLessThan(jeep.airControl);
    expect(pickup.topSpeed).toBeLessThan(jeep.topSpeed);
    expect(pickup.grip).toBeGreaterThan(jeep.grip);
  });

  test('monster, buggy and rally occupy different extremes', () => {
    const specs = Object.fromEntries(
      VEHICLE_IDS.map((id) => [id, vehicleSpec({ ...createDefaultProgress(), vehicle: id })]),
    ) as Record<(typeof VEHICLE_IDS)[number], VehicleSpec>;

    const biggestWheel = VEHICLE_IDS.reduce((a, b) => (specs[a].wheelRadius > specs[b].wheelRadius ? a : b));
    expect(biggestWheel).toBe('monster');
    const fastest = VEHICLE_IDS.reduce((a, b) => (specs[a].topSpeed > specs[b].topSpeed ? a : b));
    expect(fastest).toBe('rocket');
    const mostAir = VEHICLE_IDS.reduce((a, b) => (specs[a].airControl > specs[b].airControl ? a : b));
    expect(mostAir).toBe('broom');
    const heaviest = VEHICLE_IDS.reduce((a, b) => (specs[a].chassisDensity > specs[b].chassisDensity ? a : b));
    expect(heaviest).toBe('monster');
  });

  test('engine upgrades improve every vehicle proportionally', () => {
    for (const id of VEHICLE_IDS) {
      const stock = vehicleSpec({ ...createDefaultProgress(), vehicle: id });
      const tuned = vehicleSpec({
        ...createDefaultProgress(),
        vehicle: id,
        upgrades: { engine: 3, wheels: 0, suspension: 0 },
      });
      expect(tuned.torque).toBeGreaterThan(stock.torque);
      expect(tuned.topSpeed).toBeGreaterThan(stock.topSpeed);
    }
  });

  test('invalid vehicle ids fall back to the jeep', () => {
    const progress = { ...createDefaultProgress(), vehicle: 'boat' as never };
    expect(selectVehicle(progress, 'pickup').vehicle).toBe('pickup');
    expect(vehicleSpec(progress).id).toBe('jeep');
  });
});

describe('stages', () => {
  test('defaults select the first stage and record every stage', () => {
    const progress = createDefaultProgress();
    expect(progress.stage).toBe('meadows');
    expect(Object.keys(progress.stageBests).sort()).toEqual([...STAGE_IDS].sort());
    expect(progress.stageBests.meadows).toBe(0);
  });

  test('the unlock chain starts on meadows and gates later stages on bests', () => {
    let progress = createDefaultProgress();
    expect(isStageUnlockedFor(progress, 'meadows')).toBe(true);
    expect(isStageUnlockedFor(progress, 'dunes')).toBe(false);

    progress = setStageBest(progress, 'meadows', 119);
    expect(isStageUnlockedFor(progress, 'dunes')).toBe(false);

    progress = setStageBest(progress, 'meadows', 120);
    expect(isStageUnlockedFor(progress, 'dunes')).toBe(true);
    expect(isStageUnlockedFor(progress, 'canyon')).toBe(false);

    progress = setStageBest(progress, 'dunes', 220);
    expect(isStageUnlockedFor(progress, 'canyon')).toBe(true);
  });

  test('stage bests never decrease and stage selection persists in the model', () => {
    let progress = createDefaultProgress();
    progress = setStageBest(progress, 'dunes', 140);
    progress = setStageBest(progress, 'dunes', 90);
    expect(progress.stageBests.dunes).toBe(140);

    progress = selectStage(progress, 'dunes');
    expect(progress.stage).toBe('dunes');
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
    progress = setVehicleBest(progress, 'pickup', 40);
    progress = setVehicleBest(progress, 'jeep', 90);
    expect(progress.bests.jeep).toBe(120);
    expect(progress.bests.pickup).toBe(40);
    expect(progress.bests.rally).toBe(0);
  });
});

describe('normalization', () => {
  test('repairs corrupt levels, vehicles and stages', () => {
    const progress = normalizeProgress({
      totalCoins: -50,
      upgrades: { engine: 9, wheels: '2', suspension: -1 },
      vehicle: 'boat',
      stage: 'moon',
      bests: { jeep: 10, pickup: -7, truck: 99 },
      stageBests: { meadows: 44, dunes: -3 },
    });
    expect(progress.totalCoins).toBe(0);
    expect(progress.upgrades).toEqual({ engine: 3, wheels: 2, suspension: 0 });
    expect(progress.vehicle).toBe('jeep');
    expect(progress.stage).toBe('meadows');
    expect(progress.bests.jeep).toBe(10);
    expect(progress.bests.pickup).toBe(0);
    expect(progress.bests.truck).toBeUndefined();
    expect(progress.stageBests.meadows).toBe(44);
    expect(progress.stageBests.dunes).toBe(0);
  });
});
