import Matter from 'matter-js';
import Phaser from 'phaser';
import type { VehicleSpec } from './progression';
import { CAR_TEX_H, CAR_TEX_W, HEAD_TEX_SIZE, TEX } from './textures';

export const CHASSIS_W = 104;
export const CHASSIS_H = 30;
const AXLE_Y = 16;
const HEAD_OFFSET = { x: -14, y: -27 };
export const HEAD_RADIUS = 11;

interface Anchor {
  body: Matter.Body;
  local: Matter.Vector;
}

/**
 * Chassis + two driven wheels held by a triangulated spring axle.
 * All art is positioned from the physics bodies every frame.
 * Wheel radius, mass, axle width, suspension stiffness, torque, top speed and
 * air control come from VehicleSpec, so garage upgrades change real physics.
 */
export class Vehicle {
  readonly chassis: Matter.Body;
  readonly wheels: [Matter.Body, Matter.Body];
  readonly headOffset = HEAD_OFFSET;
  readonly headRadius = HEAD_RADIUS;
  readonly wheelRadius: number;
  private readonly spec: VehicleSpec;

  private readonly bodyImage: Phaser.GameObjects.Image;
  private readonly headImage: Phaser.GameObjects.Image;
  private readonly wheelImages: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly suspension: Phaser.GameObjects.Graphics;
  private readonly anchors: Anchor[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number, spec: VehicleSpec) {
    this.spec = spec;
    this.wheelRadius = spec.wheelRadius;

    const chassis = scene.matter.add.rectangle(x, y, CHASSIS_W, CHASSIS_H, {
      density: spec.chassisDensity,
      friction: 0.35,
      frictionStatic: 0.6,
      restitution: 0.04,
      chamfer: { radius: 5 },
      collisionFilter: { group: -1 },
      label: 'chassis',
    }) as unknown as Matter.Body;

    const makeWheel = (offsetX: number): Matter.Body =>
      scene.matter.add.circle(x + offsetX, y + AXLE_Y, spec.wheelRadius, {
        density: spec.wheelDensity,
        friction: 1.25,
        frictionStatic: 2.6,
        frictionAir: 0.004,
        restitution: 0.02,
        collisionFilter: { group: -1 },
        label: 'wheel',
      }) as unknown as Matter.Body;

    const rear = makeWheel(-spec.axleX);
    const front = makeWheel(spec.axleX);
    this.chassis = chassis;
    this.wheels = [rear, front];

    for (const wheel of this.wheels) {
      const dir = wheel === rear ? -1 : 1;
      const anchorPoints = [
        { x: dir * spec.axleX, y: AXLE_Y - 12 },
        { x: dir * spec.axleX - dir * 13, y: AXLE_Y + 10 },
      ];
      for (const local of anchorPoints) {
        const restLength = Math.hypot(local.x - dir * spec.axleX, local.y - AXLE_Y);
        scene.matter.add.constraint(
          chassis as unknown as MatterJS.BodyType,
          wheel as unknown as MatterJS.BodyType,
          restLength,
          spec.suspensionStiffness,
          {
            pointA: { x: local.x, y: local.y },
            pointB: { x: 0, y: 0 },
            damping: 0.12,
            render: { visible: false },
          },
        );
        this.anchors.push({ body: wheel, local: { x: local.x, y: local.y } });
      }
    }

    this.suspension = scene.add.graphics().setDepth(13);

    this.wheelImages = [
      scene.add
        .image(0, 0, TEX.wheel)
        .setDisplaySize(spec.wheelRadius * 2, spec.wheelRadius * 2)
        .setDepth(14),
      scene.add
        .image(0, 0, TEX.wheel)
        .setDisplaySize(spec.wheelRadius * 2, spec.wheelRadius * 2)
        .setDepth(14),
    ];

    this.bodyImage = scene.add
      .image(x, y, spec.id === 'truck' ? TEX.truck : TEX.car)
      .setDisplaySize(CAR_TEX_W, CAR_TEX_H)
      .setDepth(15)
      .setRotation(chassis.angle);

    this.headImage = scene.add
      .image(x + HEAD_OFFSET.x, y + HEAD_OFFSET.y, TEX.head)
      .setDisplaySize(HEAD_TEX_SIZE, HEAD_TEX_SIZE)
      .setDepth(16)
      .setRotation(chassis.angle);

    this.sync(0);
  }

