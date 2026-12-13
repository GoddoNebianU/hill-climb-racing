import Matter from 'matter-js';
import Phaser from 'phaser';
import { CAR_TEX_H, CAR_TEX_W, HEAD_TEX_SIZE, TEX, WHEEL_TEX_SIZE } from './textures';

export const WHEEL_RADIUS = 24;
export const CHASSIS_W = 104;
export const CHASSIS_H = 30;
const AXLE_X = 36;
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
 */
export class Vehicle {
  readonly chassis: Matter.Body;
  readonly wheels: [Matter.Body, Matter.Body];
  readonly headOffset = HEAD_OFFSET;
  readonly headRadius = HEAD_RADIUS;

  private readonly bodyImage: Phaser.GameObjects.Image;
  private readonly headImage: Phaser.GameObjects.Image;
  private readonly wheelImages: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly suspension: Phaser.GameObjects.Graphics;
  private readonly anchors: Anchor[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const chassis = scene.matter.add.rectangle(x, y, CHASSIS_W, CHASSIS_H, {
      density: 0.0019,
      friction: 0.35,
      frictionStatic: 0.6,
      restitution: 0.04,
      chamfer: { radius: 5 },
      collisionFilter: { group: -1 },
      label: 'chassis',
    }) as unknown as Matter.Body;

    const makeWheel = (offsetX: number): Matter.Body =>
      scene.matter.add.circle(x + offsetX, y + AXLE_Y, WHEEL_RADIUS, {
        density: 0.0026,
        friction: 1.25,
        frictionStatic: 2.6,
        frictionAir: 0.004,
        restitution: 0.02,
        collisionFilter: { group: -1 },
        label: 'wheel',
      }) as unknown as Matter.Body;

    const rear = makeWheel(-AXLE_X);
    const front = makeWheel(AXLE_X);
    this.chassis = chassis;
    this.wheels = [rear, front];

    for (const wheel of this.wheels) {
      const dir = wheel === rear ? -1 : 1;
      const anchorPoints = [
        { x: dir * AXLE_X, y: AXLE_Y - 12 },
        { x: dir * AXLE_X - dir * 13, y: AXLE_Y + 10 },
      ];
      for (const local of anchorPoints) {
        const restLength = Math.hypot(local.x - dir * AXLE_X, local.y - AXLE_Y);
        scene.matter.add.constraint(
          chassis as unknown as MatterJS.BodyType,
          wheel as unknown as MatterJS.BodyType,
          restLength,
          0.28,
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
      scene.add.image(0, 0, TEX.wheel).setDisplaySize(WHEEL_TEX_SIZE, WHEEL_TEX_SIZE).setDepth(14),
      scene.add.image(0, 0, TEX.wheel).setDisplaySize(WHEEL_TEX_SIZE, WHEEL_TEX_SIZE).setDepth(14),
    ];

    this.bodyImage = scene.add
      .image(x, y, TEX.car)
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
    const powered = engineAlive && (gas || brake);
    const target = gas && engineAlive ? 0.8 : brake ? -0.4 : 0;

    for (const wheel of this.wheels) {
      const wanted = grounded ? target : gas ? 0.8 : brake ? -0.5 : wheel.angularVelocity;
      const blend = !powered ? 0.012 : grounded ? 0.09 : 0.03;
      Matter.Body.setAngularVelocity(wheel, wheel.angularVelocity + (wanted - wheel.angularVelocity) * blend);
    }

    if (!grounded && engineAlive) {
      const chassis = this.chassis;
      if (gas || brake) {
        const target = gas ? -0.3 : 0.3;
        const next = chassis.angularVelocity + (target - chassis.angularVelocity) * 0.45;
        Matter.Body.setAngularVelocity(chassis, Phaser.Math.Clamp(next, -0.32, 0.32));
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
    g.fillEllipse(chassis.position.x, groundY - 1, 118, 17);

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
