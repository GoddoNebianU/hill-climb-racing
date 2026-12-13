import Phaser from 'phaser';
import { TEX } from './textures';

/**
 * Fixed-screen parallax environment shared by the menu and the run scene.
 * Layers are TileSprites whose tile position is driven by world scroll.
 */
export class Backdrop {
  readonly sky: Phaser.GameObjects.Image;
  private readonly sun: Phaser.GameObjects.Image;
  private readonly clouds: Phaser.GameObjects.TileSprite;
  private readonly farHills: Phaser.GameObjects.TileSprite;
  private readonly nearHills: Phaser.GameObjects.TileSprite;
  private cloudDrift = 0;

  constructor(scene: Phaser.Scene, depth = 0) {
    this.sky = scene.add
      .image(0, 0, TEX.sky)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth);

    this.sun = scene.add
      .image(0, 0, TEX.sun)
      .setScrollFactor(0)
      .setDepth(depth + 0.1);

    this.clouds = scene.add
      .tileSprite(0, 0, 100, 320, TEX.clouds)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth + 0.2)
      .setAlpha(0.45);

    this.farHills = scene.add
      .tileSprite(0, 0, 100, 600, TEX.hillsFar)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth + 0.3);

    this.nearHills = scene.add
      .tileSprite(0, 0, 100, 600, TEX.hillsNear)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth + 0.4);

    this.layout(scene.scale.width, scene.scale.height);
  }

  layout(width: number, height: number): void {
    this.sky.setDisplaySize(width, height);

    this.clouds.setPosition(0, -30).setSize(width, 320);

    // Texture ridges sit at y=170/210 and fill all the way down, so the layers
    // never expose the warm horizon between the terrain and their base.
    const farY = height * 0.5 - 170;
    const nearY = height * 0.6 - 210;
    this.farHills.setPosition(0, farY).setSize(width, 600);
    this.nearHills.setPosition(0, nearY).setSize(width, 600);

    this.sun.setDisplaySize(400, 400).setPosition(width * 0.72, height * 0.235);
  }

  update(scrollX: number, deltaMs: number, speed = 1): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.cloudDrift += dt * 5 * speed;
    this.clouds.tilePositionX = scrollX * 0.045 + this.cloudDrift;
    this.farHills.tilePositionX = scrollX * 0.18;
    this.nearHills.tilePositionX = scrollX * 0.42;
  }

  destroy(): void {
    this.sky.destroy();
    this.sun.destroy();
    this.clouds.destroy();
    this.farHills.destroy();
    this.nearHills.destroy();
  }
}
