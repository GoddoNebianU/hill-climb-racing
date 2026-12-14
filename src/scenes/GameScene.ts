import Phaser from 'phaser';
import Matter from 'matter-js';
import gsap from 'gsap';
import { Backdrop } from '../Backdrop';
import { Terrain } from '../Terrain';
import { Vehicle, HEAD_RADIUS } from '../Vehicle';
import { TEX, COIN_TEX_SIZE, FUEL_TEX_W, FUEL_TEX_H } from '../textures';
import { audio } from '../audio';
import { onLanguageChange, t, STAGE_NAME_KEYS, type TranslationKey } from '../i18n';
import { loadProgress, saveProgress } from '../save';
import {
  bankRunCoins,
  createRunTally,
  setStageBest,
  setVehicleBest,
  tallyCoin,
  vehicleSpec,
  type ProgressData,
  type RunTally,
  type VehicleId,
} from '../progression';
import {
  STAGE_IDS,
  isStageUnlocked,
  stageById,
  type StageDef,
  type StageId,
} from '../stages';
import { computeViewport, screenLayerTransform } from '../viewport';
import { landingFeedback } from '../impact';
import {
  COLORS,
  addText,
  drawPanel,
  drawPauseIcon,
  drawSoundIcon,
  makeButton,
  makeIconButton,
  makeLanguageSwitch,
  type LanguageSwitch,
} from '../ui';

type RunState = 'run' | 'paused' | 'over';

interface CoinItem {
  x: number;
  y: number;
  baseY: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

interface FuelItem {
  x: number;
  y: number;
  baseY: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

interface Pedal {
  container: Phaser.GameObjects.Container;
  graphics: Phaser.GameObjects.Graphics;
  arrow: Phaser.GameObjects.Text;
  label: Phaser.GameObjects.Text;
  hitArea: Phaser.Geom.Circle;
  radius: number;
  active: boolean;
}

interface FuelBarRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_FUEL = 100;
const FUEL_CAN_VALUE = 30;
const PX_PER_METER = 30;
const KMH_PER_SPEED = (60 * 3.6) / PX_PER_METER;
const HUD_DEPTH = 100;

export class GameScene extends Phaser.Scene {
  private state: RunState = 'run';
  private terrain!: Terrain;
  private vehicle!: Vehicle;
  private terrainGfx!: Phaser.GameObjects.Graphics;
  private backdrop!: Backdrop;
  private stage!: StageDef;
  private stageBest = 0;
  private newStageId: StageId | null = null;
  private viewZoom = 1;

  private coins: CoinItem[] = [];
  private fuelCans: FuelItem[] = [];
  private coinSpawnX = 640;
  private fuelSpawnX = 1080;
  private points = 0;
  private fuel = MAX_FUEL;
  private bestDistance = 0;
  private progress!: ProgressData;
  private vehicleId: VehicleId = 'jeep';
  private runTally: RunTally = createRunTally();
  private maxDistance = 0;
  private startX = 0;

  private keyGas = false;
  private keyBrake = false;
  private gasPointerId: number | null = null;
  private brakePointerId: number | null = null;

  private grounded = false;
  private wasGrounded = false;
  private prevVy = 0;
  private wasAirborne = false;
  private airTime = 0;
  private airRotation = 0;
  private airFlipsAwarded = 0;
  private prevAngle = 0;
  private shakeCooldown = 0;
  private impactCooldown = 0;
  private scrapeCooldown = 0;

  private dustTimer = 0;
  private smokeTimer = 0;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private smoke!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkle!: Phaser.GameObjects.Particles.ParticleEmitter;

  private hud!: Phaser.GameObjects.Container;
  private leftPanel!: Phaser.GameObjects.Graphics;
  private stageText!: Phaser.GameObjects.Text;
  private distanceText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private speedText!: Phaser.GameObjects.Text;
  private fuelPanel!: Phaser.GameObjects.Graphics;
  private fuelGfx!: Phaser.GameObjects.Graphics;
  private fuelLabel!: Phaser.GameObjects.Text;
  private fuelBarRect: FuelBarRect = { x: 0, y: 0, w: 0, h: 0 };
  private coinPanel!: Phaser.GameObjects.Graphics;
  private coinIcon!: Phaser.GameObjects.Image;
  private coinText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private pauseButton!: Phaser.GameObjects.Container;
  private muteButton!: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;
  private gasPedal!: Pedal;
  private brakePedal!: Pedal;

  private overlayLayer: Phaser.GameObjects.Container | null = null;
  private overlayKind: 'pause' | 'over' | null = null;
  private overlayTween: gsap.core.Tween | null = null;
  private overTitleKey: TranslationKey = 'over.wrecked';
  private overCauseKey: TranslationKey = 'over.causeRoof';
  private overNewBest = false;
  private langSwitch!: LanguageSwitch;
  private unsubLanguage: (() => void) | null = null;
  private gsapTweens: gsap.core.Tween[] = [];

  constructor() {
    super('Game');
  }

