import { describe, expect, test } from 'bun:test';
import {
  CHAPTER_IDS,
  CHAPTERS,
  LEVEL_IDS,
  chapterMedals,
  isChapterUnlocked,
  isLevelId,
  isLevelUnlocked,
  levelById,
  medalFor,
  missionRecord,
  nextPlayableLevel,
  recordMission,
  type MissionState,
} from '../src/chapters';
import { WORLDS } from '../src/worlds';

function finish(state: MissionState, id: string): MissionState {
  return recordMission(state, id, levelById(id).goalMeters, levelById(id).silverSeconds - 1);
}

describe('campaign structure', () => {
  test('six chapters of four levels, 24 total, in order', () => {
    expect(CHAPTER_IDS).toHaveLength(6);
    expect(LEVEL_IDS).toHaveLength(24);
    for (const id of CHAPTER_IDS) {
      expect(CHAPTERS[id].levels).toHaveLength(4);
      CHAPTERS[id].levels.forEach((level, index) => {
        expect(level.chapter).toBe(id);
        expect(level.number).toBe(index + 1);
        expect(level.id).toBe(`${id}-${index + 1}`);
        expect(level.goalMeters).toBeGreaterThan(200);
        expect(level.goldSeconds).toBeLessThan(level.silverSeconds);
        expect(level.terrain.seedOffset).toBe(WORLDS[id].terrain.seedOffset + index * 211);
      });
    }
  });

  test('goals and terrain escalate inside every chapter', () => {
    for (const id of CHAPTER_IDS) {
      const levels = CHAPTERS[id].levels;
      for (let index = 1; index < levels.length; index++) {
        expect(levels[index]!.goalMeters).toBeGreaterThan(levels[index - 1]!.goalMeters);
        expect(levels[index]!.terrain.ampMax).toBeGreaterThan(levels[index - 1]!.terrain.ampMax);
        expect(levels[index]!.enemySpacing).toBeLessThan(levels[index - 1]!.enemySpacing);
      }
    }
    const goals = CHAPTER_IDS.map((id) => CHAPTERS[id].levels[3]!.goalMeters);
    expect(new Set(goals).size).toBe(6);
  });

  test('unknown level ids fall back to the first level', () => {
    expect(isLevelId('moon-2')).toBe(true);
    expect(isLevelId('pluto-1')).toBe(false);
    expect(levelById('pluto-1').id).toBe('earth-1');
    expect(levelById(undefined).id).toBe('earth-1');
  });
});

describe('unlock chain', () => {
  test('levels unlock one at a time inside a chapter', () => {
    let missions: MissionState = {};
    expect(isLevelUnlocked(missions, 'earth-1')).toBe(true);
    expect(isLevelUnlocked(missions, 'earth-2')).toBe(false);

    missions = finish(missions, 'earth-1');
    expect(isLevelUnlocked(missions, 'earth-2')).toBe(true);
    expect(isLevelUnlocked(missions, 'earth-3')).toBe(false);
  });

  test('chapters unlock when the previous chapter is fully cleared', () => {
    let missions: MissionState = {};
    expect(isChapterUnlocked(missions, 'earth')).toBe(true);
    expect(isChapterUnlocked(missions, 'moon')).toBe(false);

    for (const level of CHAPTERS.earth.levels.slice(0, 3)) missions = finish(missions, level.id);
    expect(isChapterUnlocked(missions, 'moon')).toBe(false);
    missions = finish(missions, 'earth-4');
    expect(isChapterUnlocked(missions, 'moon')).toBe(true);
    expect(isLevelUnlocked(missions, 'moon-1')).toBe(true);
    expect(isChapterUnlocked(missions, 'mars')).toBe(false);
  });

  test('hell and heaven both open after the space chapter', () => {
    let missions: MissionState = {};
    for (const id of ['earth-1', 'earth-2', 'earth-3', 'earth-4', 'moon-1', 'moon-2', 'moon-3', 'moon-4', 'mars-1', 'mars-2', 'mars-3', 'mars-4', 'space-1', 'space-2', 'space-3']) {
      missions = finish(missions, id);
    }
    expect(isChapterUnlocked(missions, 'heaven')).toBe(false);
    expect(isChapterUnlocked(missions, 'hell')).toBe(false);
    missions = finish(missions, 'space-4');
    expect(isChapterUnlocked(missions, 'heaven')).toBe(true);
    expect(isChapterUnlocked(missions, 'hell')).toBe(true);
    expect(isLevelUnlocked(missions, 'heaven-1')).toBe(true);
    expect(isLevelUnlocked(missions, 'hell-1')).toBe(true);
  });
});

describe('medals and records', () => {
  test('medals follow finish time thresholds', () => {
    const level = levelById('earth-1');
    expect(medalFor(level, level.goldSeconds - 1)).toBe(3);
    expect(medalFor(level, level.goldSeconds + 1)).toBe(2);
    expect(medalFor(level, level.silverSeconds + 1)).toBe(1);
  });

  test('finishing records best, fastest time and highest medal', () => {
    const level = levelById('earth-1');
    let missions = recordMission({}, level.id, level.goalMeters, level.silverSeconds - 1);
    expect(missionRecord(missions, level.id)).toEqual({
      best: level.goalMeters,
      medal: 2,
      seconds: level.silverSeconds - 1,
    });

    // Worse replay: keeps the medal and best time, raises distance if longer.
    missions = recordMission(missions, level.id, level.goalMeters + 40, level.silverSeconds + 30);
    expect(missionRecord(missions, level.id).best).toBe(level.goalMeters + 40);
    expect(missionRecord(missions, level.id).medal).toBe(2);
    expect(missionRecord(missions, level.id).seconds).toBe(level.silverSeconds - 1);

    // Faster replay upgrades the medal.
    missions = recordMission(missions, level.id, level.goalMeters, level.goldSeconds - 2);
    expect(missionRecord(missions, level.id).medal).toBe(3);
  });

  test('a run short of the goal never grants a medal or completion', () => {
    const level = levelById('earth-2');
    const missions = recordMission({}, level.id, level.goalMeters - 1, level.silverSeconds);
    expect(missionRecord(missions, level.id).medal).toBe(0);
    expect(isLevelUnlocked(missions, 'earth-3')).toBe(false);
  });

  test('chapterMedals reports one slot per level and nextPlayableLevel advances', () => {
    expect(chapterMedals({}, 'earth')).toEqual([0, 0, 0, 0]);
    let missions: MissionState = {};
    expect(nextPlayableLevel(missions).id).toBe('earth-1');
    missions = finish(missions, 'earth-1');
    expect(nextPlayableLevel(missions).id).toBe('earth-2');
  });
});
