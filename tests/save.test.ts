import { beforeEach, describe, expect, test } from 'bun:test';
import { loadProgress, saveProgress } from '../src/save';
import { createDefaultProgress, type ProgressData } from '../src/progression';

const PROGRESS_KEY = 'hcd.progress.v1';
const LEGACY_BEST_KEY = 'hcd.bestDistance';

function installStorage(): Map<string, string> {
  const map = new Map<string, string>();
  const storage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => map.clear(),
    key: (index: number) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  } as Storage;
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  return map;
}

let store: Map<string, string>;

beforeEach(() => {
  store = installStorage();
});

const FULL_SAVE: ProgressData = {
  ...createDefaultProgress(),
  totalCoins: 777,
  upgrades: { engine: 2, wheels: 1, suspension: 3 },
  vehicle: 'monster',
  bests: { ...createDefaultProgress().bests, jeep: 321, pickup: 12, buggy: 88, monster: 240 },
  stage: 'canyon',
  stageBests: { ...createDefaultProgress().stageBests, meadows: 310, dunes: 260, canyon: 90 },
  mode: 'level',
  chapter: 'moon',
  level: 'moon-2',
  missions: { 'earth-1': { best: 250, medal: 3, seconds: 14 } },
};

describe('old save migration', () => {
  test('folds hcd.bestDistance into the jeep record and keeps the legacy key', () => {
    store.set(LEGACY_BEST_KEY, '327');

    const progress = loadProgress();
    expect(progress.bests.jeep).toBe(327);
    expect(progress.bests.pickup).toBe(0);
    expect(progress.totalCoins).toBe(0);
    expect(progress.vehicle).toBe('jeep');
    expect(progress.stage).toBe('meadows');
    expect(progress.upgrades).toEqual({ engine: 0, wheels: 0, suspension: 0 });
    expect(store.get(LEGACY_BEST_KEY)).toBe('327');
  });

  test('an unreadable new save falls back to defaults plus the legacy best', () => {
    store.set(LEGACY_BEST_KEY, '42');
    store.set(PROGRESS_KEY, '{not json');

    const progress = loadProgress();
    expect(progress.bests.jeep).toBe(42);
    expect(progress.totalCoins).toBe(0);
    expect(progress.stageBests.meadows).toBe(0);
  });

  test('a higher legacy best is never discarded', () => {
    store.set(LEGACY_BEST_KEY, '500');
    store.set(PROGRESS_KEY, JSON.stringify({ bests: { jeep: 100, pickup: 20 } }));

    const progress = loadProgress();
    expect(progress.bests.jeep).toBe(500);
    expect(progress.bests.pickup).toBe(20);
  });
});

describe('persistence', () => {
  test('coins, upgrades, vehicle, stage and every best survive a reload', () => {
    saveProgress(FULL_SAVE);
    const reloaded = loadProgress();
    expect(reloaded).toEqual(FULL_SAVE);
    expect(JSON.parse(store.get(PROGRESS_KEY)!)).toEqual(FULL_SAVE);
  });

  test('switching to a stage and a new vehicle persists across a reload', () => {
    saveProgress({
      ...FULL_SAVE,
      vehicle: 'rally',
      stage: 'volcano',
      stageBests: { ...FULL_SAVE.stageBests, volcano: 33 },
    });

    const reloaded = loadProgress();
    expect(reloaded.vehicle).toBe('rally');
    expect(reloaded.stage).toBe('volcano');
    expect(reloaded.totalCoins).toBe(777);
    expect(reloaded.upgrades.engine).toBe(2);
    expect(reloaded.stageBests.volcano).toBe(33);
  });

  test('saveProgress refuses to persist malformed values', () => {
    const saved = saveProgress({
      totalCoins: -4,
      upgrades: { engine: 99, wheels: -2, suspension: 1.9 },
      vehicle: 'truck' as never,
      stage: 'moon' as never,
      bests: { jeep: -1, rally: 12.8 } as never,
      stageBests: { dunes: 55.4, canyon: -9 } as never,
    });

    expect(saved.totalCoins).toBe(0);
    expect(saved.upgrades).toEqual({ engine: 3, wheels: 0, suspension: 1 });
    expect(saved.vehicle).toBe('jeep');
    expect(saved.stage).toBe('meadows');
    expect(saved.bests.jeep).toBe(0);
    expect(saved.bests.rally).toBe(12);
    expect(saved.stageBests.dunes).toBe(55);
    expect(saved.stageBests.canyon).toBe(0);
    expect(saved.level).toBe('earth-1');
    expect(saved.chapter).toBe('earth');
    expect(saved.mode).toBe('level');
    expect(saved.missions).toEqual({});
    expect(loadProgress()).toEqual(saved);
  });
});
