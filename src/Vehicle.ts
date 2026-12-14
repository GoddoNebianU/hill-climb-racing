import Matter from 'matter-js';
import type * as Phaser from 'phaser';
import { clamp, wrapAngle } from './math';
import { aetherSpec, type VehicleSpec } from './vehicles';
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
 * Matter applies force as `force / mass * step^2`, so a velocity change meant
 * per step needs this factor to stay independent of the integrator.
 */
const STEP_MS = 1000 / 60;
const FORCE_PER_ACCEL = 1 / (STEP_MS * STEP_MS);

/**
 * Chassis + two driven wheel/foot bodies held by a triangulated spring axle.
 * All art is positioned from the physics bodies every frame. Body size, wheel
 * radius, axle width, suspension, torque, top speed, grip, locomotion and air
 * control come from VehicleSpec, so vehicle choice, world rules and the aether
 * transformation change real physics, not just numbers on screen.
 */
export class Vehicle {
  readonly chassis: Matter.Body;
  readonly wheels: [Matter.Body, Matter.Body];
  readonly headRadius = HEAD_RADIUS;
  readonly wheelRadius: number;
  readonly groundSpec: VehicleSpec;
  private spec: VehicleSpec;
  private aether = false;

  private readonly bodyImage: Phaser.GameObjects.Image;
  private readonly headImage: Phaser.GameObjects.Image;
  private readonly wings: Phaser.GameObjects.Image;
  private readonly wheelImages: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly suspension: Phaser.GameObjects.Graphics;
  private readonly anchors: Anchor[] = [];
  private stride = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: VehicleSpec) {
    this.groundSpec = spec;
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

    const wheelMask = spec.kind === 'hover' ? 0 : 1;
    const makeWheel = (offsetX: number): Matter.Body =>
      scene.matter.add.circle(x + offsetX, y + spec.wheelDrop, spec.wheelRadius, {
        density: spec.wheelDensity,
        friction: 1.15 * spec.grip,
        frictionStatic: 2.5 * spec.grip,
        frictionAir: 0.003,
        restitution: 0.03,
        collisionFilter: { group: -1, mask: wheelMask },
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

    const wheelTexture =
      spec.kind === 'hover'
        ? TEX.orb
        : spec.kind === 'gallop' || spec.kind === 'walker'
          ? TEX.hoof
          : TEX.wheel;
    this.wheelImages = [
      scene.add
        .image(0, 0, wheelTexture)
        .setDisplaySize(spec.wheelRadius * 2, spec.wheelRadius * 2)
        .setDepth(14),
      scene.add
        .image(0, 0, wheelTexture)
        .setDisplaySize(spec.wheelRadius * 2, spec.wheelRadius * 2)
        .setDepth(14),
    ];

    const tex = VEHICLE_TEX[spec.id];
    this.wings = scene.add
      .image(x, y + tex.offsetY, TEX.wings)
      .setDisplaySize(tex.w * 1.45, tex.h * 1.35)
      .setDepth(14)
      .setAlpha(0);
    this.bodyImage = scene.add
      .image(x, y + tex.offsetY, tex.key)
      .setDisplaySize(tex.w, tex.h)
      .setDepth(15)
      .setRotation(chassis.angle);

    this.headImage = scene.add
      .image(x + spec.headX, y + spec.headY, TEX.head)
      .setDisplaySize(HEAD_TEX_SIZE, HEAD_TEX_SIZE)
      .setDepth(16)
      .setRotation(chassis.angle)
      .setVisible(spec.rider);

    this.applyKindVisuals();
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
    return this.groundSpec.bodyW;
  }

  get angularSpeed(): number {
    return this.chassis.angularVelocity;
  }

  get isAether(): boolean {
    return this.aether;
  }

  get currentSpec(): VehicleSpec {
    return this.spec;
  }

  /** Toggles the aether form: wings out, wheel contact off, hover handling. */
  setAether(on: boolean): void {
    if (this.aether === on) return;
    this.aether = on;
    this.spec = on ? aetherSpec(this.groundSpec) : this.groundSpec;
    const mask = this.spec.kind === 'hover' ? 0 : 1;
    for (const wheel of this.wheels) {
      wheel.collisionFilter.mask = mask;
      Matter.Body.setAngularVelocity(wheel, wheel.angularVelocity * 0.5);
    }
    this.applyKindVisuals();
  }

  private applyKindVisuals(): void {
    const hover = this.spec.kind === 'hover';
    const wheelTexture =
      hover ? TEX.orb : this.spec.kind === 'gallop' || this.spec.kind === 'walker' ? TEX.hoof : TEX.wheel;
    for (const image of this.wheelImages) {
      image.setTexture(wheelTexture).setAlpha(hover ? 0.9 : 1);
    }
    this.headImage.setVisible(this.spec.rider);
    this.wings.setAlpha(this.aether ? 0.95 : 0);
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
   * the air the same inputs pitch the body. Hover forms thrust and float at
   * their hull height; galloping mounts pulse forward on each stride.
   */
  drive(
    dt: number,
    gas: boolean,
    brake: boolean,
    grounded: [boolean, boolean],
    engineAlive: boolean,
    groundAngle: number,
    groundY: number,
    gravity: number,
  ): void {
    const spec = this.spec;
    const chassis = this.chassis;
    const anyGround = grounded[0] || grounded[1];
    const powered = engineAlive && (gas || brake);
    // Matter steps at a fixed 60 Hz, so forces meant for one step are spread
    // across however many drive() calls happen per rendered frame.
    const callsPerStep = clamp(dt * 60, 0, 3);

    if (spec.kind === 'hover') {
      this.hoverDrive(dt, gas, brake, engineAlive, groundY, gravity);
      return;
    }

    const targetLinear = gas ? spec.topSpeed : brake ? -spec.topSpeed * 0.42 : 0;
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
    if (powered && anyGround) {
      const desired = gas ? spec.topSpeed : -spec.topSpeed * 0.42;
      const diff = desired - chassis.velocity.x;
      if (Math.abs(diff) > 0.04) {
        const accel = clamp(diff * 0.12, -0.5, 0.5) * spec.torque * spec.grip;
        Matter.Body.applyForce(chassis, chassis.position, {
          x: accel * chassis.mass * FORCE_PER_ACCEL * callsPerStep,
          y: 0,
        });
      }
    }

    // Hooves kick in pulses instead of a steady push: fast, but loose on climbs.
    if (spec.kind === 'gallop' && engineAlive && gas && anyGround) {
      this.stride += dt * (7 + spec.topSpeed * 0.6);
      if (this.stride >= Math.PI * 2) {
        this.stride -= Math.PI * 2;
        Matter.Body.setVelocity(chassis, {
          x: Math.min(spec.topSpeed * 1.05, chassis.velocity.x + 0.55 + spec.torque * 0.25),
          y: Math.max(-1.6, chassis.velocity.y - 0.5),
        });
      }
    }

    // Thrust form: wheels still steer, and the jet adds a hard shove. No
    // vertical assist: continuous lift tears the wheel constraints apart.
    if (spec.kind === 'thrust' && engineAlive && gas) {
      Matter.Body.applyForce(chassis, chassis.position, {
        x: 0.25 * chassis.mass * FORCE_PER_ACCEL * callsPerStep,
        y: 0,
      });
    }

    // Speed-squared air drag, plus a little rolling resistance on the ground.
    const v = chassis.velocity;
    const speed = Math.hypot(v.x, v.y);
    if (speed > 0.02) {
      const decel = (0.00034 * speed * speed + (anyGround ? 0.0009 : 0.0003)) * 60 * dt;
      Matter.Body.applyForce(chassis, chassis.position, {
        x: -(v.x / speed) * decel * chassis.mass * FORCE_PER_ACCEL * callsPerStep,
        y: 0,
      });
    }

    // On the ground the suspension keeps the body aligned with the wheelbase
    // slope. Without this the wheel torque pitches a long car over on the
    // first bump. In the air the player still has full rotation authority.
    if (engineAlive && anyGround) {
      if (grounded[0] && grounded[1]) {
        const error = wrapAngle(groundAngle - chassis.angle);
        const targetAngle = clamp(error * 0.35, -0.12, 0.12);
        const blend = 1 - Math.exp(-dt * 10);
        Matter.Body.setAngularVelocity(
          chassis,
          chassis.angularVelocity + (targetAngle - chassis.angularVelocity) * blend,
        );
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

    this.clampMotion();
    if (!anyGround && engineAlive) {
      if (gas || brake) {
        // Deliberate, controllable flips: a full loop takes about a second of
        // held input, not a fifth of a second.
        const spin = 0.09 * spec.airControl;
        const limit = 0.11 * spec.airControl;
        const wanted = gas ? -spin : spin;
        const blend = 1 - Math.exp(-dt * 4.5);
        const next = chassis.angularVelocity + (wanted - chassis.angularVelocity) * blend;
        Matter.Body.setAngularVelocity(chassis, clamp(next, -limit, limit));
      } else {
        Matter.Body.setAngularVelocity(chassis, chassis.angularVelocity * Math.pow(0.975, dt * 60));
      }
    }
  }

  private hoverDrive(
    dt: number,
    gas: boolean,
    brake: boolean,
    engineAlive: boolean,
    groundY: number,
    gravity: number,
  ): void {
    const spec = this.spec;
    const chassis = this.chassis;
    const mass = chassis.mass;

    if (engineAlive && (gas || brake)) {
      const desired = gas ? spec.topSpeed * 1.02 : -spec.topSpeed * 0.58;
      const diff = desired - chassis.velocity.x;
      const push = clamp(diff * 0.016, -0.035, 0.035) * (0.7 + spec.torque * 0.4);
      Matter.Body.applyForce(chassis, chassis.position, { x: push * mass, y: 0 });
    }

    // Altitude hold: cancel world gravity, then spring toward hull height.
    const targetY = groundY - (spec.hoverHeight + spec.wheelRadius * 0.55);
    const error = targetY - chassis.position.y;
    const lift = clamp(
      -gravity * 0.001 * 1.04 + error * 0.0018 - chassis.velocity.y * 0.022,
      -0.02,
      0.045,
    );
    Matter.Body.applyForce(chassis, chassis.position, { x: 0, y: lift * mass });
    if (chassis.velocity.y > 9) Matter.Body.setVelocity(chassis, { x: chassis.velocity.x, y: 9 });

    // Horizon drag and gentle self-levelling keep the flight readable.
    const v = chassis.velocity;
    if (Math.abs(v.x) > 0.02) {
      Matter.Body.applyForce(chassis, chassis.position, {
        x: -Math.sign(v.x) * 0.00022 * v.x * v.x * mass,
        y: 0,
      });
    }
    const level = wrapAngle(-chassis.angle);
    const levelled = chassis.angularVelocity + clamp(level * 0.1, -0.03, 0.03);
    Matter.Body.setAngularVelocity(chassis, levelled * Math.pow(0.97, dt * 60));

    if (gas || brake) {
      Matter.Body.setAngularVelocity(
        chassis,
        chassis.angularVelocity + (gas ? -0.004 : 0.004) * spec.airControl,
      );
    }
    this.clampMotion();
  }

  /** Hard ceiling on body speed; keeps a strained spring from exploding. */
  private clampMotion(): void {
    const chassis = this.chassis;
    const limit = Math.max(18, this.spec.topSpeed * 2.1);
    const velocity = chassis.velocity;
    const speed = Math.hypot(velocity.x, velocity.y);
    if (!Number.isFinite(speed) || !Number.isFinite(chassis.position.x) || !Number.isFinite(chassis.position.y)) {
      Matter.Body.setVelocity(chassis, { x: 0, y: 0 });
      Matter.Body.setAngularVelocity(chassis, 0);
      return;
    }
    if (speed > limit) {
      Matter.Body.setVelocity(chassis, {
        x: (velocity.x / speed) * limit,
        y: (velocity.y / speed) * limit,
      });
    }
    for (const wheel of this.wheels) {
      const dx = wheel.position.x - chassis.position.x;
      const dy = wheel.position.y - chassis.position.y;
      if (Math.abs(dx) > 420 || Math.abs(dy) > 420 || !Number.isFinite(dx) || !Number.isFinite(dy)) {
        const dir = wheel === this.wheels[0] ? -1 : 1;
        Matter.Body.setPosition(wheel, {
          x: chassis.position.x + dir * this.groundSpec.axleX,
          y: chassis.position.y + this.groundSpec.wheelDrop,
        });
        Matter.Body.setVelocity(wheel, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(wheel, 0);
      }
      const wheelSpeed = Math.hypot(wheel.velocity.x, wheel.velocity.y);
      if (!Number.isFinite(wheelSpeed)) {
        Matter.Body.setVelocity(wheel, { x: 0, y: 0 });
      } else if (wheelSpeed > limit) {
        Matter.Body.setVelocity(wheel, {
          x: (wheel.velocity.x / wheelSpeed) * limit,
          y: (wheel.velocity.y / wheelSpeed) * limit,
        });
      }
    }
  }

  sync(groundY: number): void {
    const chassis = this.chassis;
    const hover = this.spec.kind === 'hover';

    this.bodyImage
      .setPosition(chassis.position.x, chassis.position.y + VEHICLE_TEX[this.groundSpec.id].offsetY)
      .setRotation(chassis.angle);
    this.wings
      .setPosition(chassis.position.x, chassis.position.y + VEHICLE_TEX[this.groundSpec.id].offsetY)
      .setRotation(chassis.angle);

    const head = this.headWorld();
    this.headImage.setPosition(head.x, head.y).setRotation(chassis.angle);

    const g = this.suspension;
    g.clear();

    // Contact shadow projected onto the hillside.
    if (!hover) {
      g.fillStyle(0x000000, 0.26);
      g.fillEllipse(chassis.position.x, groundY - 1, this.groundSpec.bodyW * 0.92, 15);
    } else {
      g.fillStyle(0xbfe4ff, 0.16);
      g.fillEllipse(chassis.position.x, groundY - 2, this.groundSpec.bodyW * 0.8, 10);
    }

    for (let i = 0; i < this.wheels.length; i++) {
      const wheel = this.wheels[i];
      this.wheelImages[i]
        .setPosition(wheel.position.x, wheel.position.y)
        .setRotation(hover ? wheel.angle * 0.2 : wheel.angle);
      if (hover) {
        this.wheelImages[i].setDisplaySize(
          this.wheelRadius * 2.4,
          this.wheelRadius * 2.4,
        );
      }
    }

    if (!hover && this.spec.kind !== 'gallop') {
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

    if (this.aether) {
      g.lineStyle(2, 0xffe6a0, 0.5 + 0.2 * Math.sin(chassis.position.x * 0.05));
      g.strokeCircle(chassis.position.x, chassis.position.y, this.groundSpec.bodyW * 0.52);
    }
  }
}
