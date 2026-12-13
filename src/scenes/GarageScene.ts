import Phaser from 'phaser';
import { Backdrop } from '../Backdrop';
import { audio } from '../audio';
import { onLanguageChange, t } from '../i18n';
import {
  MAX_UPGRADE_LEVEL,
  UPGRADE_KINDS,
  VEHICLES,
  clampLevel,
  purchaseUpgrade,
  selectVehicle,
  upgradeCost,
  upgradeEffect,
  type ProgressData,
  type UpgradeKind,
  type VehicleId,
} from '../progression';
import { loadProgress, saveProgress } from '../save';
import { CAR_TEX_H, CAR_TEX_W, HEAD_TEX_SIZE, TEX } from '../textures';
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

const VEHICLE_NAMES: Record<VehicleId, 'garage.jeep' | 'garage.truck'> = {
  jeep: 'garage.jeep',
  truck: 'garage.truck',
};

const VEHICLE_DESCS: Record<VehicleId, 'garage.jeepDesc' | 'garage.truckDesc'> = {
  jeep: 'garage.jeepDesc',
  truck: 'garage.truckDesc',
};

export class GarageScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private root: Phaser.GameObjects.Container | null = null;
  private progress!: ProgressData;
  private unsubLanguage: (() => void) | null = null;
  private previewWheels: Phaser.GameObjects.Image[] = [];
  private scroll = 0;

  constructor() {
    super('Garage');
  }

  create(): void {
    this.progress = loadProgress();
    this.scroll = 0;
    this.backdrop = new Backdrop(this, 0);

    this.scale.on('resize', this.handleResize, this);
    // Rebuilding inside the switch's pointer handler would destroy the
    // container mid-event; defer one tick so the click finishes first.
    this.unsubLanguage = onLanguageChange(() => this.time.delayedCall(0, () => this.rebuild()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());

    this.rebuild();
  }

  update(_time: number, delta: number): void {
    this.scroll += delta * 0.035;
    this.backdrop.update(this.scroll, delta, 0.7);
    for (const wheel of this.previewWheels) wheel.rotation += delta * 0.0016;
  }

  private handleResize(): void {
    this.backdrop.layout(this.scale.width, this.scale.height);
    this.rebuild();
  }

  private rebuild(): void {
    this.progress = loadProgress();
    this.root?.destroy(true);
    this.previewWheels = [];

    const root = this.add.container(0, 0).setDepth(10);
    this.root = root;

    const w = this.scale.width;
    const h = this.scale.height;
    const contentW = Math.min(w - 28, 640);
    const left = (w - contentW) / 2;
    const cx = w / 2;
    const compact = h < 760;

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

    // ---- Coin balance --------------------------------------------------
    const coinPanelW = Math.min(contentW, 248);
    const coinPanel = drawPanel(this, coinPanelW, 44, 0.7, 22);
    coinPanel.setPosition(cx, compact ? 96 : 108);
    root.add(coinPanel);

    const coinText = addText(
      this,
      cx + 12,
      compact ? 96 : 108,
      t('garage.coins', { coins: this.progress.totalCoins }),
      19,
      COLORS.ink,
    ).setOrigin(0.5);
    const coinIcon = this.add
      .image(cx + 12 - coinText.width / 2 - 18, compact ? 96 : 108, TEX.coin)
      .setDisplaySize(24, 24);
    root.add([coinText, coinIcon]);

    // ---- Upgrades ------------------------------------------------------
    const cardsTop = compact ? 140 : 148;
    const cardH = compact ? 78 : 92;
    const cardGap = compact ? 7 : 9;
    const upgradesLabel = addText(this, left, cardsTop - 12, t('garage.upgrades'), 11, COLORS.accent);
    root.add(upgradesLabel);

    UPGRADE_KINDS.forEach((kind, index) => {
      this.buildUpgradeCard(root, left, cardsTop + index * (cardH + cardGap), contentW, cardH, compact, kind);
    });

    // ---- Vehicles ------------------------------------------------------
    const vehiclesTop = cardsTop + UPGRADE_KINDS.length * (cardH + cardGap) + (compact ? 6 : 10);
    const vehiclesLabel = addText(this, left, vehiclesTop, t('garage.vehicles'), 11, COLORS.accent);
    root.add(vehiclesLabel);

    const vehicleCardTop = vehiclesTop + (compact ? 14 : 18);
    const vehicleCardH = compact ? 112 : 142;
    const vehicleGap = 10;
    const vehicleW = (contentW - vehicleGap) / 2;
    const vehicleIds: VehicleId[] = ['jeep', 'truck'];
    vehicleIds.forEach((id, index) => {
      this.buildVehicleCard(
        root,
        left + index * (vehicleW + vehicleGap),
        vehicleCardTop,
        vehicleW,
        vehicleCardH,
        compact,
        id,
      );
    });

    // ---- Footer --------------------------------------------------------
    const startY = Math.max(vehicleCardTop + vehicleCardH + (compact ? 16 : 26), h - 62);
    const start = makeButton(this, t('garage.start'), () => this.startRun(), {
      width: Math.min(320, contentW),
      height: 54,
      fontSize: 20,
    });
    start.container.setPosition(cx, startY);
    root.add(start.container);

    const hint = addText(this, cx, Math.min(h - 18, startY + 34), t('garage.hint'), 10, COLORS.dim).setOrigin(
      0.5,
    );
    root.add(hint);
  }

  private buildUpgradeCard(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    compact: boolean,
    kind: UpgradeKind,
  ): void {
    const level = clampLevel(this.progress.upgrades[kind]);
    const cost = upgradeCost(kind, level);
    const effect = upgradeEffect(kind, level);

    const panel = drawPanel(this, width, height, 0.72, 14);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    const name = addText(this, x + 16, y + (compact ? 16 : 20), t(UPGRADE_NAMES[kind]), compact ? 15 : 17, COLORS.ink);
    root.add(name);

    const desc = addText(this, x + 16, y + (compact ? 35 : 42), this.describe(kind, effect), compact ? 11 : 12, COLORS.dim);
    root.add(desc);

    const pipY = y + height - (compact ? 13 : 16);
    for (let i = 0; i < MAX_UPGRADE_LEVEL; i++) {
      const pip = this.add.graphics();
      pip.fillStyle(i < level ? COLORS.accentHex : 0x26394f, 1);
      pip.fillRoundedRect(x + 16 + i * 17, pipY - 3, 13, 6, 3);
      root.add(pip);
    }
    const levelText = addText(
      this,
      x + 16 + MAX_UPGRADE_LEVEL * 17 + 4,
      pipY,
      t('garage.level', { level, max: MAX_UPGRADE_LEVEL }),
      10,
      COLORS.dim,
    );
    root.add(levelText);

    const affordable = cost !== null && this.progress.totalCoins >= cost;
    const button = makeButton(
      this,
      cost === null ? t('garage.max') : t('garage.buy', { cost }),
      () => this.buy(kind),
      {
        width: 100,
        height: compact ? 32 : 36,
        fontSize: 13,
        disabled: !affordable,
      },
    );
    button.container.setPosition(x + width - 60, y + height / 2 - 4);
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
    if (statusText) {
      const status = addText(this, x + width - 14, y + height - (compact ? 13 : 16), statusText, 9, statusColor).setOrigin(
        1,
        0.5,
      );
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
    compact: boolean,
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
    }

    const cx = x + width / 2;
    const previewScale = compact ? 0.52 : 0.62;
    const previewY = y + (compact ? 27 : 32);
    const def = VEHICLES[id];

    const body = this.add
      .image(cx, previewY, id === 'truck' ? TEX.truck : TEX.car)
      .setDisplaySize(CAR_TEX_W * previewScale, CAR_TEX_H * previewScale);
    const rear = this.add
      .image(cx - def.axleX * previewScale, previewY + 16 * previewScale, TEX.wheel)
      .setDisplaySize(48 * previewScale, 48 * previewScale);
    const front = this.add
      .image(cx + def.axleX * previewScale, previewY + 16 * previewScale, TEX.wheel)
      .setDisplaySize(48 * previewScale, 48 * previewScale);
    const head = this.add
      .image(cx - 14 * previewScale, previewY - 27 * previewScale, TEX.head)
      .setDisplaySize(HEAD_TEX_SIZE * previewScale, HEAD_TEX_SIZE * previewScale);
    root.add([rear, front, body, head]);
    this.previewWheels.push(rear, front);

    const nameY = y + (compact ? 54 : 64);
    const name = addText(this, cx, nameY, t(VEHICLE_NAMES[id]), compact ? 14 : 16, COLORS.ink).setOrigin(0.5);
    root.add(name);

    const best = this.progress.bests[id];
    const bestText = addText(
      this,
      cx,
      y + (compact ? 69 : 82),
      best > 0 ? t('garage.best', { meters: best }) : t('garage.noBest'),
      compact ? 9 : 10,
      COLORS.dim,
    ).setOrigin(0.5);
    root.add(bestText);

    if (!compact) {
      const desc = addText(this, cx, y + 98, t(VEHICLE_DESCS[id]), 9, COLORS.dim).setOrigin(0.5);
      root.add(desc);
    }

    const actionY = y + height - (compact ? 15 : 20);
    if (selected) {
      const badgeW = width - 22;
      const badgeH = compact ? 26 : 32;
      const badge = this.add.graphics();
      badge.fillStyle(0x123b28, 1);
      badge.fillRoundedRect(cx - badgeW / 2, actionY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      badge.lineStyle(1.4, COLORS.greenHex, 0.75);
      badge.strokeRoundedRect(cx - badgeW / 2, actionY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      const badgeText = addText(this, cx, actionY, t('garage.selected'), 11, COLORS.green).setOrigin(0.5);
      root.add([badge, badgeText]);
    } else {
      const button = makeButton(this, t('garage.select'), () => this.pick(id), {
        width: width - 22,
        height: compact ? 26 : 32,
        tone: 'ghost',
        fontSize: 11,
      });
      button.container.setPosition(cx, actionY);
      root.add(button.container);
    }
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
    this.previewWheels = [];
    this.backdrop.destroy();
  }
}
