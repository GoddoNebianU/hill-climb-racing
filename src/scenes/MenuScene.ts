import Phaser from 'phaser';
import gsap from 'gsap';
import { Backdrop } from '../Backdrop';
import { audio } from '../audio';
import { loadProgress } from '../save';
import { createDefaultProgress, vehicleSpec, type ProgressData } from '../progression';
import { HEAD_TEX_SIZE, TEX, VEHICLE_TEX } from '../textures';
import { onLanguageChange, t, STAGE_NAME_KEYS } from '../i18n';
import { stageById } from '../stages';
import {
  COLORS,
  FONT,
  addText,
  drawSoundIcon,
  makeButton,
  makeIconButton,
  makeLanguageSwitch,
  type LanguageSwitch,
  type UIButton,
} from '../ui';

const HERO_SCALE = 1.3;

export class MenuScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private title!: Phaser.GameObjects.Text;
  private accentLine!: Phaser.GameObjects.Text;
  private eyebrow!: Phaser.GameObjects.Text;
  private tagline!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private bestPanel!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.Text;
  private coinIcon!: Phaser.GameObjects.Image;
  private stageLine!: Phaser.GameObjects.Text;
  private progress!: ProgressData;
  private controls!: Phaser.GameObjects.Text;
  private ground!: Phaser.GameObjects.Graphics;
  private car!: Phaser.GameObjects.Image;
  private head!: Phaser.GameObjects.Image;
  private wheels: Phaser.GameObjects.Image[] = [];
  private play!: Phaser.GameObjects.Container;
  private playUI!: UIButton;
  private stages!: Phaser.GameObjects.Container;
  private garage!: Phaser.GameObjects.Container;
  private garageUI!: UIButton;
  private muteButton!: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Graphics;
  private langSwitch!: LanguageSwitch;
  private unsubLanguage: (() => void) | null = null;
  private scroll = 0;
  private heroSpin = 0;
  private starting = false;
  private introTargets: Phaser.GameObjects.GameObject[] = [];
  private heroBase = { x: 0, y: 0 };
  private heroSpec = vehicleSpec(createDefaultProgress());

  constructor() {
    super('Menu');
  }

  create(): void {
    this.starting = false;
    this.progress = loadProgress();
    this.scroll = 0;
    this.backdrop = new Backdrop(this, 0);
    this.backdrop.applyStage(stageById(this.progress.stage).palette);

    this.ground = this.add.graphics().setDepth(5);

    this.car = this.add.image(0, 0, VEHICLE_TEX.jeep.key).setDepth(7);
    this.wheels = [
      this.add.image(0, 0, TEX.wheel).setDepth(6),
      this.add.image(0, 0, TEX.wheel).setDepth(6),
    ];
    this.head = this.add.image(0, 0, TEX.head).setDepth(9);

    this.eyebrow = addText(this, 0, 0, t('menu.eyebrow'), 15, COLORS.accent).setOrigin(0.5).setDepth(10);
    this.title = this.add
      .text(0, 0, t('menu.title'), {
        fontFamily: FONT,
        fontStyle: 'bold',
        color: COLORS.ink,
        resolution: Math.min(2, window.devicePixelRatio || 1),
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.title.setShadow(0, 6, 'rgba(0, 0, 0, 0.55)', 12, true, true);

    this.accentLine = this.add
      .text(0, 0, t('menu.subtitle'), {
        fontFamily: FONT,
        fontStyle: 'bold',
        color: COLORS.accent,
        resolution: Math.min(2, window.devicePixelRatio || 1),
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.accentLine.setShadow(0, 4, 'rgba(0, 0, 0, 0.45)', 8, true, true);

    this.bestPanel = this.add.graphics().setDepth(11);
    this.bestText = addText(this, 0, 0, '', 18, COLORS.ink).setOrigin(0.5).setDepth(12);
    this.coinText = addText(this, 0, 0, '', 13, COLORS.accent).setOrigin(0.5).setDepth(12);
    this.coinIcon = this.add.image(0, 0, TEX.coin).setDisplaySize(18, 18).setDepth(12);
    this.stageLine = addText(this, 0, 0, '', 13, COLORS.ink).setOrigin(0.5).setDepth(12);
    this.stageLine.setStroke('#071324', 2);
    this.coinText.setStroke('#071324', 2);

    this.tagline = addText(this, 0, 0, t('menu.tagline'), 16, COLORS.dim)
      .setOrigin(0.5)
      .setDepth(10);
    this.tagline.setStroke('#071324', 3);

    const play = makeButton(this, t('menu.play'), () => this.startGame(), {
      width: 260,
      height: 60,
      fontSize: 21,
    });
    this.playUI = play;
    this.play = play.container;
    this.play.setDepth(20);

    const stages = makeButton(this, t('menu.stages'), () => this.openStages(), {
      width: 220,
      height: 46,
      tone: 'ghost',
      fontSize: 17,
    });
    this.stages = stages.container;
    this.stages.setDepth(20);

    const garage = makeButton(this, t('menu.garage'), () => this.openGarage(), {
      width: 220,
      height: 46,
      tone: 'ghost',
      fontSize: 17,
    });
    this.garageUI = garage;
    this.garage = garage.container;
    this.garage.setDepth(20);

    const mute = makeIconButton(
      this,
      46,
      (g) => drawSoundIcon(g, audio.muted),
      () => {
        audio.toggleMute();
        drawSoundIcon(this.muteIcon, audio.muted);
      },
    );
    this.muteButton = mute.container.setDepth(20);
    this.muteIcon = mute.icon;

    this.langSwitch = makeLanguageSwitch(this);
    this.langSwitch.container.setDepth(20);

    this.controls = addText(this, 0, 0, t('menu.controls'), 13, COLORS.dim)
      .setOrigin(0.5)
      .setDepth(12);

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard?.on('keydown-ENTER', this.startGame, this);
    this.input.keyboard?.on('keydown-SPACE', this.startGame, this);
    this.input.keyboard?.on('keydown-G', this.openGarage, this);
    this.input.keyboard?.on('keydown-S', this.openStages, this);
    this.input.keyboard?.on('keydown-M', () => {
      audio.toggleMute();
      drawSoundIcon(this.muteIcon, audio.muted);
    });

    this.applyLanguage();
    this.unsubLanguage = onLanguageChange(() => this.applyLanguage());

    this.introTargets = [
      this.eyebrow,
      this.title,
      this.accentLine,
      this.tagline,
      this.play,
      this.stages,
      this.garage,
      this.bestText,
      this.bestPanel,
      this.coinText,
      this.coinIcon,
      this.stageLine,
    ];
    gsap.from(this.introTargets, {
      alpha: 0,
      y: '+=16',
      duration: 0.55,
      stagger: 0.06,
      ease: 'power3.out',
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard?.off('keydown-ENTER', this.startGame, this);
      this.input.keyboard?.off('keydown-SPACE', this.startGame, this);
      this.input.keyboard?.off('keydown-G', this.openGarage, this);
      this.input.keyboard?.off('keydown-S', this.openStages, this);
      this.unsubLanguage?.();
      this.unsubLanguage = null;
      gsap.killTweensOf(this.introTargets);
      this.backdrop.destroy();
    });
  }

  private handleResize(): void {
    this.layout(this.scale.width, this.scale.height);
  }

  private applyLanguage(): void {
    this.eyebrow.setText(t('menu.eyebrow'));
    this.title.setText(t('menu.title'));
    this.accentLine.setText(t('menu.subtitle'));
    this.tagline.setText(t('menu.tagline'));
    this.playUI.setLabel(t('menu.play'));
    this.garageUI.setLabel(t('menu.garage'));
    this.controls.setText(t('menu.controls'));
    this.langSwitch.refresh();
    this.layout(this.scale.width, this.scale.height);
  }

  private layout(width: number, height: number): void {
    this.backdrop.layout(width, height);

    const titleSize = Phaser.Math.Clamp(width * 0.084, 30, 76);
    this.eyebrow.setPosition(width / 2, height * 0.1);
    this.title.setFontSize(Math.round(titleSize)).setPosition(width / 2, height * 0.175);
    this.accentLine
      .setFontSize(Math.round(titleSize * 0.6))
      .setPosition(width / 2, height * 0.175 + titleSize * 0.82);
    this.tagline.setPosition(width / 2, height * 0.34);

    const best = this.progress.bests[this.progress.vehicle];
    this.bestText
      .setText(best > 0 ? t('menu.best', { meters: best }) : t('menu.noRuns'))
      .setPosition(width / 2, height * 0.4);
    const bw = Math.max(170, this.bestText.width + 54);
    this.bestPanel.clear();
    this.bestPanel.fillStyle(COLORS.panel, 0.6);
    this.bestPanel.fillRoundedRect(width / 2 - bw / 2, height * 0.4 - 20, bw, 40, 20);
    this.bestPanel.lineStyle(1.4, 0xffd35c, 0.35);
    this.bestPanel.strokeRoundedRect(width / 2 - bw / 2, height * 0.4 - 20, bw, 40, 20);

    this.coinText
      .setText(t('menu.coins', { coins: this.progress.totalCoins }))
      .setPosition(width / 2 + 12, height * 0.445);
    this.coinIcon.setPosition(width / 2 + 12 - this.coinText.width / 2 - 14, height * 0.445);

    const stage = stageById(this.progress.stage);
    this.stageLine
      .setText(t('menu.stageLine', { number: stage.number, name: t(STAGE_NAME_KEYS[stage.id]) }))
      .setPosition(width / 2, height * 0.462);

    const spec = vehicleSpec(this.progress);
    this.heroSpec = spec;
    const tex = VEHICLE_TEX[spec.id];
    this.car.setTexture(tex.key);

    this.play.setPosition(width / 2, height * 0.515);
    this.stages.setPosition(width / 2, height * 0.595);
    this.garage.setPosition(width / 2, height * 0.67);
    this.muteButton.setPosition(width - 40, 38);
    this.langSwitch.container.setPosition(58, 38);

    const groundY = height * 0.93;
    const crest = (x: number): number => {
      const dx = (x - width / 2) / Math.max(width, 1);
      return groundY - 26 * Math.exp(-(dx * dx) / 0.045) + Math.sin(dx * 9) * 5;
    };

    const g = this.ground;
    g.clear();
    g.fillStyle(0x0c1e24, 1);
    g.beginPath();
    g.moveTo(0, crest(0));
    for (let x = 0; x <= width; x += 18) g.lineTo(x, crest(x));
    g.lineTo(width, height);
    g.lineTo(0, height);
    g.closePath();
    g.fillPath();

    g.lineStyle(7, 0x275b45, 1);
    g.beginPath();
    g.moveTo(0, crest(0));
    for (let x = 0; x <= width; x += 18) g.lineTo(x, crest(x));
    g.strokePath();

    g.lineStyle(2.5, 0x6ee7a4, 0.85);
    g.beginPath();
    g.moveTo(0, crest(0) - 3);
    for (let x = 0; x <= width; x += 18) g.lineTo(x, crest(x) - 3);
    g.strokePath();

    const groundOffset = (spec.wheelDrop + spec.wheelRadius) * HERO_SCALE;
    this.heroBase = { x: width / 2, y: crest(width / 2) - groundOffset };
    this.renderHero(0);

    this.controls.setPosition(width / 2, height - 26).setVisible(width >= 700);
  }

  private renderHero(bob: number): void {
    const spec = this.heroSpec;
    const scale = HERO_SCALE;
    const { x, y } = this.heroBase;
    const cy = y + bob;
    const tex = VEHICLE_TEX[spec.id];
    const wheelSize = spec.wheelRadius * 2 * scale;

    this.car.setDisplaySize(tex.w * scale, tex.h * scale).setPosition(x, cy + tex.offsetY * scale);
    this.head
      .setDisplaySize(HEAD_TEX_SIZE * scale, HEAD_TEX_SIZE * scale)
      .setPosition(x + spec.headX * scale, cy + spec.headY * scale);
    this.wheels[0]
      .setDisplaySize(wheelSize, wheelSize)
      .setPosition(x - spec.axleX * scale, cy + spec.wheelDrop * scale)
      .setRotation(this.heroSpin);
    this.wheels[1]
      .setDisplaySize(wheelSize, wheelSize)
      .setPosition(x + spec.axleX * scale, cy + spec.wheelDrop * scale)
      .setRotation(this.heroSpin);
  }

  private startGame(): void {
    if (this.starting) return;
    this.starting = true;
    audio.unlock();
    this.scene.start('Game');
  }

  private openStages(): void {
    if (this.starting) return;
    this.starting = true;
    audio.unlock();
    this.scene.start('StageSelect');
  }

  private openGarage(): void {
    if (this.starting) return;
    this.starting = true;
    audio.unlock();
    this.scene.start('Garage');
  }

  update(time: number, delta: number): void {
    this.scroll += delta * 0.035;
    this.backdrop.update(this.scroll, delta, 0.7);

    this.heroSpin += delta * 0.0016;
    const bob = Math.sin(time * 0.0018) * 4;
    this.renderHero(bob);
  }
}