  create(): void {
    this.state = 'run';
    this.coins = [];
    this.fuelCans = [];
    this.coinSpawnX = 640;
    this.fuelSpawnX = 1080;
    this.points = 0;
    this.fuel = MAX_FUEL;
    this.maxDistance = 0;
    this.progress = loadProgress();
    this.vehicleId = this.progress.vehicle;
    this.stage = stageById(this.progress.stage);
    this.runTally = createRunTally();
    this.bestDistance = this.progress.bests[this.vehicleId];
    this.stageBest = this.progress.stageBests[this.stage.id];
    this.newStageId = null;
    this.keyGas = false;
    this.keyBrake = false;
    this.gasPointerId = null;
    this.brakePointerId = null;
    this.grounded = false;
    this.wasGrounded = false;
    this.prevVy = 0;
    this.airTime = 0;
    this.airRotation = 0;
    this.airFlipsAwarded = 0;
    this.wasAirborne = false;
    this.shakeCooldown = 0;
    this.impactCooldown = 0;
    this.scrapeCooldown = 0;
    this.overlayLayer = null;
    this.overlayKind = null;
    this.overTitleKey = 'over.wrecked';
    this.overCauseKey = 'over.causeRoof';
    this.gsapTweens = [];

    this.backdrop = new Backdrop(this, 0);
    this.backdrop.applyStage(this.stage.palette);
    this.terrain = new Terrain(Math.random() * 1e9, this.stage);
    this.terrain.ensure(this, 3600);

    this.terrainGfx = this.add.graphics().setDepth(10);

    this.dust = this.add
      .particles(0, 0, TEX.particle, {
        lifespan: { min: 380, max: 820 },
        speed: { min: 25, max: 120 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 0.5, end: 0 },
        tint: [0xd8c2a2, 0xc0a985, 0xa8967b],
        gravityY: 150,
        emitting: false,
      })
      .setDepth(11);

    this.smoke = this.add
      .particles(0, 0, TEX.particle, {
        lifespan: { min: 420, max: 900 },
        speed: { min: 8, max: 42 },
        scale: { start: 0.34, end: 0 },
        alpha: { start: 0.3, end: 0 },
        tint: [0x7d8a9c, 0x9aa5b5, 0x65707f],
        gravityY: -35,
        emitting: false,
      })
      .setDepth(11);

    this.sparkle = this.add
      .particles(0, 0, TEX.particle, {
        lifespan: { min: 280, max: 620 },
        speed: { min: 50, max: 180 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.95, end: 0 },
        tint: [0xffd35c, 0xfff2b0, 0x9df2b0],
        gravityY: 90,
        emitting: false,
      })
      .setDepth(18);

    const spawnX = 300;
    const spec = vehicleSpec(this.progress);
    const staged = { ...spec, grip: spec.grip * this.stage.terrain.friction };
    const surfaceY = this.terrain.heightAt(spawnX);
    const spawnY = surfaceY - spec.wheelDrop - spec.wheelRadius - 10;
    this.vehicle = new Vehicle(this, spawnX, spawnY, staged);
    this.startX = spawnX;
    this.prevAngle = this.vehicle.angle;

    const cam = this.cameras.main;
    cam.setBackgroundColor('#0a1426');

    this.buildHud();
    this.layoutHud();
    this.applyViewport();
    const target = this.cameraTarget(0.36, 0.58);
    cam.scrollX = target.x;
    cam.scrollY = target.y;
    this.spawnAhead();

    this.scale.on('resize', this.handleResize, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.unsubLanguage = onLanguageChange(() => this.applyLanguage());

    this.input.keyboard?.addCapture([
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.A,
      Phaser.Input.Keyboard.KeyCodes.D,
      Phaser.Input.Keyboard.KeyCodes.P,
      Phaser.Input.Keyboard.KeyCodes.ESC,
      Phaser.Input.Keyboard.KeyCodes.M,
      Phaser.Input.Keyboard.KeyCodes.R,
    ]);

    const kb = this.input.keyboard;
    kb?.on('keydown-RIGHT', () => this.onGasKey(true));
    kb?.on('keyup-RIGHT', () => this.onGasKey(false));
    kb?.on('keydown-D', () => this.onGasKey(true));
    kb?.on('keyup-D', () => this.onGasKey(false));
    kb?.on('keydown-LEFT', () => this.onBrakeKey(true));
    kb?.on('keyup-LEFT', () => this.onBrakeKey(false));
    kb?.on('keydown-A', () => this.onBrakeKey(true));
    kb?.on('keyup-A', () => this.onBrakeKey(false));
    kb?.on('keydown-P', () => this.togglePause());
    kb?.on('keydown-ESC', () => this.togglePause());
    kb?.on('keydown-M', () => this.toggleMute());
    kb?.on('keydown-R', () => {
      if (this.state !== 'run') this.restartRun();
    });
    kb?.on('keydown-ENTER', () => {
      if (this.state === 'over') this.restartRun();
      else if (this.state === 'paused') this.resumeRun();
    });
    kb?.on('keydown-SPACE', () => {
      if (this.state === 'over') this.restartRun();
    });

    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.matter.world.on(
      'collisionstart',
      (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => this.onCollisionStart(event),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());

    audio.startEngine();
    this.updateHud();
  }

  /* ---------------------------------------------------------------- */
  /* View + input                                                      */
  /* ---------------------------------------------------------------- */

  private applyViewport(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const view = computeViewport(width, height);
    this.viewZoom = view.zoom;
    this.cameras.main.setZoom(view.zoom);

    const layer = screenLayerTransform(width, height, view.zoom);
    this.hud.setScale(layer.scale).setPosition(layer.x, layer.y);
    this.backdrop.setScreenScale(layer.scale, width, height);
    this.overlayLayer?.setScale(layer.scale).setPosition(layer.x, layer.y);
  }

  /** Scroll that puts the car at a fraction of the *visible* world rect. */
  private cameraTarget(fractionX: number, fractionY: number): { x: number; y: number } {
    const cam = this.cameras.main;
    const worldW = cam.width / cam.zoom;
    const worldH = cam.height / cam.zoom;
    return {
      x: this.vehicle.x - cam.width / 2 + (0.5 - fractionX) * worldW,
      y: this.vehicle.y - cam.height / 2 + (0.5 - fractionY) * worldH,
    };
  }

  private onGasKey(down: boolean): void {
    this.keyGas = down && this.state === 'run';
  }

  private onBrakeKey(down: boolean): void {
    this.keyBrake = down && this.state === 'run';
  }

  private isGas(): boolean {
    return this.state === 'run' && (this.keyGas || this.gasPointerId !== null);
  }

  private isBrake(): boolean {
    return this.state === 'run' && (this.keyBrake || this.brakePointerId !== null);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.gasPointerId) {
      this.gasPointerId = null;
      this.setPedalActive(this.gasPedal, false);
    }
    if (pointer.id === this.brakePointerId) {
      this.brakePointerId = null;
      this.setPedalActive(this.brakePedal, false);
    }
  }

  private clearInput(): void {
    this.keyGas = false;
    this.keyBrake = false;
    this.gasPointerId = null;
    this.brakePointerId = null;
    this.setPedalActive(this.gasPedal, false);
    this.setPedalActive(this.brakePedal, false);
  }

  /* ---------------------------------------------------------------- */
  /* HUD                                                               */
  /* ---------------------------------------------------------------- */

  private buildHud(): void {
    this.hud = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD_DEPTH);

    this.leftPanel = this.add.graphics();
    this.stageText = addText(this, 0, 0, '', 10, COLORS.accent);
    this.distanceText = addText(this, 0, 0, t('unit.meters', { meters: 0 }), 30, COLORS.ink);
    this.bestText = addText(this, 0, 0, t('hud.best', { meters: 0 }), 11, COLORS.dim);
    this.speedText = addText(this, 0, 0, t('hud.speed', { kmh: 0 }), 12, COLORS.dim);

    const distLabel = addText(this, 0, 0, t('hud.distance'), 9, COLORS.accent);
    distLabel.setName('distLabel');

    this.fuelPanel = this.add.graphics();
    this.fuelGfx = this.add.graphics();
    this.fuelLabel = addText(this, 0, 0, t('hud.fuel'), 11, COLORS.dim);

    this.coinPanel = this.add.graphics();
    this.coinIcon = this.add.image(0, 0, TEX.coin).setDisplaySize(26, 26);
    this.coinText = addText(this, 0, 0, '0', 22, COLORS.ink);
    this.scoreText = addText(this, 0, 0, t('hud.points', { points: 0 }), 12, COLORS.dim);

    const pause = makeIconButton(this, 44, drawPauseIcon, () => this.togglePause());
    this.pauseButton = pause.container;
    const mute = makeIconButton(
      this,
      44,
      (g) => drawSoundIcon(g, audio.muted),
      () => this.toggleMute(),
    );
    this.muteButton = mute.container;
    this.muteIcon = mute.icon;

    this.hintText = addText(this, 0, 0, t('hud.hint'), 12, COLORS.dim).setOrigin(0.5);

    this.langSwitch = makeLanguageSwitch(this);

    this.gasPedal = this.buildPedal('gas');
    this.brakePedal = this.buildPedal('brake');

    this.stageText.setText(t('hud.stage', { number: this.stage.number, name: t(STAGE_NAME_KEYS[this.stage.id]) }));

    this.hud.add([
      this.leftPanel,
      this.stageText,
      distLabel,
      this.distanceText,
      this.bestText,
      this.speedText,
      this.fuelPanel,
      this.fuelLabel,
      this.fuelGfx,
      this.coinPanel,
      this.coinIcon,
      this.coinText,
      this.scoreText,
      this.pauseButton,
      this.muteButton,
      this.langSwitch.container,
      this.hintText,
      this.gasPedal.container,
      this.brakePedal.container,
    ]);
  }

