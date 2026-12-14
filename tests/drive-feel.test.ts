import { describe, expect, test } from 'bun:test';
import Matter from 'matter-js';
import type * as Phaser from 'phaser';
import { Terrain } from '../src/Terrain';
import { Vehicle } from '../src/Vehicle';
import { STAGES, type StageId } from '../src/stages';
import { VEHICLE_IDS, vehicleSpec, type VehicleId } from '../src/vehicles';

/** Matches the fixed Matter step Phaser runs the scene at. */
const STEP_MS = 1000 / 60;
/** World gravity of the opening campaign worlds. */
const GRAVITY = 0.8;

/**
 * Distance the build before this fix covered in the same 3 s throttle run on
 * the same rig (meadows, jeep, stock upgrades): 1284 px, peaking at 9.46
 * px/step. A parked car also reported 3.4 px/step and shook in place.
 */
const OLD_DRIVE_DISTANCE = 1284;
const OLD_PEAK_SPEED = 9.46;

interface Rig {
  vehicle: Vehicle;
  x0: number;
  step: (gas: boolean) => void;
}

const imageStub = {
  setDisplaySize: () => imageStub,
  setDepth: () => imageStub,
  setRotation: () => imageStub,
  setPosition: () => imageStub,
  setVisible: () => imageStub,
  setAlpha: () => imageStub,
  setTexture: () => imageStub,
};

const graphicsStub = {
  setDepth: () => graphicsStub,
  clear: () => undefined,
  fillStyle: () => undefined,
  fillEllipse: () => undefined,
  lineStyle: () => undefined,
  lineBetween: () => undefined,
  strokeCircle: () => undefined,
};

/**
 * Headless stand-in for the Phaser scene: visuals are no-ops, the matter world
 * is the real thing so the drive forces and constraints run unmodified.
 */
function sceneStub(engine: Matter.Engine): Phaser.Scene {
  const world = engine.world;
  const add = (body: Matter.Body) => Matter.Composite.add(world, body);
  return {
    add: {
      graphics: () => graphicsStub,
      image: () => imageStub,
    },
    matter: {
      add: {
        rectangle: (x: number, y: number, width: number, height: number, options: Matter.IBodyDefinition = {}) => {
          const body = Matter.Bodies.rectangle(x, y, width, height, options);
          add(body);
          return body;
        },
        circle: (x: number, y: number, radius: number, options: Matter.ICircleDefinition = {}) => {
          const body = Matter.Bodies.circle(x, y, radius, options);
          add(body);
          return body;
        },
        constraint: (
          bodyA: Matter.Body,
          bodyB: Matter.Body,
          length: number,
          stiffness: number,
          options: Matter.IConstraintDefinition = {},
        ) => {
          const constraint = Matter.Constraint.create({ bodyA, bodyB, length, stiffness, ...options });
          Matter.Composite.add(world, constraint);
          return constraint;
        },
      },
      world: {
        remove: (body: Matter.Body) => Matter.Composite.remove(world, body),
      },
    },
  } as unknown as Phaser.Scene;
}

function createRig(vehicle: VehicleId, stage: StageId, upgradeLevel = 0): Rig {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: GRAVITY },
    positionIterations: 8,
    velocityIterations: 6,
    constraintIterations: 3,
  });
  const scene = sceneStub(engine);
  const terrain = new Terrain(12345, STAGES[stage]);
  terrain.ensure(scene, 9000);

  const spec = vehicleSpec({
    vehicle,
    upgrades: { engine: upgradeLevel, wheels: upgradeLevel, suspension: upgradeLevel },
  });
  const spawnX = 300;
  const spawnY = terrain.heightAt(spawnX) - spec.hoverHeight - spec.wheelRadius - 14;
  const vehicleBody = new Vehicle(scene, spawnX, spawnY, spec);

  const step = (gas: boolean): void => {
    const grounded = (wheel: Matter.Body) =>
      wheel.position.y + vehicleBody.wheelRadius >= terrain.heightAt(wheel.position.x) - 12;
    const wheels: [boolean, boolean] = [grounded(vehicleBody.wheels[0]), grounded(vehicleBody.wheels[1])];
    const rear = vehicleBody.wheels[0];
    const front = vehicleBody.wheels[1];
    const groundAngle = Math.atan2(
      terrain.heightAt(front.position.x) - terrain.heightAt(rear.position.x),
      front.position.x - rear.position.x,
    );
    vehicleBody.drive(
      1 / 60,
      gas,
      false,
      wheels,
      true,
      groundAngle,
      terrain.heightAt(vehicleBody.x),
      GRAVITY,
    );
    Matter.Engine.update(engine, STEP_MS);
  };

  return { vehicle: vehicleBody, x0: spawnX, step };
}

describe('driving feel', () => {
  test('an untouched car stays parked instead of creeping and shaking', () => {
    const rig = createRig('jeep', 'meadows');
    let peakSpeed = 0;
    let wheelSpin = 0;
    for (let i = 0; i < 180; i++) {
      rig.step(false);
      if (i >= 120) {
        peakSpeed = Math.max(peakSpeed, Math.abs(rig.vehicle.chassis.velocity.x));
        wheelSpin = Math.max(wheelSpin, Math.abs(rig.vehicle.wheels[0].angularVelocity));
      }
    }

    expect(Math.abs(rig.vehicle.x - rig.x0)).toBeLessThan(2);
    // The old build oscillated at 3.4 px/step (about 19 km/h on the HUD).
    expect(peakSpeed).toBeLessThan(0.3);
    expect(wheelSpin).toBeLessThan(0.05);
  });

  test('holding forward for 3 s beats the old build by a clear margin', () => {
    const rig = createRig('jeep', 'meadows');
    for (let i = 0; i < 60; i++) rig.step(false);

    const start = rig.vehicle.x;
    let peakSpeed = 0;
    for (let i = 0; i < 180; i++) {
      rig.step(true);
      peakSpeed = Math.max(peakSpeed, rig.vehicle.chassis.velocity.x);
    }
    const distance = rig.vehicle.x - start;

    expect(distance).toBeGreaterThan(OLD_DRIVE_DISTANCE * 1.09);
    expect(peakSpeed).toBeGreaterThan(OLD_PEAK_SPEED);
  });

  test('every vehicle and stage holds still when untouched', () => {
    for (const stage of Object.keys(STAGES) as StageId[]) {
      for (const vehicle of VEHICLE_IDS) {
        const rig = createRig(vehicle, stage);
        for (let i = 0; i < 60; i++) rig.step(false);
        const parked = rig.vehicle.x;
        for (let i = 0; i < 180; i++) rig.step(false);
        const drift = Math.abs(rig.vehicle.x - parked);
        if (drift >= 4) throw new Error(`${vehicle} on ${stage} drifted ${drift.toFixed(2)} px when parked`);
      }
    }
  });

  test('every vehicle still makes forward progress on every stage', () => {
    for (const stage of Object.keys(STAGES) as StageId[]) {
      for (const vehicle of VEHICLE_IDS) {
        const rig = createRig(vehicle, stage);
        for (let i = 0; i < 60; i++) rig.step(false);
        const start = rig.vehicle.x;
        for (let i = 0; i < 180; i++) rig.step(true);
        const distance = rig.vehicle.x - start;
        if (distance <= 400) throw new Error(`${vehicle} on ${stage} only covered ${distance.toFixed(0)} px`);
      }
    }
  }, 30000);
});
