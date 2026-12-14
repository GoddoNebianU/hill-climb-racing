/**
 * Campaign structure: six chapters of four levels each. Pure data and unlock
 * rules; the run scene consumes a LevelDef to shape terrain, enemies and goals.
 */

import {
  WORLD_IDS,
  WORLDS,
  isWorldId,
  worldById,
  type WorldDef,
  type WorldId,
} from './worlds';
import type { StageTerrain } from './stages';
import type { EnemyKind } from './enemies';

export type Medal = 0 | 1 | 2 | 3;
export const MEDAL_KEYS = ['none', 'bronze', 'silver', 'gold'] as const;

export interface MissionRecord {
  /** Best distance in metres. */
  best: number;
  /** Best medal earned (0 none, 3 gold). */
  medal: Medal;
  /** Fastest finish in seconds; 0 until the level is finished once. */
  seconds: number;
}

export type MissionState = Partial<Record<string, MissionRecord>>;

export interface LevelDef {
  id: string;
  chapter: WorldId;
  /** 1-based level number inside its chapter. */
  number: number;
  goalMeters: number;
  silverSeconds: number;
  goldSeconds: number;
  terrain: StageTerrain;
  seed: number;
  enemies: readonly EnemyKind[];
  enemySpacing: number;
  npcSpacing: number;
}

export interface ChapterDef {
  id: WorldId;
  number: number;
  world: WorldDef;
  levels: LevelDef[];
}

/** Goal metres for the four levels of each world. */
const GOALS: Record<WorldId, readonly [number, number, number, number]> = {
  earth: [250, 400, 550, 700],
  moon: [300, 460, 620, 780],
  mars: [320, 490, 660, 830],
  space: [360, 540, 720, 900],
  heaven: [400, 600, 800, 1000],
  hell: [460, 640, 820, 1100],
};

/** Level terrain nudges the world profile so the four runs do not repeat. */
function levelTerrain(world: WorldDef, index: number): StageTerrain {
  const base = world.terrain;
  const scale = 1 + index * 0.08;
  return {
    ...base,
    ampBase: base.ampBase + index * 4,
    ampMax: Math.round(base.ampMax * scale),
    slopeLimit: base.slopeLimit + index * 0.6,
    dropLimit: base.dropLimit + index * 3,
    crestSpacing: Math.max(base.crestSigma * 1.6, base.crestSpacing - index * 70),
    kickerSpacing: Math.max(base.runUp + base.lip + 420, base.kickerSpacing - index * 120),
    kickerHeight: base.kickerHeight + index * 6,
    rampLength: Math.max(2400, base.rampLength - index * 250),
    seedOffset: base.seedOffset + index * 211,
  };
}

function levelSeconds(goal: number): { silver: number; gold: number } {
  return {
    gold: Math.round(goal * 0.072 + 6),
    silver: Math.round(goal * 0.095 + 10),
  };
}

function buildChapters(): Record<WorldId, ChapterDef> {
  const chapters = {} as Record<WorldId, ChapterDef>;
  for (const id of WORLD_IDS) {
    const world = WORLDS[id];
    const goals = GOALS[id];
    const levels: LevelDef[] = goals.map((goal, index) => {
      const times = levelSeconds(goal);
      return {
        id: `${id}-${index + 1}`,
        chapter: id,
        number: index + 1,
        goalMeters: goal,
        silverSeconds: times.silver,
        goldSeconds: times.gold,
        terrain: levelTerrain(world, index),
        seed: world.terrain.seedOffset * 13 + index * 977 + 101,
        enemies: world.enemies,
        enemySpacing: Math.max(980, world.enemySpacing - index * 120),
        npcSpacing: Math.max(1700, world.npcSpacing - index * 140),
      };
    });
    chapters[id] = { id, number: world.number, world, levels };
  }
  return chapters;
}

export const CHAPTERS: Record<WorldId, ChapterDef> = buildChapters();
export const CHAPTER_IDS = WORLD_IDS;
export const LEVEL_IDS: readonly string[] = WORLD_IDS.flatMap((id) =>
  CHAPTERS[id].levels.map((level) => level.id),
);

export function isLevelId(value: unknown): value is string {
  return typeof value === 'string' && LEVEL_IDS.includes(value);
}

