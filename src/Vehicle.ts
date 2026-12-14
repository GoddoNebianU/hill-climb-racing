import Matter from 'matter-js';
import Phaser from 'phaser';
import type { VehicleSpec } from './progression';
import { HEAD_TEX_SIZE, TEX, VEHICLE_TEX } from './textures';

export const HEAD_RADIUS = 11;

interface Anchor {
  body: Matter.Body;
  local: Matter.Vector;
}

/** Converts a target linear speed (px/step) into wheel angular speed. */
function wheelOmega(linear: number, radius: number): number {
  return linear / Math.max(1, radius);
}

/**
 * Chassis + two driven wheels held by a triangulated spring axle.
 * All art is positioned from the physics bodies every frame.
 * Body size, wheel radius, axle width, suspension, torque, top speed, grip and
 * air control come from VehicleSpec, so the garage and the stage change real
 * physics, not just numbers on screen.
 */
export class Vehicle {
  readonly chassis: Matter.Body;
  readonly wheels: [Matter.Body, Matter.Body];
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

    const chassis = scene.matter.add.rectangle(x, y, spec.bodyW, spec.bodyH, {
      density: spec.chassisDensity,
      friction: 0.4,
      frictionStatic: 0.65,
      frictionAir: 0.002,
      restitution: 0.05,
      chamfer: { radius: Math.min(6, spec.bodyH * 0.16) },
      collisionFilter: { group: -1 },
      label: 'chassis',
    }) as unknown as Matter.Body;

    const makeWheel = (offsetX: number): Matter.Body =>
      scene.matter.add.circle(x + offsetX, y + spec.wheelDrop, spec.wheelRadius, {
        density: spec.wheelDensity,
        friction: 1.15 * spec.grip,
        frictionStatic: 2.5 * spec.grip,
        frictionAir: 0.003,
        restitution: 0.03,
        collisionFilter: { group: -1 },
        label: 'wheel',
      }) as unknown as Matter.Body;

    const rear = makeWheel(-spec.axleX);
    const front = makeWheel(spec.axleX);
    this.chassis = chassis;
    this.wheels = [rear, front];

