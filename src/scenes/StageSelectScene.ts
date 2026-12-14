import Phaser from 'phaser';
import { Backdrop } from '../Backdrop';
import { audio } from '../audio';
import {
  MEDAL_NAME_KEYS,
  onLanguageChange,
  t,
  STAGE_DESC_KEYS,
  STAGE_NAME_KEYS,
  WORLD_DESC_KEYS,
  WORLD_NAME_KEYS,
} from '../i18n';
import {
  isChapterUnlockedFor,
  isLevelUnlockedFor,
  missionSummary,
  selectChapter,
  selectLevel,
  selectMode,
  selectStage,
  type ProgressData,
} from '../progression';
import { loadProgress, saveProgress } from '../save';
import {
  CHAPTERS,
  chapterMedals,
  chapterRequirement,
  levelById,
  type LevelDef,
} from '../chapters';
import {
  STAGES,
  STAGE_IDS,
  isStageUnlocked,
  stageById,
  stageUnlockTarget,
  type StageDef,
} from '../stages';
import { WORLDS, WORLD_IDS, type WorldId } from '../worlds';
import {
  COLORS,
  addText,
  drawPanel,
  drawSoundIcon,
  makeButton,
  makeIconButton,
  makeLanguageSwitch,
} from '../ui';

const MEDAL_COLORS = [0x26394f, 0xc97f4a, 0xcfd8e3, 0xffd35c] as const;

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
    this.applyBackdrop();

    this.scale.on('resize', this.handleResize, this);
    this.unsubLanguage = onLanguageChange(() => this.time.delayedCall(0, () => this.rebuild()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());

    this.input.keyboard?.on('keydown-ESC', this.goBack, this);
    this.input.keyboard?.on('keydown-B', this.goBack, this);
    this.input.keyboard?.on('keydown-ENTER', this.startSelected, this);

    this.rebuild();
  }

  update(_time: number, delta: number): void {
    this.scroll += delta * 0.035;
    this.backdrop.update(this.scroll, delta, 0.7);
  }

  private applyBackdrop(): void {
    if (this.progress.mode === 'endless') {
      this.backdrop.applyStage(stageById(this.progress.stage).palette);
    } else {
      this.backdrop.applyWorld(WORLDS[this.progress.chapter]);
    }
  }

  private handleResize(): void {
    this.backdrop.layout(this.scale.width, this.scale.height);
    this.rebuild();
  }

  private rebuild(): void {
    this.progress = loadProgress();
    this.applyBackdrop();
    this.root?.destroy(true);

    const root = this.add.container(0, 0).setDepth(10);
    this.root = root;

    const w = this.scale.width;
    const h = this.scale.height;
    const contentW = Math.min(w - 24, 980);
    const left = (w - contentW) / 2;
    const cx = w / 2;

    // ---- Top bar -------------------------------------------------------
    const back = makeButton(this, `← ${t('journey.back')}`, () => this.goBack(), {
      width: 92,
      height: 36,
      tone: 'ghost',
      fontSize: 13,
    });
    back.container.setPosition(left + 46, 32);
    root.add(back.container);

    const title = addText(this, cx, 30, t('journey.title'), 28, COLORS.ink).setOrigin(0.5);
    const subtitle = addText(this, cx, 55, t('journey.subtitle'), w < 560 ? 10 : 12, COLORS.dim).setOrigin(0.5);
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
    langSwitch.container.setPosition(w - 58, 76);
    root.add(langSwitch.container);

    // ---- Mode tabs -----------------------------------------------------
    const tabY = 122;
    const campaign = makeButton(this, t('journey.campaign'), () => this.setMode('level'), {
      width: 132,
      height: 34,
      tone: this.progress.mode === 'level' ? 'primary' : 'ghost',
      fontSize: 12,
    });
    campaign.container.setPosition(cx - 70, tabY);
    const endless = makeButton(this, t('journey.endless'), () => this.setMode('endless'), {
      width: 132,
      height: 34,
      tone: this.progress.mode === 'endless' ? 'primary' : 'ghost',
      fontSize: 12,
    });
    endless.container.setPosition(cx + 70, tabY);
    root.add([campaign.container, endless.container]);

    if (this.progress.mode === 'endless') this.buildEndless(root, left, contentW, cx, h);
    else this.buildCampaign(root, left, contentW, cx, h, w);
  }

  private buildCampaign(
    root: Phaser.GameObjects.Container,
    left: number,
    contentW: number,
    cx: number,
    h: number,
    w: number,
  ): void {
    // ---- Chapter rail --------------------------------------------------
    const chipTop = 154;
    const columns = contentW < 620 ? 3 : 6;
    const gap = 6;
    const chipW = (contentW - gap * (columns - 1)) / columns;
    const chipH = 40;
    const rows = Math.ceil(WORLD_IDS.length / columns);
    WORLD_IDS.forEach((id, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = left + col * (chipW + gap);
      const y = chipTop + row * (chipH + gap);
      this.buildChapterChip(root, x, y, chipW, chipH, id);
    });
    const chipsEnd = chipTop + rows * (chipH + gap);

    const chapter = CHAPTERS[this.progress.chapter];
    const unlocked = isChapterUnlockedFor(this.progress, chapter.id);
    const cleared = chapterMedals(this.progress.missions, chapter.id).filter((medal) => medal > 0).length;

    const detailTop = chipsEnd + 8;
    const chapterName = addText(this, left, detailTop, t(WORLD_NAME_KEYS[chapter.id]), 20, COLORS.ink);
    const chapterDesc = addText(
      this,
      left,
      detailTop + 23,
      t(WORLD_DESC_KEYS[chapter.id]),
      w < 560 ? 9 : 11,
      COLORS.dim,
    );
    chapterDesc.setWordWrapWidth(contentW - 150, true);
    root.add([chapterName, chapterDesc]);

    const clearedText = addText(
      this,
      left + contentW,
      detailTop + 4,
      t('journey.cleared', { done: cleared, total: chapter.levels.length }),
      11,
      unlocked ? COLORS.accent : COLORS.red,
    ).setOrigin(1, 0.5);
    root.add(clearedText);

    if (!unlocked) {
      const requirement = chapterRequirement(chapter.id);
      const hint = addText(
        this,
        left + contentW,
        detailTop + 24,
        t('journey.chapterLocked', {
          chapter: requirement ? t(WORLD_NAME_KEYS[requirement]) : '',
        }),
        w < 560 ? 9 : 10,
        COLORS.red,
      ).setOrigin(1, 0.5);
      root.add(hint);
    }

    // ---- Level cards ---------------------------------------------------
    const levelsTop = detailTop + 48;
    const levelColumns = contentW >= 720 ? 4 : 2;
    const levelGap = 10;
    const levelRows = Math.ceil(chapter.levels.length / levelColumns);
    const available = h - 116 - levelsTop;
    const cardH = Phaser.Math.Clamp((available - levelGap * (levelRows - 1)) / levelRows, 118, 240);
    const cardW = (contentW - levelGap * (levelColumns - 1)) / levelColumns;
    chapter.levels.forEach((level, index) => {
      const col = index % levelColumns;
      const row = Math.floor(index / levelColumns);
      const itemsInRow = Math.min(levelColumns, chapter.levels.length - row * levelColumns);
      const rowWidth = itemsInRow * cardW + (itemsInRow - 1) * levelGap;
      const rowLeft = left + (contentW - rowWidth) / 2;
      this.buildLevelCard(
        root,
        rowLeft + col * (cardW + levelGap),
        levelsTop + row * (cardH + levelGap),
        cardW,
        cardH,
        level,
      );
    });

    // ---- Footer --------------------------------------------------------
    const selected = levelById(this.progress.level);
    const canStart =
      this.progress.mode === 'level' &&
      isLevelUnlockedFor(this.progress, selected.id) &&
      selected.chapter === this.progress.chapter;
    const start = makeButton(this, t('journey.startLevel'), () => this.startSelected(), {
      width: Math.min(340, contentW),
      height: 48,
      fontSize: 19,
      disabled: !canStart,
    });
    start.container.setPosition(cx, h - 52);
    root.add(start.container);

    const hint = addText(
      this,
      cx,
      h - 20,
      `${t(WORLD_NAME_KEYS[selected.chapter])} · ${t('journey.level', { number: selected.number })}`,
      10,
      COLORS.dim,
    ).setOrigin(0.5);
    root.add(hint);
  }

  private buildChapterChip(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    id: WorldId,
  ): void {
    const unlocked = isChapterUnlockedFor(this.progress, id);
    const selected = this.progress.chapter === id;
    const panel = drawPanel(this, width, height, selected ? 0.9 : unlocked ? 0.68 : 0.42, 12);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    if (selected) {
      const ring = this.add.graphics();
      ring.lineStyle(2, COLORS.accentHex, 0.9);
      ring.strokeRoundedRect(x, y, width, height, 12);
      root.add(ring);
    }

    const number = addText(this, x + 10, y + height / 2, `${WORLDS[id].number}`, 12, unlocked ? COLORS.accent : COLORS.dim);
    root.add(number);
    const name = addText(this, x + 24, y + height / 2, t(WORLD_NAME_KEYS[id]), width < 90 ? 8 : 10, unlocked ? COLORS.ink : COLORS.dim);
    root.add(name);

    if (unlocked) {
      const zone = this.add.zone(x, y, width, height).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.chooseChapter(id));
      root.add(zone);
    } else {
      const lock = addText(this, x + width - 8, y + height / 2, '🔒', 10, COLORS.dim).setOrigin(1, 0.5);
      root.add(lock);
    }
  }

  private buildLevelCard(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    level: LevelDef,
  ): void {
    const unlocked = isLevelUnlockedFor(this.progress, level.id);
    const selected = this.progress.mode === 'level' && this.progress.level === level.id;
    const record = missionSummary(this.progress, level.id);
    const panel = drawPanel(this, width, height, selected ? 0.88 : unlocked ? 0.68 : 0.42, 14);
    panel.setPosition(x + width / 2, y + height / 2);
    root.add(panel);

    if (selected) {
      const ring = this.add.graphics();
      ring.lineStyle(2, COLORS.accentHex, 0.95);
      ring.strokeRoundedRect(x, y, width, height, 14);
      root.add(ring);
    }

    const label = addText(this, x + 12, y + 18, t('journey.level', { number: level.number }), 13, unlocked ? COLORS.accent : COLORS.dim);
    root.add(label);

    for (let medalIndex = 1; medalIndex <= 3; medalIndex++) {
      const filled = record.medal >= medalIndex;
      const pip = this.add.graphics();
      pip.fillStyle(filled ? MEDAL_COLORS[medalIndex] : 0x26394f, filled ? 1 : 0.7);
      pip.fillCircle(x + width - 16 - (medalIndex - 1) * 14, y + 18, 4.6);
      if (filled) {
        pip.lineStyle(1, 0x101522, 0.4);
        pip.strokeCircle(x + width - 16 - (medalIndex - 1) * 14, y + 18, 4.6);
      }
      root.add(pip);
    }

    const goal = addText(this, x + 12, y + 40, t('journey.goal', { meters: level.goalMeters }), 12, unlocked ? COLORS.ink : COLORS.dim);
    root.add(goal);

    const times = addText(
      this,
      x + 12,
      y + 58,
      t('journey.medalTimes', { gold: level.goldSeconds, silver: level.silverSeconds }),
      8,
      COLORS.dim,
    );
    root.add(times);

    const best = addText(
      this,
      x + 12,
      y + 76,
      record.best > 0 ? t('journey.best', { meters: record.best }) : t('journey.noBest'),
      9,
      COLORS.dim,
    );
    root.add(best);

    let status: string;
    let color = COLORS.dim;
    if (!unlocked) {
      status = t('journey.levelLocked');
      color = COLORS.red;
    } else if (record.medal > 0) {
      status = t(MEDAL_NAME_KEYS[record.medal]);
      color = record.medal === 3 ? COLORS.accent : record.medal === 2 ? COLORS.ink : COLORS.green;
    } else {
      status = t('journey.choose');
      color = COLORS.green;
    }
    const statusText = addText(this, x + 12, y + height - 16, status, 9, color);
    root.add(statusText);

    if (!unlocked) {
      const lock = addText(this, x + width - 12, y + height - 16, '🔒', 10, COLORS.red).setOrigin(1, 0.5);
      root.add(lock);
      return;
    }

    const zone = this.add.zone(x, y, width, height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.chooseLevel(level.id));
    root.add(zone);
  }

  private buildEndless(
    root: Phaser.GameObjects.Container,
    left: number,
    contentW: number,
    cx: number,
    h: number,
  ): void {
    const columns = contentW >= 900 ? 3 : contentW >= 620 ? 2 : 1;
    const gap = 10;
    const rows = Math.ceil(STAGE_IDS.length / columns);
    const gridTop = 154;
    const available = h - 116 - gridTop;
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
      this.buildStageCard(root, rowLeft + col * (cardW + gap), gridY + row * (cardH + gap), cardW, cardH, STAGES[id]);
    });

    const start = makeButton(this, t('journey.startStage'), () => {
      audio.unlock();
      this.scene.start('Game');
    }, { width: Math.min(340, contentW), height: 48, fontSize: 19 });
    start.container.setPosition(cx, h - 52);
    root.add(start.container);

    const stage = stageById(this.progress.stage);
    const hint = addText(this, cx, h - 20, `${t('garage.stageLabel')} ${stage.number} · ${t(STAGE_NAME_KEYS[stage.id])}`, 10, COLORS.dim).setOrigin(0.5);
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
    const numberText = addText(this, x + 28, y + 24, `${stage.number}`, 13, unlocked ? '#101522' : COLORS.dim).setOrigin(0.5);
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

    const zone = this.add.zone(x, y, width, height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.chooseStage(stage.id));
    root.add(zone);
  }

  private setMode(mode: 'level' | 'endless'): void {
    if (this.progress.mode === mode) return;
    audio.play('click');
    this.progress = saveProgress(selectMode(this.progress, mode));
    this.time.delayedCall(0, () => this.rebuild());
  }

  private chooseChapter(id: WorldId): void {
    if (!isChapterUnlockedFor(this.progress, id)) return;
    audio.play('click');
    const first = CHAPTERS[id].levels[0]!;
    if (levelById(this.progress.level).chapter !== id) {
      this.progress = saveProgress(selectLevel(this.progress, first.id));
    } else {
      this.progress = saveProgress(selectChapter(this.progress, id));
    }
    this.time.delayedCall(0, () => this.rebuild());
  }

  private chooseLevel(id: string): void {
    if (!isLevelUnlockedFor(this.progress, id)) return;
    audio.play('click');
    this.progress = saveProgress(selectLevel(this.progress, id));
    this.time.delayedCall(0, () => this.rebuild());
  }

  private chooseStage(id: StageDef['id']): void {
    if (!isStageUnlocked(this.progress.stageBests, id)) return;
    audio.play('click');
    this.progress = saveProgress(selectStage(this.progress, id));
    this.time.delayedCall(0, () => this.rebuild());
  }

  private startSelected(): void {
    if (this.progress.mode === 'endless') {
      audio.unlock();
      this.scene.start('Game');
      return;
    }
    const level = levelById(this.progress.level);
    if (level.chapter !== this.progress.chapter || !isLevelUnlockedFor(this.progress, level.id)) return;
    audio.unlock();
    this.scene.start('Game');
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
    this.input.keyboard?.off('keydown-ENTER', this.startSelected, this);
    this.backdrop.destroy();
  }
}