  private buildPedal(kind: 'gas' | 'brake'): Pedal {
    const graphics = this.add.graphics();
    const arrow = addText(this, 0, -9, kind === 'gas' ? '→' : '←', 30, COLORS.ink).setOrigin(0.5);
    const label = addText(this, 0, 20, kind === 'gas' ? t('hud.gas') : t('hud.brake'), 11, COLORS.dim).setOrigin(
      0.5,
    );
    const container = this.add
      .container(0, 0, [graphics, arrow, label])
      .setScrollFactor(0);
    container.setSize(104, 104);
    // Phaser adds the container's display origin before hit-testing, so the
    // circle is expressed in top-left coordinates (52,52) for a 104 px box.
    const hitArea = new Phaser.Geom.Circle(52, 52, 52);
    container.setInteractive(hitArea, Phaser.Geom.Circle.Contains);
    container.input!.cursor = 'pointer';

    const pedal: Pedal = { container, graphics, arrow, label, hitArea, radius: 52, active: false };
    this.renderPedal(pedal);

    container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.state !== 'run') return;
      if (kind === 'gas') this.gasPointerId = pointer.id;
      else this.brakePointerId = pointer.id;
      this.setPedalActive(pedal, true);
    });
    container.on('pointerover', () => {
      if (!this.state || this.state === 'run') container.setScale(1.03);
    });
    container.on('pointerout', () => container.setScale(1));

