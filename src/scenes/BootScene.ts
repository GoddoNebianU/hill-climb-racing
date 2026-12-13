import Phaser from 'phaser';
import { audio } from '../audio';
import { createTextures } from '../textures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    createTextures(this);
    audio.init();
    this.scene.start('Menu');
  }
}
