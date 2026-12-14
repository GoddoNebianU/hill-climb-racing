/**
 * Pure progression model: garage economy, campaign records, stage records and
 * run settlement. No DOM or Phaser imports, so the balance rules stay
 * unit-testable.
 */

import {
  CHAPTER_IDS,
  LEVEL_IDS,
  CHAPTERS,
  isChapterUnlocked,
  isLevelId,
  isLevelUnlocked,
  levelById,
  missionRecord,
  nextPlayableLevel,
  recordMission,
  type LevelDef,
  type MissionState,
} from './chapters';
import { STAGE_IDS, isStageId, isStageUnlocked, stageById, type StageId } from './stages';
import {
  ENGINE_TORQUE,
  MAX_UPGRADE_LEVEL,
  SUSPENSION_STIFFNESS_SCALE,
  VEHICLE_IDS,
  WHEEL_RADIUS_SCALE,
  clampLevel,
  isVehicleId,
  type UpgradeKind,
  type VehicleId,
} from './vehicles';
import { isWorldId, type WorldId } from './worlds';

export const UPGRADE_COSTS = [150, 400, 900] as const;

export type ProgressMode = 'level' | 'endless';

export interface ProgressData {
  totalCoins: number;
  upgrades: Record<UpgradeKind, number>;
  vehicle: VehicleId;
  bests: Record<VehicleId, number>;
  stage: StageId;
  stageBests: Record<StageId, number>;
  mode: ProgressMode;
  chapter: WorldId;
  level: string;
  missions: MissionState;
}

export interface RunTally {
  coins: number;
  banked: boolean;
}

export interface BankResult {
  progress: ProgressData;
  tally: RunTally;
  added: number;
  total: number;
}

function emptyVehicleBests(): Record<VehicleId, number> {
  return Object.fromEntries(VEHICLE_IDS.map((id) => [id, 0])) as Record<VehicleId, number>;
}

function emptyStageBests(): Record<StageId, number> {
  return Object.fromEntries(STAGE_IDS.map((id) => [id, 0])) as Record<StageId, number>;
}

function emptyMissions(): MissionState {
  return {};
}

export function createDefaultProgress(): ProgressData {
  return {
    totalCoins: 0,
    upgrades: { engine: 0, wheels: 0, suspension: 0 },
    vehicle: 'jeep',
    bests: emptyVehicleBests(),
    stage: 'meadows',
    stageBests: emptyStageBests(),
    mode: 'level',
    chapter: 'earth',
    level: 'earth-1',
    missions: emptyMissions(),
  };
}