  get x(): number {
    return this.chassis.position.x;
  }

  get y(): number {
    return this.chassis.position.y;
  }

  get angle(): number {
    return this.chassis.angle;
  }

  get speed(): number {
    return this.chassis.speed;
  }

  get angularSpeed(): number {
    return this.chassis.angularVelocity;
  }

  headWorld(): { x: number; y: number } {
    const cos = Math.cos(this.chassis.angle);
    const sin = Math.sin(this.chassis.angle);
    return {
      x: this.chassis.position.x + HEAD_OFFSET.x * cos - HEAD_OFFSET.y * sin,
      y: this.chassis.position.y + HEAD_OFFSET.x * sin + HEAD_OFFSET.y * cos,
    };
  }

  /** Gas and brake, applied as wheel speed or mid-air body rotation. */
  drive(gas: boolean, brake: boolean, grounded: boolean, engineAlive: boolean): void {
    const spec = this.spec;
    const powered = engineAlive && (gas || brake);
    // Torque raises both acceleration and the driven-wheel target; the vehicle's
    // topSpeed factor caps the truck 8% below the jeep at the same engine level.
    const torqueToSpeed = 0.78 + 0.22 * spec.torque;
    const forward = 0.8 * spec.topSpeed * torqueToSpeed;
    const reverse = -0.4 * spec.topSpeed * torqueToSpeed;
    const target = gas && engineAlive ? forward : brake && engineAlive ? reverse : 0;
    const torqueBlend = 0.7 + 0.3 * spec.torque;

    for (const wheel of this.wheels) {
      const wanted = grounded ? target : gas ? 0.8 : brake ? -0.5 : wheel.angularVelocity;
      const blend = !powered ? 0.012 : grounded ? 0.09 * torqueBlend : 0.03 * torqueBlend;
      Matter.Body.setAngularVelocity(wheel, wheel.angularVelocity + (wanted - wheel.angularVelocity) * blend);
    }

    if (!grounded && engineAlive) {
      const chassis = this.chassis;
      if (gas || brake) {
        const spin = 0.3 * spec.airControl;
        const limit = 0.32 * spec.airControl;
        const wanted = gas ? -spin : spin;
        const next = chassis.angularVelocity + (wanted - chassis.angularVelocity) * 0.45;
        Matter.Body.setAngularVelocity(chassis, Phaser.Math.Clamp(next, -limit, limit));
      } else {
        Matter.Body.setAngularVelocity(chassis, chassis.angularVelocity * 0.975);
      }
    }
  }

  sync(groundY: number): void {
    const chassis = this.chassis;

    this.bodyImage.setPosition(chassis.position.x, chassis.position.y).setRotation(chassis.angle);

    const head = this.headWorld();
    this.headImage.setPosition(head.x, head.y).setRotation(chassis.angle);

    const g = this.suspension;
    g.clear();

    // Contact shadow projected onto the hillside.
    g.fillStyle(0x000000, 0.24);
    g.fillEllipse(chassis.position.x, groundY - 1, this.spec.axleX * 2 + 46, 17);

    for (let i = 0; i < this.wheels.length; i++) {
      const wheel = this.wheels[i];
      this.wheelImages[i]
        .setPosition(wheel.position.x, wheel.position.y)
        .setRotation(wheel.angle);
    }

    for (const anchor of this.anchors) {
      const cos = Math.cos(chassis.angle);
      const sin = Math.sin(chassis.angle);
      const ax = chassis.position.x + anchor.local.x * cos - anchor.local.y * sin;
      const ay = chassis.position.y + anchor.local.x * sin + anchor.local.y * cos;
      g.lineStyle(6, 0x2b2432, 0.95);
      g.lineBetween(ax, ay, anchor.body.position.x, anchor.body.position.y);
      g.lineStyle(2, 0x6b5d78, 0.8);
      g.lineBetween(ax, ay, anchor.body.position.x, anchor.body.position.y);
    }
  }
}
