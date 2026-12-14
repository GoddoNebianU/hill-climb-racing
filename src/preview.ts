import Phaser from 'phaser';
import type { VehicleSpec } from './vehicles';
import { HEAD_TEX_SIZE, TEX, VEHICLE_HEADROOM, VEHICLE_TEX } from './textures';

/**
 * Static vehicle artwork for menus and garage cards. No physics; the run scene
 * owns the live Vehicle. Keeping one preview avoids two copies of the
 * body/wheels/head placement rules.
 */
export class VehiclePreview {
  private readonly body: Phaser.GameObjects.Image;
  private readonly head: Phaser.GameObjects.Image;
  private readonly wings: Phaser.GameObjects.Image;
  private readonly wheels: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private spec: VehicleSpec;
  private aether = false;
  private x = 0;
  private y = 0;
  private spinAngle = 0;

  constructor(scene: Phaser.Scene, spec: VehicleSpec, private readonly scale = 1) {
    this.spec = spec;
    this.wings = scene.add.image(0, 0, TEX.wings).setAlpha(0);
    this.body = scene.add.image(0, 0, VEHICLE_TEX[spec.id].key);
    this.head = scene.add.image(0, 0, TEX.head);
    this.wheels = [scene.add.image(0, 0, TEX.wheel), scene.add.image(0, 0, TEX.wheel)];
    this.apply(spec);
  }

  setDepth(depth: number): this {
    this.wheels[0].setDepth(depth);
    this.wheels[1].setDepth(depth);
    this.wings.setDepth(depth + 1);
    this.body.setDepth(depth + 2);
    this.head.setDepth(depth + 3);
    return this;
  }

  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    this.layout();
    return this;
  }

  setSpec(spec: VehicleSpec): this {
    this.apply(spec);
    this.layout();
    return this;
  }

  setAether(on: boolean): this {
    this.aether = on;
    this.apply(this.spec);
    this.layout();
    return this;
  }

  spin(deltaMs: number): void {
    this.spinAngle += deltaMs * 0.0016;
    const spec = this.spec;
    if (spec.kind === 'hover') {
      for (const wheel of this.wheels) wheel.setRotation(this.spinAngle * 0.3);
    } else {
      for (const wheel of this.wheels) wheel.setRotation(this.spinAngle);
    }
  }

  destroy(): void {
    this.body.destroy();
    this.head.destroy();
    this.wings.destroy();
    for (const wheel of this.wheels) wheel.destroy();
  }

  private apply(spec: VehicleSpec): void {
    this.spec = spec;
    const tex = VEHICLE_TEX[spec.id];
    const scale = this.scale;
    this.body.setTexture(tex.key).setDisplaySize(tex.w * scale, tex.h * scale);
    this.head
      .setDisplaySize(HEAD_TEX_SIZE * scale, HEAD_TEX_SIZE * scale)
      .setVisible(spec.rider);
    this.wings
      .setDisplaySize(tex.w * 1.45 * scale, tex.h * 1.35 * scale)
      .setAlpha(this.aether ? 0.95 : 0);
    const hover = spec.kind === 'hover';
    const wheelTexture =
      hover ? TEX.orb : spec.kind === 'gallop' || spec.kind === 'walker' ? TEX.hoof : TEX.wheel;
    for (const wheel of this.wheels) {
      wheel
        .setTexture(wheelTexture)
        .setDisplaySize(spec.wheelRadius * 2 * scale, spec.wheelRadius * 2 * scale);
    }
  }

  private layout(): void {
    const spec = this.spec;
    const scale = this.scale;
    const tex = VEHICLE_TEX[spec.id];
    const wheelSize = spec.wheelRadius * 2 * scale;
    this.body.setPosition(this.x, this.y + tex.offsetY * scale);
    this.wings.setPosition(this.x, this.y + tex.offsetY * scale);
    this.head.setPosition(this.x + spec.headX * scale, this.y + spec.headY * scale);
    this.wheels[0]
      .setPosition(this.x - spec.axleX * scale, this.y + spec.wheelDrop * scale)
      .setDisplaySize(wheelSize, wheelSize);
    this.wheels[1]
      .setPosition(this.x + spec.axleX * scale, this.y + spec.wheelDrop * scale)
      .setDisplaySize(wheelSize, wheelSize);
  }
}

/** Vertical space a preview needs above and below the chassis centre. */
export function previewExtent(spec: VehicleSpec, scale = 1): { top: number; bottom: number } {
  return {
    top: (spec.bodyH / 2 + VEHICLE_HEADROOM + 16) * scale,
    bottom: (spec.wheelDrop + spec.wheelRadius + 4) * scale,
  };
}