    return pedal;
  }

  private renderPedal(pedal: Pedal): void {
    const r = pedal.radius;
    const active = pedal.active;
    const g = pedal.graphics;
    g.clear();
    g.fillStyle(0x081422, 0.58);
    g.fillCircle(0, 0, r);
    g.fillStyle(active ? 0xffd35c : 0x152539, active ? 0.95 : 0.9);
    g.fillCircle(0, 0, r - 8);
    g.lineStyle(2.5, active ? 0xfff2b0 : 0xffffff, active ? 1 : 0.28);
    g.strokeCircle(0, 0, r);
    pedal.arrow.setColor(active ? '#101522' : '#f4f7ff');
    pedal.label.setColor(active ? '#453712' : '#9fb0c9');
  }

  private setPedalActive(pedal: Pedal, active: boolean): void {
    if (pedal.active === active) return;
    pedal.active = active;
    this.renderPedal(pedal);
  }

  private layoutHud(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const margin = 16;
    const narrow = w < 560;
    const panelW = narrow ? 192 : 232;
    const panelH = narrow ? 118 : 128;

    this.leftPanel.clear();
    this.leftPanel.fillStyle(COLORS.panel, 0.62);
    this.leftPanel.fillRoundedRect(margin, margin, panelW, panelH, 16);
    this.leftPanel.lineStyle(1.4, 0xffffff, 0.12);
    this.leftPanel.strokeRoundedRect(margin, margin, panelW, panelH, 16);

    this.stageText.setFontSize(narrow ? 9 : 10).setPosition(margin + 14, margin + 15);

    const distLabel = this.hud.getByName('distLabel') as Phaser.GameObjects.Text | null;
    distLabel?.setPosition(margin + 14, margin + 33);

    this.distanceText
      .setFontSize(narrow ? 25 : 30)
      .setPosition(margin + 14, margin + 58);
    this.bestText.setPosition(margin + 14, margin + 88);
    this.speedText.setPosition(margin + 14, margin + 106);

    const fuelY = margin + panelH + 8;
    this.fuelPanel.clear();
    this.fuelPanel.fillStyle(COLORS.panel, 0.62);
    this.fuelPanel.fillRoundedRect(margin, fuelY, panelW, 44, 14);
    this.fuelPanel.lineStyle(1.4, 0xffffff, 0.12);
    this.fuelPanel.strokeRoundedRect(margin, fuelY, panelW, 44, 14);

    this.fuelLabel.setPosition(margin + 14, fuelY + 22);
    this.fuelBarRect = { x: margin + 58, y: fuelY + 15, w: panelW - 72, h: 14 };

    this.pauseButton.setPosition(w - margin - 22, margin + 22);
    this.muteButton.setPosition(w - margin - 22 - 54, margin + 22);
    this.langSwitch.container.setPosition(w - margin - 42, margin + 66 + 72 + 16);

    const coinW = narrow ? 128 : 152;
    const coinX = w - margin - coinW;
    const coinY = margin + 66;
    this.coinPanel.clear();
    this.coinPanel.fillStyle(COLORS.panel, 0.62);
    this.coinPanel.fillRoundedRect(coinX, coinY, coinW, 72, 14);
    this.coinPanel.lineStyle(1.4, 0xffffff, 0.12);
    this.coinPanel.strokeRoundedRect(coinX, coinY, coinW, 72, 14);
    this.coinPanel.lineStyle(1, 0xffffff, 0.1);
    this.coinPanel.lineBetween(coinX + 14, coinY + 44, coinX + coinW - 14, coinY + 44);
    this.coinIcon.setPosition(coinX + 23, coinY + 22);
    this.coinText.setPosition(coinX + 42, coinY + 22);
    this.scoreText.setPosition(coinX + 16, coinY + 58);

    const radius = narrow ? 46 : 52;
    for (const pedal of [this.gasPedal, this.brakePedal]) {
      pedal.radius = radius;
      pedal.hitArea.x = radius;
      pedal.hitArea.y = radius;
      pedal.hitArea.radius = radius;
      pedal.container.setSize(radius * 2, radius * 2);
      this.renderPedal(pedal);
    }
    this.gasPedal.container.setPosition(w - margin - radius, h - margin - radius);
    this.brakePedal.container.setPosition(margin + radius, h - margin - radius);

    this.hintText
      .setPosition(w / 2, h - 16)
      .setVisible(w >= 720);
  }

  private updateHud(): void {
    this.distanceText.setText(t('unit.meters', { meters: Math.floor(this.maxDistance) }));
    this.bestText.setText(t('hud.best', { meters: this.stageBest }));
    const kmh = Math.round(this.vehicle.speed * KMH_PER_SPEED);
    this.speedText.setText(t('hud.speed', { kmh }));
    this.coinText.setText(String(this.runTally.coins));
    this.scoreText.setText(t('hud.points', { points: this.points }));

    const ratio = Phaser.Math.Clamp(this.fuel / MAX_FUEL, 0, 1);
    const color = ratio > 0.5 ? 0x5be08a : ratio > 0.25 ? 0xffd35c : 0xff5a5a;
    const g = this.fuelGfx;
    const rect = this.fuelBarRect;
    g.clear();
    g.fillStyle(0x0a1626, 0.9);
    g.fillRoundedRect(rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    if (ratio > 0.015) {
      g.fillStyle(color, 1);
      g.fillRoundedRect(rect.x + 2, rect.y + 2, (rect.w - 4) * ratio, rect.h - 4, (rect.h - 4) / 2);
    }
    g.lineStyle(1, 0xffffff, 0.18);
    g.strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, rect.h / 2);

    this.fuelLabel.setColor(ratio <= 0.25 ? COLORS.red : COLORS.dim);
  }

  private applyLanguage(): void {
    const distLabel = this.hud.getByName('distLabel') as Phaser.GameObjects.Text | null;
    distLabel?.setText(t('hud.distance'));
    this.stageText.setText(
      t('hud.stage', { number: this.stage.number, name: t(STAGE_NAME_KEYS[this.stage.id]) }),
    );
    this.fuelLabel.setText(t('hud.fuel'));
    this.hintText.setText(t('hud.hint'));
    this.gasPedal.label.setText(t('hud.gas'));
    this.brakePedal.label.setText(t('hud.brake'));
    this.langSwitch.refresh();
    this.updateHud();

    const kind = this.overlayKind;
    if (!kind) return;
    this.time.delayedCall(0, () => {
      if (this.overlayKind !== kind) return;
      const wasPaused = this.state === 'paused';
      const wasOver = this.state === 'over';
      this.destroyOverlay();
      if (kind === 'pause' && wasPaused) this.buildPauseOverlay();
      if (kind === 'over' && wasOver) this.buildGameOverOverlay();
    });
  }

  private toggleMute(): void {
    audio.toggleMute();
    drawSoundIcon(this.muteIcon, audio.muted);
  }

  /* ---------------------------------------------------------------- */
  /* Run flow                                                          */
  /* ---------------------------------------------------------------- */

  private togglePause(): void {
    if (this.state === 'run') this.pauseRun();
    else if (this.state === 'paused') this.resumeRun();
  }

  private pauseRun(): void {
    if (this.state !== 'run') return;
    this.state = 'paused';
    this.clearInput();
    this.matter.world.pause();
    audio.stopEngine();
    this.buildPauseOverlay();
  }

  private resumeRun(): void {
    if (this.state !== 'paused') return;
    this.destroyOverlay();
    this.matter.world.resume();
    this.state = 'run';
    audio.startEngine();
  }

  private handleWindowBlur = (): void => {
    if (this.state === 'run') this.pauseRun();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden && this.state === 'run') this.pauseRun();
  };

  private restartRun(): void {
    this.scene.restart();
  }

  private goToMenu(): void {
    audio.stopEngine();
    this.scene.start('Menu');
  }

  private goToGarage(): void {
    audio.stopEngine();
    this.scene.start('Garage');
  }

  private endRun(cause: TranslationKey, title: TranslationKey = 'over.wrecked', silent = false): void {
    if (this.state !== 'run' && this.state !== 'paused') return;
    if (this.state === 'paused') this.destroyOverlay();
    if (this.state === 'paused') this.matter.world.resume();
    this.state = 'over';
    this.clearInput();
    audio.stopEngine();

    if (!silent) {
      audio.play('crash');
      this.cameras.main.shake(320, 0.016);
      this.dust.emitParticleAt(this.vehicle.x, this.vehicle.y, 26);
    }

    const meters = Math.floor(this.maxDistance);
    const unlockedBefore = new Set(STAGE_IDS.filter((id) => isStageUnlocked(this.progress.stageBests, id)));
    const bank = bankRunCoins(this.progress, this.runTally);
    this.progress = bank.progress;
    this.runTally = bank.tally;
    const newBest = meters > this.stageBest;
    if (newBest) this.stageBest = meters;
    if (meters > this.bestDistance) {
      this.bestDistance = meters;
      this.progress = setVehicleBest(this.progress, this.vehicleId, meters);
    }
    this.progress = setStageBest(this.progress, this.stage.id, meters);
    this.newStageId =
      STAGE_IDS.find(
        (id) => isStageUnlocked(this.progress.stageBests, id) && !unlockedBefore.has(id),
      ) ?? null;
    saveProgress(this.progress);
    this.overTitleKey = title;
    this.overCauseKey = cause;
    this.overNewBest = newBest;

    this.time.delayedCall(700, () => {
      if (this.state === 'over') this.buildGameOverOverlay();
    });
  }

  private onCollisionStart(event: Phaser.Physics.Matter.Events.CollisionStartEvent): void {
    if (this.state !== 'run') return;
    const angle = Math.abs(Phaser.Math.Angle.Wrap(this.vehicle.angle));

    for (const pair of event.pairs) {
      const a = pair.bodyA.label;
      const b = pair.bodyB.label;
      const wheelTerrain = (a === 'wheel' && b === 'terrain') || (a === 'terrain' && b === 'wheel');
      if (wheelTerrain) {
        const wheelBody = a === 'wheel' ? pair.bodyA : pair.bodyB;
        if (!this.wasGrounded && this.airTime > 0.1 && wheelBody.velocity.y > 3.2) {
          this.landImpact(wheelBody.velocity.y);
        }
        continue;
      }

      const chassisTerrain = (a === 'chassis' && b === 'terrain') || (a === 'terrain' && b === 'chassis');
      if (!chassisTerrain) continue;

      if (angle > 2.2) {
        this.endRun('over.causeRoof');
        return;
      }

      const chassisBody = a === 'chassis' ? pair.bodyA : pair.bodyB;
      const vertical = Math.abs(chassisBody.velocity.y);
      if (vertical > 16) {
        this.endRun('over.causeCrash');
        return;
      }
      this.scrape(vertical);
    }
  }

  /** Belly scraping: sparks of dirt, a grind, and a small speed penalty. */
  private scrape(vertical: number): void {
    if (this.scrapeCooldown > 0) return;
    this.scrapeCooldown = 0.22;
    const chassis = this.vehicle.chassis;
    this.dust.emitParticleAt(chassis.position.x, chassis.position.y + 18, 5 + Math.min(6, Math.round(vertical)));
    audio.play('scrape');
    if (vertical > 4) {
      Matter.Body.setVelocity(chassis, {
        x: chassis.velocity.x * 0.985,
        y: chassis.velocity.y * 0.94,
      });
    }
  }

  private checkCrash(): void {
    const head = this.vehicle.headWorld();
    const ground = this.terrain.heightAt(head.x);
    if (head.y + HEAD_RADIUS * 0.72 >= ground) {
      this.endRun('over.causeHead');
      return;
    }
    if (this.grounded && Math.abs(Phaser.Math.Angle.Wrap(this.vehicle.angle)) > 2.35) {
      this.endRun('over.causeFlipped');
    }
  }

  private drainFuel(dt: number, gas: boolean, brake: boolean): void {
    if (this.fuel <= 0) return;
    const burn = 0.45 + (gas ? 2.4 : 0) + (brake ? 0.85 : 0);
    this.fuel = Math.max(0, this.fuel - burn * dt);
    if (this.fuel === 0) {
      this.endRun('over.causeFuel', 'over.outOfFuel', true);
    }
  }

  private trackAir(dt: number): void {
    const angle = this.vehicle.angle;
    if (!this.grounded) {
      this.airTime += dt;
      this.airRotation += Phaser.Math.Angle.Wrap(angle - this.prevAngle);

      const flips = Math.floor(Math.abs(this.airRotation) / (Math.PI * 2));
      while (this.airFlipsAwarded < flips) {
        this.airFlipsAwarded += 1;
        this.points += 150;
        this.popup(t('popup.flip'), COLORS.accent, this.vehicle.x, this.vehicle.y - 96, 26);
        audio.play('flip');
      }
    } else if (this.wasAirborne) {
      if (this.airTime > 0.7) {
        const bonus = Math.round(this.airTime * 24);
        this.points += bonus;
        this.popup(
          t('popup.air', { seconds: this.airTime.toFixed(1), bonus }),
          COLORS.green,
          this.vehicle.x,
          this.vehicle.y - 130,
          18,
        );
      }
      this.airTime = 0;
      this.airRotation = 0;
      this.airFlipsAwarded = 0;
    }
    this.prevAngle = angle;
    this.wasAirborne = !this.grounded;
  }

  /**
   * Landing feedback scales with the vertical speed captured just before the
   * wheels touched down: small drops rumble, big drops shake and score.
   */
  private landImpact(verticalSpeed: number): void {
    const feedback = landingFeedback(verticalSpeed);
    if (!feedback.shake || this.impactCooldown > 0) return;
    this.impactCooldown = 0.3;

    if (this.shakeCooldown <= 0) {
      this.shakeCooldown = 0.28;
      this.cameras.main.shake(feedback.shakeDuration, feedback.shakeMagnitude);
    }
    if (feedback.sound) audio.play('impact');
    for (const wheel of this.vehicle.wheels) {
      this.dust.emitParticleAt(
        wheel.position.x,
        wheel.position.y + this.vehicle.wheelRadius * 0.7,
        feedback.dust,
      );
    }
    if (feedback.points > 0) {
      this.points += feedback.points;
      this.popup(
        t('popup.landBonus', { bonus: feedback.points }),
        COLORS.green,
        this.vehicle.x,
        this.vehicle.y - 110,
        18,
      );
    }
  }

  /* ---------------------------------------------------------------- */
  /* Update loop                                                       */
  /* ---------------------------------------------------------------- */

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    const cam = this.cameras.main;
    this.shakeCooldown = Math.max(0, this.shakeCooldown - dt);
    this.impactCooldown = Math.max(0, this.impactCooldown - dt);
    this.scrapeCooldown = Math.max(0, this.scrapeCooldown - dt);

    this.terrain.ensure(this, cam.worldView.right + 1600);

    if (this.state === 'run') {
      const gas = this.isGas();
      const brake = this.isBrake();
      const wheels = this.wheelGround();
      const groundedNow = wheels[0] || wheels[1];
      this.grounded = groundedNow;

      const rear = this.vehicle.wheels[0];
      const front = this.vehicle.wheels[1];
      const groundAngle = Math.atan2(
        this.terrain.heightAt(front.position.x) - this.terrain.heightAt(rear.position.x),
        front.position.x - rear.position.x,
      );
      this.vehicle.drive(dt, gas, brake, wheels, this.fuel > 0, groundAngle);
      this.drainFuel(dt, gas, brake);

      if (this.state === 'run') {
        this.maxDistance = Math.max(
          this.maxDistance,
          Math.max(0, (this.vehicle.x - this.startX) / PX_PER_METER),
        );
        if (!this.wasGrounded && groundedNow && this.airTime > 0.1) {
          this.landImpact(Math.abs(this.prevVy));
        }
        this.checkCrash();
        if (this.state === 'run') this.trackAir(dt);
      }

      if (this.state === 'run') {
        this.spawnAhead();
        this.collectItems();
        this.emitDust(dt, gas, brake);
        this.updateCamera(dt);
        audio.updateEngine(gas ? 1 : 0, Math.min(1, this.vehicle.speed / 9), true);
      }

      this.wasGrounded = groundedNow;
      this.prevVy = this.vehicle.chassis.velocity.y;
    } else if (this.state === 'over') {
      this.updateCamera(dt * 0.6);
    }

    this.vehicle.sync(this.terrain.heightAt(this.vehicle.x));
    this.drawTerrain();
    this.animateItems(time, delta);
    this.pruneItems(cam.worldView.left - 600);
    this.updateHud();
    this.terrain.prune(this, cam.worldView.left - 2000);
  }

  private wheelGround(): [boolean, boolean] {
    const test = (wheel: Matter.Body): boolean => {
      const surface = this.terrain.heightAt(wheel.position.x);
      return wheel.position.y + this.vehicle.wheelRadius >= surface - 12;
    };
    return [test(this.vehicle.wheels[0]), test(this.vehicle.wheels[1])];
  }

  private updateCamera(dt: number): void {
    const cam = this.cameras.main;
    const target = this.cameraTarget(0.36, 0.58);
    const sx = 1 - Math.pow(0.0008, dt);
    const sy = 1 - Math.pow(0.002, dt);
    cam.scrollX += (target.x - cam.scrollX) * sx;
    cam.scrollY += (target.y - cam.scrollY) * sy;
    this.backdrop.update(cam.scrollX, dt * 1000, 1);
  }

  /* ---------------------------------------------------------------- */
  /* Terrain + scenery                                                 */
  /* ---------------------------------------------------------------- */

  private drawTerrain(): void {
    const cam = this.cameras.main;
    const view = cam.worldView;
    const g = this.terrainGfx;
    const p = this.stage.palette;
    g.clear();

    const left = view.left - 80;
    const right = view.right + 80;
    const points = this.terrain.points;
    if (points.length < 2) return;

    let start = 0;
    while (start < points.length - 2 && points[start + 1].x < left) start++;
    start = Math.max(0, start - 1);

    let end = start;
    while (end < points.length - 1 && points[end].x < right) end++;
    end = Math.min(points.length - 1, end + 1);
    if (end - start < 1) return;

    const first = points[start];
    const last = points[end];
    if (!first || !last) return;
    const bottom = view.bottom + 300;

    g.fillStyle(p.deep, 1);
    g.beginPath();
    g.moveTo(first.x, first.y);
    for (let i = start + 1; i <= end; i++) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y);
    }
    g.lineTo(last.x, bottom);
    g.lineTo(first.x, bottom);
    g.closePath();
    g.fillPath();

    // A lighter worked-soil layer directly under the crust.
    g.fillStyle(p.soil, 0.9);
    g.beginPath();
    g.moveTo(first.x, first.y + 24);
    for (let i = start + 1; i <= end; i++) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y + 24);
    }
    for (let i = end; i >= start; i--) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y + 210);
    }
    g.closePath();
    g.fillPath();

    // Thick strokes are offset down by half their width, so their top edge is
    // the physics surface and the tyres visually rest on the grass.
    g.lineStyle(40, p.soilEdge, 1);
    g.beginPath();
    g.moveTo(first.x, first.y + 20);
    for (let i = start + 1; i <= end; i++) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y + 20);
    }
    g.strokePath();

    g.lineStyle(14, p.grass, 1);
    g.beginPath();
    g.moveTo(first.x, first.y + 7);
    for (let i = start + 1; i <= end; i++) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y + 7);
    }
    g.strokePath();

    g.lineStyle(3, p.grassLight, 0.9);
    g.beginPath();
    g.moveTo(first.x, first.y + 1);
    for (let i = start + 1; i <= end; i++) {
      const point = points[i];
      if (point) g.lineTo(point.x, point.y + 1);
    }
    g.strokePath();

    for (let i = start; i <= end; i += 2) {
      const point = points[i];
      if (!point) continue;
      const h = this.terrain.hash(i);
      g.fillStyle(p.speck, 0.4 + h * 0.3);
      g.fillCircle(point.x + (h - 0.5) * 20, point.y + 22 + h * 88, 1.6 + h * 3.4);
      if (h > 0.72) {
        g.lineStyle(1.4, p.grassLight, 0.55);
        g.lineBetween(point.x + 2, point.y - 2, point.x + 5 + h * 3, point.y - 9 - h * 3);
      }
      if (h > 0.86) {
        // Boulders and shrubs poking out of the crust.
        g.fillStyle(p.soilEdge, 0.95);
        g.fillEllipse(point.x + 6, point.y - 4, 7 + h * 4, 4 + h * 2);
      }
      if (this.stage.id === 'volcano' && h > 0.6) {
        g.fillStyle(0xff8a3d, 0.35 + h * 0.3);
        g.fillCircle(point.x + (h - 0.5) * 14, point.y + 6 + h * 18, 1.4 + h);
      }
      if (this.stage.id === 'alpine' && h > 0.5) {
        g.fillStyle(0xffffff, 0.22 + h * 0.2);
        g.fillEllipse(point.x + 2, point.y - 1, 12 + h * 8, 3.5);
      }
    }
  }

  private addCoin(x: number, y: number): void {
    const glow = this.add
      .image(x, y, TEX.particle)
      .setDisplaySize(74, 74)
      .setTint(0xffd35c)
      .setAlpha(0.22)
      .setDepth(11);
    const sprite = this.add
      .image(x, y, TEX.coin)
      .setDisplaySize(COIN_TEX_SIZE, COIN_TEX_SIZE)
      .setDepth(12);
    this.coins.push({ x, y, baseY: y, phase: Math.random() * Math.PI * 2, sprite, glow });
  }

  private addFuelCan(x: number, y: number): void {
    const glow = this.add
      .image(x, y, TEX.particle)
      .setDisplaySize(104, 104)
      .setTint(0xff8a3d)
      .setAlpha(0.26)
      .setDepth(11)
      .setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.add
      .image(x, y, TEX.fuel)
      .setDisplaySize(FUEL_TEX_W, FUEL_TEX_H)
      .setDepth(12);
    this.fuelCans.push({ x, y, baseY: y, phase: Math.random() * Math.PI * 2, sprite, glow });
  }

  private spawnAhead(): void {
    const cam = this.cameras.main;
    const ahead = cam.worldView.right + 1600;
    this.terrain.ensure(this, ahead + 500);

    while (this.coinSpawnX < ahead) {
      const start = this.coinSpawnX;
      const count = 4 + Math.floor(Math.random() * 3);
      const spacing = 46;
      const arc = Math.random() < 0.55;
      for (let i = 0; i < count; i++) {
        const x = start + i * spacing;
        const lift = arc ? Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 26 : 0;
        this.addCoin(x, this.terrain.heightAt(x) - 66 - lift);
      }
      this.coinSpawnX = start + count * spacing + 330 + Math.random() * 340;
    }

    while (this.fuelSpawnX < ahead) {
      const x = this.fuelSpawnX;
      this.addFuelCan(x, this.terrain.heightAt(x) - 46);
      this.fuelSpawnX = x + 3000 + Math.random() * 1500;
    }
  }

  private pruneItems(cutoff: number): void {
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      if (coin && coin.x < cutoff) {
        coin.sprite.destroy();
        coin.glow.destroy();
        this.coins.splice(i, 1);
      }
    }
    for (let i = this.fuelCans.length - 1; i >= 0; i--) {
      const can = this.fuelCans[i];
      if (can && can.x < cutoff) {
        can.sprite.destroy();
        can.glow.destroy();
        this.fuelCans.splice(i, 1);
      }
    }
  }

  private animateItems(time: number, delta: number): void {
    for (const coin of this.coins) {
      coin.sprite.y = coin.baseY + Math.sin(time * 0.003 + coin.phase) * 4;
      coin.sprite.rotation += delta * 0.003;
      coin.glow.y = coin.sprite.y;
      coin.glow.setAlpha(0.16 + 0.08 * (0.5 + 0.5 * Math.sin(time * 0.004 + coin.phase)));
    }
    for (const can of this.fuelCans) {
      can.sprite.y = can.baseY + Math.sin(time * 0.0025 + can.phase) * 3;
      can.glow.y = can.sprite.y;
      can.glow.setScale(1 + 0.06 * Math.sin(time * 0.004 + can.phase));
    }
  }

  private collectItems(): void {
    const chassis = this.vehicle.chassis;
    const wheels = this.vehicle.wheels;

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      if (!coin) continue;
      const near =
        Math.hypot(coin.x - chassis.position.x, coin.y - chassis.position.y) < 76 ||
        wheels.some(
          (wheel) => Math.hypot(coin.x - wheel.position.x, coin.y - wheel.position.y) < 58,
        );
      if (!near) continue;

      tallyCoin(this.runTally);
      this.points += 10;
      audio.play('coin');
      this.sparkle.emitParticleAt(coin.x, coin.y, 8);
      coin.sprite.destroy();
      coin.glow.destroy();
      this.coins.splice(i, 1);
      const pulse = gsap.fromTo(
        this.coinText,
        { scale: 1.4 },
        {
          scale: 1,
          duration: 0.28,
          ease: 'back.out(2)',
          onComplete: () => {
            this.gsapTweens = this.gsapTweens.filter((tween) => tween !== pulse);
          },
        },
      );
      this.gsapTweens.push(pulse);
    }

    for (let i = this.fuelCans.length - 1; i >= 0; i--) {
      const can = this.fuelCans[i];
      if (!can) continue;
      const near =
        Math.hypot(can.x - chassis.position.x, can.y - chassis.position.y) < 92 ||
        wheels.some(
          (wheel) => Math.hypot(can.x - wheel.position.x, can.y - wheel.position.y) < 70,
        );
      if (!near) continue;

      this.fuel = Math.min(MAX_FUEL, this.fuel + FUEL_CAN_VALUE);
      audio.play('fuel');
      this.sparkle.emitParticleAt(can.x, can.y, 14);
      this.popup(t('popup.fuel'), COLORS.green, can.x, can.y - 40, 20);
      can.sprite.destroy();
      can.glow.destroy();
      this.fuelCans.splice(i, 1);
    }
  }

  private emitDust(dt: number, gas: boolean, brake: boolean): void {
    this.dustTimer += dt;
    if (this.grounded && (gas || brake) && this.vehicle.speed > 0.8 && this.dustTimer > 0.05) {
      this.dustTimer = 0;
      const wheel = this.vehicle.wheels[gas ? 0 : 1];
      this.dust.emitParticleAt(wheel.position.x, wheel.position.y + this.vehicle.wheelRadius * 0.7, gas ? 2 : 1);
    }

    this.smokeTimer += dt;
    if (gas && this.smokeTimer > 0.1) {
      this.smokeTimer = 0;
      const chassis = this.vehicle.chassis;
      const cos = Math.cos(chassis.angle);
      const sin = Math.sin(chassis.angle);
      const lx = -this.vehicle.bodyWidth / 2 + 8;
      const ly = 26;
      this.smoke.emitParticleAt(
        chassis.position.x + lx * cos - ly * sin,
        chassis.position.y + lx * sin + ly * cos,
        1,
      );
    }
  }

  private popup(text: string, color: string, x: number, y: number, size = 22): void {
    const cam = this.cameras.main;
    const view = cam.worldView;
    const visibleX = Phaser.Math.Clamp(x, view.left + 80, view.right - 80);
    const visibleY = Phaser.Math.Clamp(y, view.top + 60, view.bottom - 120);
    const label = addText(this, visibleX, visibleY, text, size, color).setOrigin(0.5).setDepth(40);
    label.setStroke('#071324', 5);
    const tween = gsap.to(label, {
      y: visibleY - 74,
      alpha: 0,
      duration: 1.1,
      ease: 'power2.out',
      onComplete: () => {
        label.destroy();
        this.gsapTweens = this.gsapTweens.filter((tweenItem) => tweenItem !== tween);
      },
    });
    this.gsapTweens.push(tween);
  }

  /* ---------------------------------------------------------------- */
  /* Overlays                                                          */
  /* ---------------------------------------------------------------- */

  private destroyOverlay(): void {
    this.overlayTween?.kill();
    this.overlayTween = null;
    this.overlayLayer?.destroy(true);
    this.overlayLayer = null;
    this.overlayKind = null;
    this.langSwitch.container.setVisible(true);
  }

  private overlayBase(width: number, height: number, panelW: number, panelH: number): {
    layer: Phaser.GameObjects.Container;
    panel: Phaser.GameObjects.Graphics;
    cx: number;
    cy: number;
  } {
    this.langSwitch.container.setVisible(false);
    const layer = this.add.container(0, 0).setScrollFactor(0).setDepth(300);
    const transform = screenLayerTransform(width, height, this.viewZoom);
    layer.setScale(transform.scale).setPosition(transform.x, transform.y);

    const dim = this.add
      .rectangle(0, 0, width, height, 0x020711, 0.68)
      .setOrigin(0)
      .setScrollFactor(0)
      .setInteractive();
    layer.add(dim);

    const panel = drawPanel(this, panelW, panelH, 0.95, 24);
    const cx = width / 2;
    const cy = height / 2;
    panel.setPosition(cx, cy);
    layer.add(panel);

    layer.setAlpha(0);
    this.overlayTween = gsap.to(layer, { alpha: 1, duration: 0.18, ease: 'power1.out' });
    this.overlayLayer = layer;
    return { layer, panel, cx, cy };
  }

  private addOverlayLanguageSwitch(
    layer: Phaser.GameObjects.Container,
    cx: number,
    cy: number,
    panelW: number,
    panelH: number,
  ): void {
    const switcher = makeLanguageSwitch(this);
    switcher.container.setPosition(cx + panelW / 2 - 52, cy - panelH / 2 + 26);
    layer.add(switcher.container);
  }

  private buildPauseOverlay(): void {
    this.destroyOverlay();
    this.overlayKind = 'pause';
    const w = this.scale.width;
    const h = this.scale.height;
    const panelW = Math.min(410, w - 40);
    const panelH = Math.min(348, h - 60);
    const { layer, cx, cy } = this.overlayBase(w, h, panelW, panelH);

    const title = addText(this, cx, cy - panelH * 0.33, t('pause.title'), 34, COLORS.ink).setOrigin(0.5);
    const sub = addText(this, cx, cy - panelH * 0.25, t('pause.subtitle'), 14, COLORS.dim).setOrigin(
      0.5,
    );
    layer.add([title, sub]);

    const buttonH = Math.min(54, panelH * 0.16);
    const resume = makeButton(this, t('pause.resume'), () => this.resumeRun(), {
      width: Math.min(250, panelW - 60),
      height: buttonH,
    });
    resume.container.setPosition(cx, cy - panelH * 0.05);
    const restart = makeButton(this, t('pause.restart'), () => this.restartRun(), {
      width: Math.min(250, panelW - 60),
      height: buttonH,
      tone: 'ghost',
      fontSize: 18,
    });
    restart.container.setPosition(cx, cy + panelH * 0.15);
    const menu = makeButton(this, t('pause.menu'), () => this.goToMenu(), {
      width: Math.min(250, panelW - 60),
      height: buttonH,
      tone: 'ghost',
      fontSize: 18,
    });
    menu.container.setPosition(cx, cy + panelH * 0.35);
    layer.add([resume.container, restart.container, menu.container]);

    const hint = addText(this, cx, cy + panelH * 0.45, t('pause.hint'), 12, COLORS.dim).setOrigin(
      0.5,
    );
    layer.add(hint);
    this.addOverlayLanguageSwitch(layer, cx, cy, panelW, panelH);
  }

  private buildGameOverOverlay(): void {
    this.destroyOverlay();
    this.overlayKind = 'over';
    const w = this.scale.width;
    const h = this.scale.height;
    const panelW = Math.min(440, w - 40);
    const panelH = Math.min(600, h - 40);
    const { layer, cx, cy } = this.overlayBase(w, h, panelW, panelH);

    const titleColor = this.overTitleKey === 'over.outOfFuel' ? COLORS.accent : COLORS.red;
    const title = addText(this, cx, cy - panelH * 0.43, t(this.overTitleKey), 34, titleColor).setOrigin(
      0.5,
    );
    const cause = addText(this, cx, cy - panelH * 0.37, t(this.overCauseKey), 13, COLORS.dim).setOrigin(
      0.5,
    );
    const stageName = t(STAGE_NAME_KEYS[this.stage.id]);
    const stageLine = addText(
      this,
      cx,
      cy - panelH * 0.32,
      t('menu.stageLine', { number: this.stage.number, name: stageName }),
      12,
      COLORS.accent,
    ).setOrigin(0.5);
    layer.add([title, cause, stageLine]);

    const meters = Math.floor(this.maxDistance);
    const rows: { label: string; value: string; accent?: boolean }[] = [
      { label: t('over.distance'), value: t('unit.meters', { meters }) },
      { label: t('over.stageBest'), value: t('unit.meters', { meters: this.stageBest }), accent: this.overNewBest },
      { label: t('over.coins'), value: `${this.runTally.coins}` },
      { label: t('over.totalCoins'), value: `${this.progress.totalCoins}`, accent: true },
      { label: t('over.points'), value: `${this.points}` },
      { label: t('over.best'), value: t('unit.meters', { meters: this.bestDistance }) },
    ];

    const rowStart = cy - panelH * 0.25;
    const rowStep = panelH * 0.052;
    rows.forEach((row, index) => {
      const y = rowStart + index * rowStep;
      const label = addText(this, cx - panelW * 0.34, y, row.label, 12, COLORS.dim);
      const value = addText(
        this,
        cx + panelW * 0.34,
        y,
        row.value,
        16,
        row.accent ? COLORS.accent : COLORS.ink,
      ).setOrigin(1, 0.5);
      layer.add([label, value]);
    });

    let buttonShift = 0;
    if (this.newStageId) {
      const unlocked = addText(
        this,
        cx,
        cy + panelH * 0.075,
        `${t('over.newStage')} · ${t(STAGE_NAME_KEYS[this.newStageId])}`,
        14,
        COLORS.green,
      ).setOrigin(0.5);
      layer.add(unlocked);
      const glow = gsap.to(unlocked, {
        alpha: 0.35,
        duration: 0.7,
        yoyo: true,
        repeat: 3,
        ease: 'sine.inOut',
        onComplete: () => {
          this.gsapTweens = this.gsapTweens.filter((tweenItem) => tweenItem !== glow);
        },
      });
      this.gsapTweens.push(glow);
      buttonShift = panelH * 0.02;
    }

    const buttonH = Math.min(48, panelH * 0.09);
    const buttonW = Math.min(260, panelW - 60);
    const restart = makeButton(this, t('over.restart'), () => this.restartRun(), {
      width: buttonW,
      height: buttonH,
    });
    restart.container.setPosition(cx, cy + panelH * 0.19 + buttonShift);
    const garage = makeButton(this, t('over.garage'), () => this.goToGarage(), {
      width: buttonW,
      height: buttonH,
      tone: 'ghost',
      fontSize: 18,
    });
    garage.container.setPosition(cx, cy + panelH * 0.3 + buttonShift);
    const menu = makeButton(this, t('over.menu'), () => this.goToMenu(), {
      width: buttonW,
      height: buttonH,
      tone: 'ghost',
      fontSize: 18,
    });
    menu.container.setPosition(cx, cy + panelH * 0.41 + buttonShift);
    layer.add([restart.container, garage.container, menu.container]);

    const hint = addText(this, cx, cy + panelH * 0.475, t('over.hint'), 12, COLORS.dim).setOrigin(
      0.5,
    );
    layer.add(hint);
    this.addOverlayLanguageSwitch(layer, cx, cy, panelW, panelH);
  }

  /* ---------------------------------------------------------------- */
  /* Lifecycle                                                         */
  /* ---------------------------------------------------------------- */

  private handleResize(): void {
    this.backdrop.layout(this.scale.width, this.scale.height);
    this.applyViewport();
    this.layoutHud();
    const kind = this.overlayKind;
    if (kind) {
      const wasPaused = this.state === 'paused';
      const wasOver = this.state === 'over';
      this.destroyOverlay();
      if (kind === 'pause' && wasPaused) this.buildPauseOverlay();
      if (kind === 'over' && wasOver) this.buildGameOverOverlay();
    }
  }

  private handleShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.unsubLanguage?.();
    this.unsubLanguage = null;
    this.destroyOverlay();
    for (const tween of this.gsapTweens) tween.kill();
    this.gsapTweens = [];
    audio.stopEngine();
  }
}
