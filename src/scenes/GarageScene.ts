import Phaser from 'phaser';
import { Backdrop } from '../Backdrop';
import { audio } from '../audio';
import {
  onLanguageChange,
  t,
  STAGE_NAME_KEYS,
  VEHICLE_DESC_KEYS,
  VEHICLE_NAME_KEYS,
  WORLD_NAME_KEYS,
} from '../i18n';
import {
  MAX_UPGRADE_LEVEL,
  UPGRADE_KINDS,
  VEHICLE_IDS,
  VEHICLES,
  clampLevel,
  vehicleSpec,
  type UpgradeKind,
  type VehicleId,
  type VehicleRatings,
} from '../vehicles';
import {
  currentLevel,
  purchaseUpgrade,
  selectVehicle,
  upgradeCost,
  upgradeEffect,
  type ProgressData,
} from '../progression';
import { loadProgress, saveProgress } from '../save';
import { stageById } from '../stages';
import { WORLDS } from '../worlds';
import { TEX, VEHICLE_TEX } from '../textures';
import { VehiclePreview, previewExtent } from '../preview';
import {
  COLORS,
  addText,
  drawPanel,
  drawSoundIcon,
  makeButton,
  makeIconButton,
  makeLanguageSwitch,
} from '../ui';

const UPGRADE_NAMES: Record<UpgradeKind, 'garage.engine' | 'garage.wheels' | 'garage.suspension'> = {
  engine: 'garage.engine',
  wheels: 'garage.wheels',
  suspension: 'garage.suspension',
};

const KIND_KEYS = {
  wheel: 'garage.kind.wheel',
  walker: 'garage.kind.walker',
  gallop: 'garage.kind.gallop',
  hover: 'garage.kind.hover',
  thrust: 'garage.kind.thrust',
} as const;

const STAT_KEYS: (keyof VehicleRatings)[] = ['power', 'grip', 'air'];
const STAT_LABELS = {
  power: 'garage.power',
  grip: 'garage.grip',
  air: 'garage.air',
} as const;

