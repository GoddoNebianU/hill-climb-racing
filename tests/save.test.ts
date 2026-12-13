import { beforeEach, describe, expect, test } from 'bun:test';
import { loadProgress, saveProgress } from '../src/save';
import type { ProgressData } from '../src/progression';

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

describe('old save migration', () => {
  test('folds hcd.bestDistance into the jeep record and keeps the legacy key', () => {
    store.set(LEGACY_BEST_KEY, '327');

    const progress = loadProgress();
    expect(progress.bests.jeep).toBe(327);
    expect(progress.bests.truck).toBe(0);
    expect(progress.totalCoins).toBe(0);
    expect(progress.vehicle).toBe('jeep');
    expect(progress.upgrades).toEqual({ engine: 0, wheels: 0, suspension: 0 });
    expect(store.get(LEGACY_BEST_KEY)).toBe('327');
  });

  test('an unreadable new save falls back to defaults plus the legacy best', () => {
    store.set(LEGACY_BEST_KEY, '42');
    store.set(PROGRESS_KEY, '{not json');

    const progress = loadProgress();
    expect(progress.bests.jeep).toBe(42);
    expect(progress.totalCoins).toBe(0);
  });

  test('a higher legacy best is never discarded', () => {
    store.set(LEGACY_BEST_KEY, '500');
    store.set(PROGRESS_KEY, JSON.stringify({ bests: { jeep: 100, truck: 20 } }));

    expect(loadProgress().bests).toEqual({ jeep: 500, truck: 20 });
  });
});

describe('persistence', () => {
  test('coins, upgrades, vehicle and both bests survive a reload', () => {
    const saved: ProgressData = {
      totalCoins: 777,
      upgrades: { engine: 2, wheels: 1, suspension: 3 },
      vehicle: 'truck',
      bests: { jeep: 321, truck: 88 },
    };

    saveProgress(saved);
    const reloaded = loadProgress();
    expect(reloaded).toEqual(saved);
    expect(JSON.parse(store.get(PROGRESS_KEY)!)).toEqual(saved);
  });

  test('switching to the truck persists across a reload', () => {
    saveProgress({
      totalCoins: 200,
      upgrades: { engine: 1, wheels: 0, suspension: 0 },
      vehicle: 'truck',
      bests: { jeep: 50, truck: 0 },
    });

    const reloaded = loadProgress();
    expect(reloaded.vehicle).toBe('truck');
    expect(reloaded.totalCoins).toBe(200);
    expect(reloaded.upgrades.engine).toBe(1);
  });

  test('saveProgress refuses to persist malformed values', () => {
    const saved = saveProgress({
      totalCoins: -4,
      upgrades: { engine: 99, wheels: -2, suspension: 1.9 },
      vehicle: 'truck',
      bests: { jeep: -1, truck: 12.8 },
    });

    expect(saved.totalCoins).toBe(0);
    expect(saved.upgrades).toEqual({ engine: 3, wheels: 0, suspension: 1 });
    expect(saved.bests).toEqual({ jeep: 0, truck: 12 });
    expect(loadProgress()).toEqual(saved);
  });
});
