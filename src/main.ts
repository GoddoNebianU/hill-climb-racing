import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { GarageScene } from './scenes/GarageScene';
import { StageSelectScene } from './scenes/StageSelectScene';
import { initLanguage } from './i18n';
import './style.css';

initLanguage();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0a1426',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  render: {
    antialias: true,
    roundPixels: false,
    powerPreference: 'high-performance',
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: 0.8 },
      enableSleeping: false,
      positionIterations: 8,
      velocityIterations: 6,
      constraintIterations: 3,
    },
  },
  input: {
    activePointers: 4,
  },
  scene: [BootScene, MenuScene, StageSelectScene, GarageScene, GameScene],
};

const game = new Phaser.Game(config);

// Keep the internal resolution in sync with the CSS-sized container. Phaser's
// RESIZE mode handles most cases, but a container observer also covers mobile
// viewport/orientation changes that fire without a window resize.
const parent = document.getElementById('game');
const syncSize = (): void => {
  if (!parent) return;
  const width = parent.clientWidth;
  const height = parent.clientHeight;
  if (width > 0 && height > 0 && (game.scale.width !== width || game.scale.height !== height)) {
    game.scale.resize(width, height);
  }
};

window.addEventListener('resize', syncSize);
if (parent) new ResizeObserver(syncSize).observe(parent);