export class GarageScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private root: Phaser.GameObjects.Container | null = null;
  private progress!: ProgressData;
  private unsubLanguage: (() => void) | null = null;
  private previews: VehiclePreview[] = [];
  private scroll = 0;
  private vehiclePage = -1;

  constructor() {
    super('Garage');
  }

  create(): void {
    this.progress = loadProgress();
    this.scroll = 0;
    this.vehiclePage = -1;
    this.backdrop = new Backdrop(this, 0);
    if (this.progress.mode === 'endless') {
      this.backdrop.applyStage(stageById(this.progress.stage).palette);
    } else {
      this.backdrop.applyWorld(WORLDS[currentLevel(this.progress).chapter]);
    }

    this.scale.on('resize', this.handleResize, this);
    this.unsubLanguage = onLanguageChange(() => this.time.delayedCall(0, () => this.rebuild()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());

    this.rebuild();
  }

  update(_time: number, delta: number): void {
    this.scroll += delta * 0.035;
    this.backdrop.update(this.scroll, delta, 0.7);
    for (const preview of this.previews) preview.spin(delta);
  }

  private handleResize(): void {
    this.backdrop.layout(this.scale.width, this.scale.height);
    this.rebuild();
  }

  private pageSize(width: number, contentW: number): number {
    return contentW >= 880 ? 6 : width < 560 ? 4 : 6;
  }

  private rebuild(): void {
    this.progress = loadProgress();
    this.root?.destroy(true);
    for (const preview of this.previews) preview.destroy();
    this.previews = [];

    const root = this.add.container(0, 0).setDepth(10);
    this.root = root;

    const w = this.scale.width;
    const h = this.scale.height;
    const contentW = Math.min(w - 28, 960);
    const left = (w - contentW) / 2;
    const cx = w / 2;
    const compact = h < 780;
    const stackedUpgrades = w < 760;
    const pageSize = this.pageSize(w, contentW);
    const pages = Math.max(1, Math.ceil(VEHICLE_IDS.length / pageSize));
    if (this.vehiclePage < 0) {
      this.vehiclePage = Math.floor(VEHICLE_IDS.indexOf(this.progress.vehicle as VehicleId) / pageSize);
    }
    if (this.vehiclePage >= pages) this.vehiclePage = pages - 1;
    if (this.vehiclePage < 0) this.vehiclePage = 0;

    // ---- Top bar -------------------------------------------------------
    const back = makeButton(this, `← ${t('garage.back')}`, () => this.scene.start('Menu'), {
      width: 96,
      height: 38,
      tone: 'ghost',
      fontSize: 13,
    });
    back.container.setPosition(left + 48, 36);
    root.add(back.container);

    const title = addText(this, cx, 36, t('garage.title'), compact ? 26 : 32, COLORS.ink).setOrigin(0.5);
    root.add(title);

    const mute = makeIconButton(
      this,
      38,
      (g) => drawSoundIcon(g, audio.muted),
      () => {
        audio.toggleMute();
        drawSoundIcon(mute.icon, audio.muted);
      },
    );
    mute.container.setPosition(w - 34, 36);
    root.add(mute.container);

    const langSwitch = makeLanguageSwitch(this);
    langSwitch.container.setPosition(w - 56, 78);
    root.add(langSwitch.container);

    // ---- Coin balance + journey entry ----------------------------------
    const coinPanelW = Math.min(contentW, w < 560 ? 154 : 248);
    const coinPanel = drawPanel(this, coinPanelW, 40, 0.7, 20);
    coinPanel.setPosition(cx, 80);
    root.add(coinPanel);

    const coinText = addText(
      this,
      cx + 12,
      80,
      t('garage.coins', { coins: this.progress.totalCoins }),
      18,
      COLORS.ink,
    ).setOrigin(0.5);
    const coinIcon = this.add.image(cx + 12 - coinText.width / 2 - 18, 80, TEX.coin).setDisplaySize(22, 22);
    root.add([coinText, coinIcon]);

    const stage = stageById(this.progress.stage);
    const level = currentLevel(this.progress);
    const journeyLabel =
      this.progress.mode === 'endless'
        ? `${t('garage.stageLabel')} ${stage.number} · ${t(STAGE_NAME_KEYS[stage.id])}`
        : `${t(WORLD_NAME_KEYS[level.chapter])} · L${level.number}`;
    const stageButton = makeButton(
      this,
      journeyLabel,
      () => this.scene.start('StageSelect', { from: 'Garage' }),
      { width: Math.min(280, contentW), height: 32, tone: 'ghost', fontSize: 12 },
    );
    stageButton.container.setPosition(cx, 120);
    root.add(stageButton.container);

    // ---- Upgrades ------------------------------------------------------
    const upgradesTop = 156;
    const upgradesLabel = addText(this, left, upgradesTop - 12, t('garage.upgrades'), 11, COLORS.accent);
    root.add(upgradesLabel);

    const upgradeGap = stackedUpgrades ? 6 : 10;
    const upgradeCardH = stackedUpgrades ? 54 : compact ? 74 : 82;
    const upgradeCardW = stackedUpgrades
      ? contentW
      : (contentW - upgradeGap * (UPGRADE_KINDS.length - 1)) / UPGRADE_KINDS.length;
    UPGRADE_KINDS.forEach((kind, index) => {
      const x = stackedUpgrades ? left : left + index * (upgradeCardW + upgradeGap);
      const y = stackedUpgrades ? upgradesTop + index * (upgradeCardH + upgradeGap) : upgradesTop;
      this.buildUpgradeCard(root, x, y, upgradeCardW, upgradeCardH, stackedUpgrades, kind);
    });
    const upgradesEnd = stackedUpgrades
      ? upgradesTop + UPGRADE_KINDS.length * (upgradeCardH + upgradeGap)
      : upgradesTop + upgradeCardH;

    // ---- Vehicles ------------------------------------------------------
    const vehiclesTop = upgradesEnd + 10;
    const vehiclesLabel = addText(this, left, vehiclesTop, t('garage.vehicles'), 11, COLORS.accent);
    root.add(vehiclesLabel);

    const pageText = addText(
      this,
      left + contentW,
      vehiclesTop,
      `${this.vehiclePage + 1}/${pages}`,
      10,
      COLORS.dim,
    ).setOrigin(1, 0.5);
    root.add(pageText);
    const prev = makeButton(this, '‹', () => this.flipPage(-1), {
      width: 32,
      height: 24,
      tone: 'ghost',
      fontSize: 16,
      disabled: this.vehiclePage === 0,
    });
    prev.container.setPosition(left + contentW - 88, vehiclesTop - 4);
    const next = makeButton(this, '›', () => this.flipPage(1), {
      width: 32,
      height: 24,
      tone: 'ghost',
      fontSize: 16,
      disabled: this.vehiclePage >= pages - 1,
    });
    next.container.setPosition(left + contentW - 50, vehiclesTop - 4);
    root.add([prev.container, next.container]);

    const columns = contentW >= 880 ? 3 : 2;
    const visible = VEHICLE_IDS.slice(this.vehiclePage * pageSize, (this.vehiclePage + 1) * pageSize);
    const vehicleGap = 10;
    const rows = Math.ceil(visible.length / columns);
    const gridTop = vehiclesTop + 18;
    const available = h - 44 - gridTop - 72;
    const cardH = Phaser.Math.Clamp((available - vehicleGap * (rows - 1)) / rows, 96, 170);
    const vehicleW = (contentW - vehicleGap * (columns - 1)) / columns;
    visible.forEach((id, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const itemsInRow = Math.min(columns, visible.length - row * columns);
      const rowWidth = itemsInRow * vehicleW + (itemsInRow - 1) * vehicleGap;
      const rowLeft = left + (contentW - rowWidth) / 2;
      this.buildVehicleCard(
        root,
        rowLeft + col * (vehicleW + vehicleGap),
        gridTop + row * (cardH + vehicleGap),
        vehicleW,
        cardH,
        id,
      );
    });

    // ---- Footer --------------------------------------------------------
    const start = makeButton(this, t('garage.start'), () => this.startRun(), {
      width: Math.min(340, contentW),
      height: 50,
      fontSize: 20,
    });
    start.container.setPosition(cx, h - 56);
    root.add(start.container);

    const hint = addText(this, cx, h - 22, t('garage.hint'), 10, COLORS.dim).setOrigin(0.5);
    root.add(hint);
  }

  private flipPage(direction: number): void {
    this.vehiclePage += direction;
    audio.play('click');
    this.time.delayedCall(0, () => this.rebuild());
  }

  private buildUpgradeCard(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    stacked: boolean,
    kind: UpgradeKind,
  ): void {
    const level = clampLevel(this.progress.upgrades[kind]);
    const cost = upgradeCost(kind, level);
    const effect = upgradeEffect(kind, level);
    const compact = stacked || height <= 74;

    const panel = drawPanel(this, width, height, 0.72, 14);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    const name = addText(this, x + 14, y + (stacked ? 14 : 16), t(UPGRADE_NAMES[kind]), 15, COLORS.ink);
    root.add(name);

    const desc = addText(
      this,
      x + 14,
      y + (stacked ? 34 : 40),
      this.describe(kind, effect),
      compact ? 10 : 11,
      COLORS.dim,
    );
    root.add(desc);

    const pipY = stacked ? y + 47 : y + height - 15;
    for (let i = 0; i < MAX_UPGRADE_LEVEL; i++) {
      const pip = this.add.graphics();
      pip.fillStyle(i < level ? COLORS.accentHex : 0x26394f, 1);
      pip.fillRoundedRect(x + 14 + i * 16, pipY - 2.5, 12, 5, 2.5);
      root.add(pip);
    }
    const levelText = addText(
      this,
      x + 14 + MAX_UPGRADE_LEVEL * 16 + 4,
      pipY,
      t('garage.level', { level, max: MAX_UPGRADE_LEVEL }),
      9,
      COLORS.dim,
    );
    root.add(levelText);

    const affordable = cost !== null && this.progress.totalCoins >= cost;
    const button = makeButton(
      this,
      cost === null ? t('garage.max') : t('garage.buy', { cost }),
      () => this.buy(kind),
      { width: 96, height: 34, fontSize: 12, disabled: !affordable },
    );
    button.container.setPosition(x + width - (stacked ? 56 : 58), y + height / 2);
    root.add(button.container);

    let statusText = '';
    let statusColor = COLORS.dim;
    if (cost === null) {
      statusText = t('garage.max');
      statusColor = COLORS.green;
    } else if (!affordable) {
      statusText = t('garage.need', { coins: cost - this.progress.totalCoins });
      statusColor = COLORS.red;
    }
    if (statusText && !stacked) {
      const status = addText(this, x + width - 12, y + height - 14, statusText, 9, statusColor).setOrigin(1, 0.5);
      root.add(status);
    }
  }

  private describe(kind: UpgradeKind, effect: { current: number; next: number }): string {
    if (kind === 'suspension') {
      return t('garage.suspDesc', {
        current: Math.round((effect.current - 1) * 100),
        next: Math.round((effect.next - 1) * 100),
      });
    }
    return t(kind === 'engine' ? 'garage.engineDesc' : 'garage.wheelsDesc', {
      current: effect.current.toFixed(2),
      next: effect.next.toFixed(2),
    });
  }

  private buildVehicleCard(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    id: VehicleId,
  ): void {
    const selected = this.progress.vehicle === id;
    const panel = drawPanel(this, width, height, selected ? 0.86 : 0.66, 14);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    if (selected) {
      const ring = this.add.graphics();
      ring.lineStyle(2, COLORS.accentHex, 0.9);
      ring.strokeRoundedRect(x, y, width, height, 14);
      root.add(ring);
    } else {
      const zone = this.add
        .zone(x, y, width, height)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.pick(id));
      root.add(zone);
    }

    const cx = x + width / 2;
    const spec = vehicleSpec({ ...this.progress, vehicle: id });
    const tex = VEHICLE_TEX[id];
    const extent = previewExtent(spec);
    const totalH = extent.top + extent.bottom;
    const previewBudget = Math.max(36, height * 0.4);
    const scale = Math.min((width - 24) / tex.w, previewBudget / totalH);

    const nameY = y + height * 0.34 + 16;
    const preview = new VehiclePreview(this, spec, scale)
      .setPosition(cx, y + 8 + extent.top * scale)
      .setDepth(12);
    this.previews.push(preview);
    const kindLabel = addText(this, x + 10, y + 10, t(KIND_KEYS[spec.kind]), 8, COLORS.accent);
    root.add(kindLabel);

    const name = addText(this, cx, nameY, t(VEHICLE_NAME_KEYS[id]), 14, COLORS.ink).setOrigin(0.5);
    root.add(name);

    const desc = addText(this, cx, nameY + 12, t(VEHICLE_DESC_KEYS[id]), 8, COLORS.dim).setOrigin(0.5);
    desc.setWordWrapWidth(width - 12, true);
    root.add(desc);

    this.buildStatBars(root, x + 10, nameY + 26, width - 20, VEHICLES[id].ratings);

    const best = this.progress.bests[id];
    const bestText = addText(
      this,
      cx,
      nameY + 38,
      best > 0 ? t('garage.best', { meters: best }) : t('garage.noBest'),
      8,
      COLORS.dim,
    ).setOrigin(0.5);
    root.add(bestText);

    const actionY = y + height - 15;
    if (selected) {
      const badgeW = width - 20;
      const badgeH = 24;
      const badge = this.add.graphics();
      badge.fillStyle(0x123b28, 1);
      badge.fillRoundedRect(cx - badgeW / 2, actionY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      badge.lineStyle(1.4, COLORS.greenHex, 0.75);
      badge.strokeRoundedRect(cx - badgeW / 2, actionY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      const badgeText = addText(this, cx, actionY, t('garage.selected'), 10, COLORS.green).setOrigin(0.5);
      root.add([badge, badgeText]);
    } else {
      const button = makeButton(this, t('garage.select'), () => this.pick(id), {
        width: width - 20,
        height: 24,
        tone: 'ghost',
        fontSize: 10,
      });
      button.container.setPosition(cx, actionY);
      root.add(button.container);
    }
  }

  private buildStatBars(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    ratings: VehicleRatings,
  ): void {
    const groupW = width / STAT_KEYS.length;
    STAT_KEYS.forEach((key, index) => {
      const gx = x + index * groupW;
      const label = addText(this, gx, y, t(STAT_LABELS[key]), 7, COLORS.dim);
      root.add(label);
      const start = gx + 21;
      const value = ratings[key];
      for (let i = 0; i < 5; i++) {
        const pip = this.add.graphics();
        pip.fillStyle(i < value ? COLORS.accentHex : 0x26394f, 1);
        pip.fillRoundedRect(start + i * 6, y - 2, 5, 4, 1.5);
        root.add(pip);
      }
    });
  }

  private buy(kind: UpgradeKind): void {
    const next = purchaseUpgrade(this.progress, kind);
    if (!next) return;
    this.progress = saveProgress(next);
    this.time.delayedCall(0, () => this.rebuild());
  }

  private pick(id: VehicleId): void {
    if (this.progress.vehicle === id) return;
    this.progress = saveProgress(selectVehicle(this.progress, id));
    this.time.delayedCall(0, () => this.rebuild());
  }

  private startRun(): void {
    audio.unlock();
    this.scene.start('Game');
  }

  private handleShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    this.unsubLanguage?.();
    this.unsubLanguage = null;
    this.root?.destroy(true);
    this.root = null;
    this.previews = [];
    this.backdrop.destroy();
  }
}