    for (const wheel of this.wheels) {
      const dir = wheel === rear ? -1 : 1;
      const wheelPoint = { x: dir * spec.axleX, y: spec.wheelDrop };
      const anchorPoints = [
        { x: dir * spec.axleX * 0.82, y: spec.wheelDrop - 13 },
        { x: dir * spec.axleX * 0.55, y: spec.wheelDrop + 7 },
      ];
      for (const local of anchorPoints) {
        const restLength = Math.hypot(local.x - wheelPoint.x, local.y - wheelPoint.y);
        scene.matter.add.constraint(
          chassis as unknown as MatterJS.BodyType,
          wheel as unknown as MatterJS.BodyType,
          restLength,
          spec.suspensionStiffness,
          {
            pointA: { x: local.x, y: local.y },
            pointB: { x: 0, y: 0 },
            damping: 0.16,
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

    const tex = VEHICLE_TEX[spec.id];
    this.bodyImage = scene.add
      .image(x, y + tex.offsetY, tex.key)
      .setDisplaySize(tex.w, tex.h)
      .setDepth(15)
      .setRotation(chassis.angle);

    this.headImage = scene.add
      .image(x + spec.headX, y + spec.headY, TEX.head)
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

  get bodyWidth(): number {
    return this.spec.bodyW;
  }

  get angularSpeed(): number {
    return this.chassis.angularVelocity;
  }

  headWorld(): { x: number; y: number } {
    const cos = Math.cos(this.chassis.angle);
    const sin = Math.sin(this.chassis.angle);
    return {
      x: this.chassis.position.x + this.spec.headX * cos - this.spec.headY * sin,
      y: this.chassis.position.y + this.spec.headX * sin + this.spec.headY * cos,
    };
  }

  /**
   * Gas and brake drive the wheels through a torque-scaled approach rate; in
   * the air the same inputs pitch the body. Drag and torque reaction are the
   * only forces added directly to the chassis.
   */
  drive(
    dt: number,
    gas: boolean,
    brake: boolean,
    grounded: [boolean, boolean],
    engineAlive: boolean,
    groundAngle: number,
  ): void {
    const spec = this.spec;
    const chassis = this.chassis;
    const anyGround = grounded[0] || grounded[1];
    const powered = engineAlive && (gas || brake);
    const targetLinear = gas ? spec.topSpeed * 0.9 : brake ? -spec.topSpeed * 0.42 : 0;
    const target = wheelOmega(targetLinear, spec.wheelRadius);

    for (let i = 0; i < this.wheels.length; i++) {
      const wheel = this.wheels[i];
      const omega = wheel.angularVelocity;
      if (powered && grounded[i]) {
        // Wheelspin on loose ground: torque sets how quickly the wheel catches
        // the target, so a big engine spins up harder than a stock one.
        const blend = 1 - Math.exp(-dt * (5 + 5.4 * spec.torque));
        Matter.Body.setAngularVelocity(wheel, omega + (target - omega) * blend);
      } else if (grounded[i]) {
        // Free rolling follows the chassis so the tyre does not scrub.
        const roll = wheelOmega(chassis.velocity.x, spec.wheelRadius);
        const blend = 1 - Math.exp(-dt * 1.6);
        Matter.Body.setAngularVelocity(wheel, omega + (roll - omega) * blend);
      } else {
        const spin = gas ? 0.55 : brake ? -0.4 : omega * 0.99;
        const blend = 1 - Math.exp(-dt * (powered ? 2.6 : 0.8));
        Matter.Body.setAngularVelocity(wheel, omega + (spin - omega) * blend);
      }
    }

    // Matter tyre friction alone tops out far below the target speed (the
    // contact patch slips), so the engine also pushes the chassis directly.
    // Grip and torque scale the push, and steep climbs still cost speed.
    if (engineAlive && anyGround) {
      const desired = gas ? spec.topSpeed * 0.9 : brake ? -spec.topSpeed * 0.42 : 0;
      const diff = desired - chassis.velocity.x;
      if (Math.abs(diff) > 0.04) {
        const accel = Phaser.Math.Clamp(diff * 0.018, -0.03, 0.03) * spec.torque * spec.grip;
        Matter.Body.applyForce(chassis, chassis.position, { x: accel * chassis.mass, y: 0 });
      }
    }

    // Speed-squared air drag, plus a little rolling resistance on the ground.
    const v = chassis.velocity;
    const speed = Math.hypot(v.x, v.y);
    if (speed > 0.02) {
      const decel = (0.00034 * speed * speed + (anyGround ? 0.0009 : 0.0003)) * 60 * dt;
      Matter.Body.applyForce(chassis, chassis.position, {
        x: -(v.x / speed) * decel * chassis.mass,
        y: 0,
      });
    }

    // On the ground the suspension keeps the body aligned with the wheelbase
    // slope. Without this the wheel torque pitches a long car over on the
    // first bump. In the air the player still has full rotation authority.
    if (engineAlive && anyGround) {
      if (grounded[0] && grounded[1]) {
        const error = Phaser.Math.Angle.Wrap(groundAngle - chassis.angle);
        const target = Phaser.Math.Clamp(error * 0.35, -0.12, 0.12);
        const blend = 1 - Math.exp(-dt * 10);
        Matter.Body.setAngularVelocity(chassis, chassis.angularVelocity + (target - chassis.angularVelocity) * blend);
      } else {
        Matter.Body.setAngularVelocity(chassis, chassis.angularVelocity * Math.pow(0.985, dt * 60));
      }
    }

    // Throttle reaction: the nose lifts a little from a standstill, enough to
    // feel the torque without looping the car on every bump.
    if (gas && grounded[0] && anyGround && Math.abs(v.x) < 4) {
      const next = chassis.angularVelocity - 0.0001 * spec.torque * dt * 60;
      Matter.Body.setAngularVelocity(chassis, Math.max(-0.025, next));
    }

    if (!anyGround && engineAlive) {
      if (gas || brake) {
        // Deliberate, controllable flips: a full loop takes about a second of
        // held input, not a fifth of a second.
        const spin = 0.09 * spec.airControl;
        const limit = 0.11 * spec.airControl;
        const wanted = gas ? -spin : spin;
        const blend = 1 - Math.exp(-dt * 4.5);
        const next = chassis.angularVelocity + (wanted - chassis.angularVelocity) * blend;
        Matter.Body.setAngularVelocity(chassis, Phaser.Math.Clamp(next, -limit, limit));
      } else {
        Matter.Body.setAngularVelocity(chassis, chassis.angularVelocity * Math.pow(0.975, dt * 60));
      }
    }
  }

  sync(groundY: number): void {
    const chassis = this.chassis;

    this.bodyImage
      .setPosition(chassis.position.x, chassis.position.y + VEHICLE_TEX[this.spec.id].offsetY)
      .setRotation(chassis.angle);

    const head = this.headWorld();
    this.headImage.setPosition(head.x, head.y).setRotation(chassis.angle);

    const g = this.suspension;
    g.clear();

    // Contact shadow projected onto the hillside.
    g.fillStyle(0x000000, 0.26);
    g.fillEllipse(chassis.position.x, groundY - 1, this.spec.bodyW * 0.92, 15);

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
      g.lineStyle(5, 0x2b2432, 0.95);
      g.lineBetween(ax, ay, anchor.body.position.x, anchor.body.position.y);
      g.lineStyle(1.6, 0x8a7c96, 0.75);
      g.lineBetween(ax, ay, anchor.body.position.x, anchor.body.position.y);
    }
  }
}
