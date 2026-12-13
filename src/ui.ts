import Phaser from 'phaser';
import { audio } from './audio';
import { getLanguage, setLanguage } from './i18n';

export const FONT =
  '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif';
export const COLORS = {
  ink: '#f4f7ff',
  dim: '#9fb0c9',
  accent: '#ffd35c',
  accentHex: 0xffd35c,
  green: '#6ef2a0',
  greenHex: 0x6ef2a0,
  red: '#ff7262',
  redHex: 0xff7262,
  panel: 0x081422,
};

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
  color = COLORS.ink,
  fontStyle = 'bold',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, content, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle,
      color,
      resolution: Math.min(2, window.devicePixelRatio || 1),
    })
    .setOrigin(0, 0.5);
}

export function drawPanel(
  scene: Phaser.Scene,
  width: number,
  height: number,
  fillAlpha = 0.66,
  radius = 16,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.panel, fillAlpha);
  g.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  g.lineStyle(1.5, 0xffffff, 0.14);
  g.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
  return g;
}

export type ButtonTone = 'primary' | 'ghost' | 'danger';

export interface ButtonOptions {
  width?: number;
  height?: number;
  tone?: ButtonTone;
  fontSize?: number;
  disabled?: boolean;
}

export interface UIButton {
  container: Phaser.GameObjects.Container;
  setLabel(text: string): void;
}

/** Rounded pill button with hover/press feedback and click SFX. */
export function makeButton(
  scene: Phaser.Scene,
  label: string,
  onClick: () => void,
  options: ButtonOptions = {},
): UIButton {
  const width = options.width ?? 220;
  const height = options.height ?? 56;
  const tone = options.tone ?? 'primary';

  const fill =
    tone === 'primary' ? COLORS.accentHex : tone === 'danger' ? COLORS.redHex : 0x16273e;
  const textColor = tone === 'ghost' ? COLORS.ink : '#101522';

  const bg = scene.add.graphics();
  bg.fillStyle(fill, tone === 'ghost' ? 0.9 : 1);
  bg.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  if (tone === 'ghost') {
    bg.lineStyle(1.5, 0xffffff, 0.24);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  }

  const text = scene.add
    .text(0, 0, label, {
      fontFamily: FONT,
      fontSize: `${options.fontSize ?? 20}px`,
      fontStyle: 'bold',
      color: textColor,
      resolution: Math.min(2, window.devicePixelRatio || 1),
    })
    .setOrigin(0.5);

  const container = scene.add.container(0, 0, [bg, text]);
  container.setSize(width, height);
  container.setScrollFactor(0);

  const enabled = options.disabled !== true;
  container.setAlpha(enabled ? 1 : 0.42);
  if (enabled) {
    container.setInteractive();
    if (container.input) container.input.cursor = 'pointer';
  }

  container.on('pointerover', () => {
    if (!enabled) return;
    scene.tweens.add({ targets: container, scale: 1.045, duration: 110, ease: 'Sine.Out' });
  });
  container.on('pointerout', () => {
    scene.tweens.add({ targets: container, scale: 1, duration: 130, ease: 'Sine.Out' });
  });
  container.on('pointerdown', () => {
    if (!enabled) return;
    scene.tweens.add({
      targets: container,
      scale: 0.96,
      duration: 70,
      yoyo: true,
      ease: 'Sine.In',
    });
    audio.play('click');
    onClick();
  });

  return {
    container,
    setLabel: (value: string) => {
      text.setText(value);
    },
  };
}

