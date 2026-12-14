import Phaser from 'phaser';
import type { StagePalette } from './stages';
import type { WorldDef } from './worlds';
import { TEX } from './textures';

/**
 * Fixed-screen parallax environment shared by the menu and the run scene.
 * Everything lives in one container so a zoomed game camera can inverse-scale
 * the whole background and keep it exactly screen-sized.
 */
export class Backdrop {
  readonly root: Phaser.GameObjects.Container;
  private readonly sky: Phaser.GameObjects.Image;
  private readonly stars: Phaser.GameObjects.TileSprite;
  private readonly planet: Phaser.GameObjects.Image;
  private readonly sun: Phaser.GameObjects.Image;
  private readonly clouds: Phaser.GameObjects.TileSprite;
  private readonly farHills: Phaser.GameObjects.TileSprite;
  private readonly nearHills: Phaser.GameObjects.TileSprite;
  private cloudDrift = 0;

  constructor(scene: Phaser.Scene, depth = 0) {
    this.sky = scene.add.image(0, 0, TEX.sky).setOrigin(0, 0).setScrollFactor(0);
    this.stars = scene.add
      .tileSprite(0, 0, 100, 100, TEX.stars)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0);
    this.planet = scene.add
      .image(0, 0, TEX.planet)
      .setScrollFactor(0)
      .setAlpha(0);
    this.sun = scene.add.image(0, 0, TEX.sun).setScrollFactor(0);
    this.clouds = scene.add
      .tileSprite(0, 0, 100, 320, TEX.clouds)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0.45);
    this.farHills = scene.add.tileSprite(0, 0, 100, 600, TEX.hillsFar).setOrigin(0, 0).setScrollFactor(0);
    this.nearHills = scene.add.tileSprite(0, 0, 100, 600, TEX.hillsNear).setOrigin(0, 0).setScrollFactor(0);

    this.root = scene.add
      .container(0, 0, [this.sky, this.stars, this.planet, this.sun, this.clouds, this.farHills, this.nearHills])
      .setScrollFactor(0)
      .setDepth(depth);

    this.layout(scene.scale.width, scene.scale.height);
  }

  layout(width: number, height: number): void {
    this.sky.setDisplaySize(width, height);
    this.stars.setPosition(0, 0).setSize(width, height);
    this.clouds.setPosition(0, -30).setSize(width, 320);

    // Texture ridges sit at y=170/210 and fill all the way down, so the layers
    // never expose the warm horizon between the terrain and their base.
    const farY = height * 0.5 - 170;
    const nearY = height * 0.6 - 210;
    this.farHills.setPosition(0, farY).setSize(width, 600);
    this.nearHills.setPosition(0, nearY).setSize(width, 600);

    this.sun
      .setDisplaySize(400, 400)
      .setPosition(width * 0.72, height * 0.235)
      .setAlpha(width < 560 ? 0.45 : 1);
    this.planet
      .setDisplaySize(300, 300)
      .setPosition(width * 0.78, height * 0.24);
  }

  /** Recolors the sky and ridges so each stage reads differently at a glance. */
  applyStage(palette: StagePalette): void {
    this.sky.setTint(palette.skyTint);
    this.sun.setTint(palette.sunTint).setScale(1);
    this.farHills.setTint(palette.hillTint);
    this.nearHills.setTint(palette.hillTint);
    this.stars.setAlpha(0);
    this.planet.setAlpha(0);
    this.clouds.setAlpha(0.45).setTint(0xffffff);
  }

  /** Applies a world's atmosphere: star field, planet disc, sun and haze. */
  applyWorld(world: WorldDef): void {
    this.sky.setTint(world.palette.skyTint);
    this.sun.setTint(world.sky.sunTint).setScale(world.sky.sunScale);
    this.farHills.setTint(world.sky.hillTint);
    this.nearHills.setTint(world.sky.hillTint);
    this.clouds.setAlpha(world.sky.cloudAlpha).setTint(world.sky.cloudTint);
    this.stars.setAlpha(world.sky.starAlpha);
    this.planet
      .setAlpha(world.sky.planetAlpha)
      .setTint(world.sky.planetTint)
      .setScale(world.sky.planetScale);
  }

  /** Inverse-scales the layer so a zoomed camera still fills the screen. */
  setScreenScale(scale: number, width: number, height: number): void {
    this.root.setScale(scale);
    this.root.setPosition((width / 2) * (1 - scale), (height / 2) * (1 - scale));
  }

  update(scrollX: number, deltaMs: number, speed = 1): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.cloudDrift += dt * 5 * speed;
    this.stars.tilePositionX = scrollX * 0.012 + this.cloudDrift * 0.12;
    this.clouds.tilePositionX = scrollX * 0.045 + this.cloudDrift;
    this.farHills.tilePositionX = scrollX * 0.18;
    this.nearHills.tilePositionX = scrollX * 0.42;
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
