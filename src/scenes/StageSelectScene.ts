import Phaser from 'phaser';
import { Backdrop } from '../Backdrop';
import { audio } from '../audio';
import { onLanguageChange, t, STAGE_DESC_KEYS, STAGE_NAME_KEYS } from '../i18n';
import {
  isStageUnlockedFor,
  selectStage,
  type ProgressData,
} from '../progression';
import { loadProgress, saveProgress } from '../save';
import {
  STAGES,
  STAGE_IDS,
  isStageUnlocked,
  stageById,
  stageUnlockTarget,
  type StageDef,
} from '../stages';
import {
  COLORS,
  addText,
  drawPanel,
  drawSoundIcon,
  makeButton,
  makeIconButton,
  makeLanguageSwitch,
} from '../ui';

export class StageSelectScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private root: Phaser.GameObjects.Container | null = null;
  private progress!: ProgressData;
  private unsubLanguage: (() => void) | null = null;
  private scroll = 0;
  private from: 'Menu' | 'Garage' = 'Menu';

  constructor() {
    super('StageSelect');
  }

  create(): void {
    const data = this.scene.settings.data as { from?: string } | undefined;
    this.from = data?.from === 'Garage' ? 'Garage' : 'Menu';
    this.progress = loadProgress();
    this.scroll = 0;
    this.backdrop = new Backdrop(this, 0);
    this.backdrop.applyStage(stageById(this.progress.stage).palette);

    this.scale.on('resize', this.handleResize, this);
    this.unsubLanguage = onLanguageChange(() => this.time.delayedCall(0, () => this.rebuild()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());

    this.input.keyboard?.on('keydown-ESC', this.goBack, this);
    this.input.keyboard?.on('keydown-B', this.goBack, this);

    this.rebuild();
  }

  update(_time: number, delta: number): void {
    this.scroll += delta * 0.035;
    this.backdrop.update(this.scroll, delta, 0.7);
  }

  private handleResize(): void {
    this.backdrop.layout(this.scale.width, this.scale.height);
    this.rebuild();
  }

  private rebuild(): void {
    this.progress = loadProgress();
    this.root?.destroy(true);

    const root = this.add.container(0, 0).setDepth(10);
    this.root = root;

    const w = this.scale.width;
    const h = this.scale.height;
    const contentW = Math.min(w - 24, 980);
    const left = (w - contentW) / 2;
    const cx = w / 2;

    // ---- Top bar -------------------------------------------------------
    const back = makeButton(this, `← ${t('stage.back')}`, () => this.goBack(), {
      width: 96,
      height: 38,
      tone: 'ghost',
      fontSize: 13,
    });
    back.container.setPosition(left + 48, 34);
    root.add(back.container);

    const title = addText(this, cx, 32, t('stage.title'), 28, COLORS.ink).setOrigin(0.5);
    const subtitle = addText(this, cx, 58, t('stage.subtitle'), 12, COLORS.dim).setOrigin(0.5);
    root.add([title, subtitle]);

    const mute = makeIconButton(
      this,
      38,
      (g) => drawSoundIcon(g, audio.muted),
      () => {
        audio.toggleMute();
        drawSoundIcon(mute.icon, audio.muted);
      },
    );
    mute.container.setPosition(w - 34, 34);
    root.add(mute.container);

    const langSwitch = makeLanguageSwitch(this);
    langSwitch.container.setPosition(w - 56, 76);
    root.add(langSwitch.container);

    // ---- Cards ---------------------------------------------------------
    const columns = contentW >= 900 ? 3 : contentW >= 620 ? 2 : 1;
    const gap = 10;
    const rows = Math.ceil(STAGE_IDS.length / columns);
    const gridTop = 116;
    const available = h - 44 - gridTop - 76;
    const cardH = Phaser.Math.Clamp((available - gap * (rows - 1)) / rows, 84, 176);
    const cardW = (contentW - gap * (columns - 1)) / columns;
    const gridHeight = rows * cardH + gap * (rows - 1);
    const gridY = gridTop + Math.max(0, (available - gridHeight) / 2);

    STAGE_IDS.forEach((id, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const itemsInRow = Math.min(columns, STAGE_IDS.length - row * columns);
      const rowWidth = itemsInRow * cardW + (itemsInRow - 1) * gap;
      const rowLeft = left + (contentW - rowWidth) / 2;
      this.buildStageCard(
        root,
        rowLeft + col * (cardW + gap),
        gridY + row * (cardH + gap),
        cardW,
        cardH,
        STAGES[id],
      );
    });

    // ---- Footer --------------------------------------------------------
    const selected = stageById(this.progress.stage);
    const start = makeButton(
      this,
      t('stage.start'),
      () => {
        audio.unlock();
        this.scene.start('Game');
      },
      { width: Math.min(340, contentW), height: 48, fontSize: 20 },
    );
    start.container.setPosition(cx, h - 52);
    root.add(start.container);

    const hint = addText(
      this,
      cx,
      h - 20,
      `${t('garage.stageLabel')} ${selected.number} · ${t(STAGE_NAME_KEYS[selected.id])}`,
      10,
      COLORS.dim,
    ).setOrigin(0.5);
    root.add(hint);
  }

  private buildStageCard(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    stage: StageDef,
  ): void {
    const unlocked = isStageUnlocked(this.progress.stageBests, stage.id);
    const selected = this.progress.stage === stage.id;
    const panel = drawPanel(this, width, height, selected ? 0.9 : unlocked ? 0.72 : 0.5, 14);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    if (selected) {
      const ring = this.add.graphics();
      ring.lineStyle(2, COLORS.accentHex, 0.95);
      ring.strokeRoundedRect(x, y, width, height, 14);
      root.add(ring);
    }

    const swatch = this.add.graphics();
    const swatchX = x + 14;
    const swatchW = width - 28;
    const swatchY = y + height - 42;
    swatch.fillStyle(stage.palette.deep, 1);
    swatch.fillRoundedRect(swatchX, swatchY, swatchW, 12, 4);
    swatch.fillStyle(stage.palette.soil, 1);
    swatch.fillRoundedRect(swatchX, swatchY + 4, swatchW, 8, 4);
    swatch.fillStyle(stage.palette.grass, 1);
    swatch.fillRect(swatchX + 2, swatchY + 3, swatchW - 4, 3);
    swatch.fillStyle(stage.palette.grassLight, 0.9);
    swatch.fillRect(swatchX + 2, swatchY + 2, swatchW - 4, 1.4);
    root.add(swatch);

    const number = this.add.graphics();
    number.fillStyle(unlocked ? COLORS.accentHex : 0x26394f, 1);
    number.fillCircle(x + 28, y + 24, 13);
    root.add(number);
    const numberText = addText(this, x + 28, y + 24, `${stage.number}`, 13, unlocked ? '#101522' : COLORS.dim).setOrigin(
      0.5,
    );
    root.add(numberText);

    const name = addText(this, x + 48, y + 20, t(STAGE_NAME_KEYS[stage.id]), 16, unlocked ? COLORS.ink : COLORS.dim);
    root.add(name);

    const desc = addText(this, x + 48, y + 40, t(STAGE_DESC_KEYS[stage.id]), 9, COLORS.dim);
    desc.setWordWrapWidth(width - 62, true);
    root.add(desc);

    const best = this.progress.stageBests[stage.id];
    const bestText = addText(
      this,
      x + 14,
      swatchY - 12,
      best > 0 ? t('stage.best', { meters: best }) : t('stage.noBest'),
      9,
      COLORS.dim,
    );
    root.add(bestText);

    const target = stageUnlockTarget(stage);
    let status: string;
    let color = COLORS.dim;
    if (!unlocked && target) {
      status = t('stage.unlockHint', {
        meters: target.meters,
        stage: t(STAGE_NAME_KEYS[target.previous.id]),
      });
      color = COLORS.red;
    } else if (selected) {
      status = t('stage.selected');
      color = COLORS.green;
    } else if (unlocked) {
      status = t('stage.select');
      color = COLORS.accent;
    } else {
      status = t('stage.first');
      color = COLORS.green;
    }
    const statusText = addText(this, x + 14, y + height - 16, status, 9, color);
    root.add(statusText);

    if (!unlocked) {
      const lock = addText(this, x + width - 14, y + height - 16, t('stage.locked'), 9, COLORS.red).setOrigin(1, 0.5);
      root.add(lock);
      return;
    }

    const zone = this.add
      .zone(x, y, width, height)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.choose(stage.id));
    root.add(zone);
  }

  private choose(id: StageDef['id']): void {
    if (!isStageUnlockedFor(this.progress, id)) return;
    if (this.progress.stage === id) {
      audio.play('click');
      return;
    }
    audio.play('click');
    this.progress = saveProgress(selectStage(this.progress, id));
    this.time.delayedCall(0, () => this.rebuild());
  }

  private goBack(): void {
    this.scene.start(this.from);
  }

  private handleShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    this.unsubLanguage?.();
    this.unsubLanguage = null;
    this.root?.destroy(true);
    this.root = null;
    this.input.keyboard?.off('keydown-ESC', this.goBack, this);
    this.input.keyboard?.off('keydown-B', this.goBack, this);
    this.backdrop.destroy();
  }
}