/** Small circular button with a procedural icon (pause, sound). */
export function makeIconButton(
  scene: Phaser.Scene,
  size: number,
  drawIcon: (g: Phaser.GameObjects.Graphics) => void,
  onClick: () => void,
): { container: Phaser.GameObjects.Container; icon: Phaser.GameObjects.Graphics } {
  const bg = scene.add.graphics();
  bg.fillStyle(COLORS.panel, 0.66);
  bg.fillCircle(0, 0, size / 2);
  bg.lineStyle(1.5, 0xffffff, 0.16);
  bg.strokeCircle(0, 0, size / 2);

  const icon = scene.add.graphics();
  drawIcon(icon);

  const container = scene.add.container(0, 0, [bg, icon]);
  container.setSize(size, size);
  container.setScrollFactor(0);
  container.setInteractive(
    new Phaser.Geom.Circle(size / 2, size / 2, size / 2),
    Phaser.Geom.Circle.Contains,
  );
  container.input!.cursor = 'pointer';
  container.on('pointerdown', () => {
    audio.play('click');
    onClick();
  });

  return { container, icon };
}

export function drawPauseIcon(g: Phaser.GameObjects.Graphics): void {
  g.clear();
  g.fillStyle(0xf4f7ff, 1);
  g.fillRoundedRect(-7, -9, 5, 18, 2);
  g.fillRoundedRect(2, -9, 5, 18, 2);
}

export function drawSoundIcon(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  g.clear();
  g.fillStyle(0xf4f7ff, 1);
  g.beginPath();
  g.moveTo(-9, -4);
  g.lineTo(-4, -4);
  g.lineTo(2, -9);
  g.lineTo(2, 9);
  g.lineTo(-4, 4);
  g.lineTo(-9, 4);
  g.closePath();
  g.fillPath();

  g.lineStyle(2, 0xf4f7ff, 1);
  if (muted) {
    g.lineBetween(5, -5, 11, 5);
    g.lineBetween(11, -5, 5, 5);
  } else {
    g.beginPath();
    g.arc(2, 0, 7, -0.85, 0.85);
    g.strokePath();
    g.beginPath();
    g.arc(2, 0, 11, -0.75, 0.75);
    g.strokePath();
  }
}

export interface LanguageSwitch {
  container: Phaser.GameObjects.Container;
  refresh(): void;
}

/** Two-segment EN / 中文 switch shared by the menu, HUD and overlays. */
export function makeLanguageSwitch(scene: Phaser.Scene): LanguageSwitch {
  const width = 84;
  const height = 30;
  const inset = 2;
  const half = width / 2;
  const bg = scene.add.graphics();
  const labelStyle = {
    fontFamily: FONT,
    fontSize: '12px',
    fontStyle: 'bold',
    resolution: Math.min(2, window.devicePixelRatio || 1),
  };
  const enText = scene.add.text(-half / 2, 0, 'EN', labelStyle).setOrigin(0.5);
  const zhText = scene.add.text(half / 2, 0, '中文', labelStyle).setOrigin(0.5);
  const enHit = scene.add
    .zone(-half / 2, 0, half, height)
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setInteractive({ useHandCursor: true });
  const zhHit = scene.add
    .zone(half / 2, 0, half, height)
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setInteractive({ useHandCursor: true });

  const container = scene.add
    .container(0, 0, [bg, enText, zhText, enHit, zhHit])
    .setScrollFactor(0)
    .setSize(width, height);

  const refresh = (): void => {
    const language = getLanguage();
    bg.clear();
    bg.fillStyle(COLORS.panel, 0.78);
    bg.fillRoundedRect(-half, -height / 2, width, height, height / 2);
    bg.lineStyle(1.4, 0xffffff, 0.18);
    bg.strokeRoundedRect(-half, -height / 2, width, height, height / 2);
    bg.fillStyle(COLORS.accentHex, 1);
    bg.fillRoundedRect(
      language === 'en' ? -half + inset : 0,
      -height / 2 + inset,
      half - inset,
      height - inset * 2,
      (height - inset * 2) / 2,
    );
    enText.setColor(language === 'en' ? '#101522' : COLORS.dim);
    zhText.setColor(language === 'zh' ? '#101522' : COLORS.dim);
  };

  const choose = (language: 'en' | 'zh'): void => {
    audio.play('click');
    setLanguage(language);
    refresh();
  };

  enHit.on('pointerdown', () => choose('en'));
  zhHit.on('pointerdown', () => choose('zh'));
  refresh();

  return { container, refresh };
}