function finiteOr(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function positiveMeters(value: unknown): number {
  return Math.max(0, Math.floor(finiteOr(value, 0)));
}

function normalizeMissions(raw: unknown): MissionState {
  const data = record(raw);
  const missions: MissionState = {};
  for (const id of LEVEL_IDS) {
    const entry = record(data[id]);
    const best = positiveMeters(entry.best);
    const medalRaw = Math.floor(finiteOr(entry.medal, 0));
    const medal = Math.max(0, Math.min(3, medalRaw)) as 0 | 1 | 2 | 3;
    const seconds = Math.max(0, finiteOr(entry.seconds, 0));
    if (best > 0 || medal > 0 || seconds > 0) {
      missions[id] = { best, medal, seconds };
    }
  }
  return missions;
}

/** Repairs partial, corrupt or pre-campaign saves without discarding progress. */
export function normalizeProgress(raw: unknown, legacyBest = 0): ProgressData {
  const data = record(raw);
  const upgradesRaw = record(data.upgrades);
  const bestsRaw = record(data.bests);
  const stageBestsRaw = record(data.stageBests);
  const legacy = positiveMeters(legacyBest);

  const bests = emptyVehicleBests();
  for (const id of VEHICLE_IDS) bests[id] = positiveMeters(bestsRaw[id]);
  bests.jeep = Math.max(legacy, bests.jeep);

  const stageBests = emptyStageBests();
  for (const id of STAGE_IDS) stageBests[id] = positiveMeters(stageBestsRaw[id]);

  const stage = isStageId(data.stage) ? data.stage : 'meadows';
  const vehicle = isVehicleId(data.vehicle) ? data.vehicle : 'jeep';
  const level = isLevelId(data.level) ? data.level : 'earth-1';
  const chapter = isWorldId(data.chapter) ? data.chapter : levelById(level).chapter;
  const mode = data.mode === 'endless' ? 'endless' : 'level';

  return {
    totalCoins: positiveMeters(data.totalCoins),
    upgrades: {
      engine: clampLevel(finiteOr(upgradesRaw.engine, 0)),
      wheels: clampLevel(finiteOr(upgradesRaw.wheels, 0)),
      suspension: clampLevel(finiteOr(upgradesRaw.suspension, 0)),
    },
    vehicle,
    bests,
    // Keep the saved stage even if the save no longer proves the unlock: the
    // player may have earned it in a session that was not written back.
    stage,
    stageBests,
    mode,
    chapter,
    level,
    missions: normalizeMissions(data.missions),
  };
}

export function upgradeCost(_kind: UpgradeKind, level: number): number | null {
  const current = clampLevel(level);
  if (current >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_COSTS[current] ?? null;
}

/** Current and next multiplier/level labels for a garage card. */
export function upgradeEffect(kind: UpgradeKind, level: number): { current: number; next: number } {
  const table =
    kind === 'engine' ? ENGINE_TORQUE : kind === 'wheels' ? WHEEL_RADIUS_SCALE : SUSPENSION_STIFFNESS_SCALE;
  const current = clampLevel(level);
  const next = Math.min(MAX_UPGRADE_LEVEL, current + 1);
  return { current: table[current] ?? 1, next: table[next] ?? 1 };
}

export function purchaseUpgrade(progress: ProgressData, kind: UpgradeKind): ProgressData | null {
  const level = clampLevel(progress.upgrades[kind]);
  const cost = upgradeCost(kind, level);
  if (cost === null || progress.totalCoins < cost) return null;

  return {
    ...progress,
    totalCoins: progress.totalCoins - cost,
    upgrades: { ...progress.upgrades, [kind]: level + 1 },
  };
}

export function selectVehicle(progress: ProgressData, vehicle: VehicleId): ProgressData {
  if (!isVehicleId(vehicle)) return progress;
  return { ...progress, vehicle };
}

export function setVehicleBest(progress: ProgressData, vehicle: VehicleId, meters: number): ProgressData {
  if (!isVehicleId(vehicle)) return progress;
  const best = positiveMeters(meters);
  if (best <= progress.bests[vehicle]) return progress;
  return { ...progress, bests: { ...progress.bests, [vehicle]: best } };
}

export function selectStage(progress: ProgressData, stage: StageId): ProgressData {
  if (!isStageId(stage)) return progress;
  return { ...progress, stage, mode: 'endless' };
}

export function selectMode(progress: ProgressData, mode: ProgressMode): ProgressData {
  return { ...progress, mode: mode === 'endless' ? 'endless' : 'level' };
}

export function selectChapter(progress: ProgressData, chapter: WorldId): ProgressData {
  return isWorldId(chapter) ? { ...progress, chapter } : progress;
}

export function selectLevel(progress: ProgressData, levelId: string): ProgressData {
  if (!isLevelId(levelId)) return progress;
  const level = levelById(levelId);
  return { ...progress, mode: 'level', level: level.id, chapter: level.chapter };
}

export function currentLevel(progress: ProgressData): LevelDef {
  return levelById(progress.level);
}

export function isStageUnlockedFor(progress: Pick<ProgressData, 'stageBests'>, stage: StageId): boolean {
  return isStageUnlocked(progress.stageBests, stage);
}

export function setStageBest(progress: ProgressData, stage: StageId, meters: number): ProgressData {
  const id = stageById(stage).id;
  const best = positiveMeters(meters);
  if (best <= progress.stageBests[id]) return progress;
  return { ...progress, stageBests: { ...progress.stageBests, [id]: best } };
}

export function isChapterUnlockedFor(
  progress: Pick<ProgressData, 'missions'>,
  chapter: WorldId,
): boolean {
  return isChapterUnlocked(progress.missions, chapter);
}

export function isLevelUnlockedFor(
  progress: Pick<ProgressData, 'missions'>,
  levelId: string,
): boolean {
  return isLevelUnlocked(progress.missions, levelId);
}

/** Records a finished campaign run and unlocks the next level/chapter. */
export function recordMissionRun(
  progress: ProgressData,
  levelId: string,
  meters: number,
  seconds: number,
): ProgressData {
  if (!isLevelId(levelId)) return progress;
  return { ...progress, missions: recordMission(progress.missions, levelId, meters, seconds) };
}

export function continueLevel(progress: ProgressData): LevelDef {
  return nextPlayableLevel(progress.missions);
}

export function missionSummary(
  progress: Pick<ProgressData, 'missions'>,
  levelId: string,
): { best: number; medal: 0 | 1 | 2 | 3; seconds: number } {
  return missionRecord(progress.missions, levelId);
}

export const campaignChapters = CHAPTER_IDS.map((id) => CHAPTERS[id]);

export function createRunTally(): RunTally {
  return { coins: 0, banked: false };
}

/** Counts a collected coin once; a settled tally ignores late pickups. */
export function tallyCoin(tally: RunTally): void {
  if (!tally.banked) tally.coins += 1;
}

/**
 * Credits this run's coins exactly once. Calling it again with the returned
 * tally cannot double-count the same run.
 */
export function bankRunCoins(progress: ProgressData, tally: RunTally): BankResult {
  if (tally.banked) {
    return { progress, tally, added: 0, total: progress.totalCoins };
  }

  const added = Number.isFinite(tally.coins) ? Math.max(0, Math.floor(tally.coins)) : 0;
  const total = progress.totalCoins + added;
  return {
    progress: { ...progress, totalCoins: total },
    tally: { ...tally, banked: true },
    added,
    total,
  };
}