export function levelById(value: unknown): LevelDef {
  const id = isLevelId(value) ? value : 'earth-1';
  const chapter = worldById(id.split('-')[0]);
  return CHAPTERS[chapter.id].levels.find((level) => level.id === id) ?? CHAPTERS.earth.levels[0]!;
}

export function chapterById(value: unknown): ChapterDef {
  return CHAPTERS[isWorldId(value) ? value : 'earth'];
}

export function missionRecord(state: MissionState | undefined, levelId: string): MissionRecord {
  const record = state?.[levelId];
  return {
    best: Number.isFinite(record?.best) ? Math.max(0, Math.floor(record!.best)) : 0,
    medal: record && record.medal >= 0 && record.medal <= 3 ? record.medal : 0,
    seconds: Number.isFinite(record?.seconds) ? Math.max(0, record!.seconds) : 0,
  };
}

export function isLevelComplete(state: MissionState | undefined, levelId: string): boolean {
  return missionRecord(state, levelId).medal > 0;
}

function chapterFinished(state: MissionState | undefined, chapter: WorldId): boolean {
  const levels = CHAPTERS[chapter].levels;
  return levels.every((level) => isLevelComplete(state, level.id));
}

/**
 * Chapters unlock in order, except Heaven and Hell: both open once the Space
 * chapter is finished, so the player chooses ascension or descent.
 */
export function isChapterUnlocked(state: MissionState | undefined, value: unknown): boolean {
  const id = chapterById(value).id;
  if (id === 'earth') return true;
  if (id === 'heaven' || id === 'hell') return chapterFinished(state, 'space');
  const previous = CHAPTER_IDS[CHAPTER_IDS.indexOf(id) - 1];
  return previous ? chapterFinished(state, previous) : true;
}

/** World whose completion opens this chapter, for the locked hint. */
export function chapterRequirement(value: unknown): WorldId | null {
  const id = chapterById(value).id;
  if (id === 'earth') return null;
  if (id === 'heaven' || id === 'hell') return 'space';
  return CHAPTER_IDS[CHAPTER_IDS.indexOf(id) - 1] ?? null;
}

export function isLevelUnlocked(state: MissionState | undefined, value: unknown): boolean {
  const level = levelById(value);
  if (!isChapterUnlocked(state, level.chapter)) return false;
  if (level.number === 1) return true;
  const previous = CHAPTERS[level.chapter].levels[level.number - 2];
  return previous ? isLevelComplete(state, previous.id) : false;
}

/** First unfinished level that is unlocked, for the menu continue action. */
export function nextPlayableLevel(state: MissionState | undefined): LevelDef {
  for (const id of LEVEL_IDS) {
    if (!isLevelUnlocked(state, id)) continue;
    if (missionRecord(state, id).medal === 0) return levelById(id);
  }
  return levelById(LEVEL_IDS[LEVEL_IDS.length - 1]);
}

export function medalFor(level: LevelDef, seconds: number): Medal {
  if (!Number.isFinite(seconds) || seconds <= 0) return 1;
  if (seconds <= level.goldSeconds) return 3;
  if (seconds <= level.silverSeconds) return 2;
  return 1;
}

/**
 * Records a finished run. Best distance, fastest time and medal all only move
 * upward, so replaying a worse run never erases progress.
 */
export function recordMission(
  state: MissionState | undefined,
  levelId: string,
  meters: number,
  seconds: number,
): MissionState {
  const level = levelById(levelId);
  const next: MissionState = { ...(state ?? {}) };
  const current = missionRecord(state, level.id);
  const finished = meters >= level.goalMeters;
  const medal = (finished ? Math.max(current.medal, medalFor(level, seconds)) : current.medal) as Medal;
  const bestSeconds = current.seconds > 0 ? Math.min(current.seconds, seconds) : seconds;

  next[level.id] = {
    best: Math.max(current.best, Math.max(0, Math.floor(meters))),
    medal,
    seconds: finished ? (bestSeconds > 0 ? bestSeconds : seconds) : current.seconds,
  };
  return next;
}

export function chapterMedals(state: MissionState | undefined, chapter: WorldId): Medal[] {
  return CHAPTERS[chapter].levels.map((level) => missionRecord(state, level.id).medal);
}
