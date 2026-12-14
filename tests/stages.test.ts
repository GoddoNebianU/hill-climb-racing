import { describe, expect, test } from 'bun:test';
import {
  STAGES,
  STAGE_IDS,
  isStageId,
  isStageUnlocked,
  profileHeight,
  stageById,
  stageIndex,
  stageUnlockTarget,
} from '../src/stages';

const noise = (x: number, y: number): number =>
  Math.sin(x * 0.7 + y) * 0.5 + Math.sin(x * 2.3 + y * 1.7) * 0.3 + Math.cos(x * 5.1 + y * 0.3) * 0.1;

describe('stage roster', () => {
  test('five numbered stages in unlock order', () => {
    expect(STAGE_IDS).toHaveLength(5);
    STAGE_IDS.forEach((id, index) => {
      expect(STAGES[id].number).toBe(index + 1);
      expect(stageIndex(id)).toBe(index);
    });
  });

  test('every stage has a distinct terrain profile and palette', () => {
    const terrains = new Set(STAGE_IDS.map((id) => JSON.stringify(STAGES[id].terrain)));
    expect(terrains.size).toBe(5);
    const grass = new Set(STAGE_IDS.map((id) => STAGES[id].palette.grass));
    expect(grass.size).toBe(5);
    for (const id of STAGE_IDS) {
      const terrain = STAGES[id].terrain;
      expect(terrain.ampMax).toBeGreaterThan(terrain.ampBase);
      expect(terrain.crestSpacing).toBeGreaterThan(terrain.crestSigma);
      expect(terrain.kickerSpacing).toBeGreaterThan(terrain.runUp + terrain.lip);
      expect(terrain.friction).toBeGreaterThan(0.5);
    }
  });

  test('the unlock chain references the previous stage', () => {
    STAGE_IDS.forEach((id, index) => {
      const def = STAGES[id];
      if (index === 0) {
        expect(def.unlock.previous).toBeNull();
        expect(isStageUnlocked({}, id)).toBe(true);
      } else {
        expect(def.unlock.previous).toBe(STAGE_IDS[index - 1]);
        expect(isStageUnlocked({}, id)).toBe(false);
        expect(isStageUnlocked({ [def.unlock.previous!]: def.unlock.meters - 1 }, id)).toBe(false);
        expect(isStageUnlocked({ [def.unlock.previous!]: def.unlock.meters }, id)).toBe(true);
      }
    });
  });

  test('unknown ids fall back to the first stage', () => {
    expect(isStageId('meadows')).toBe(true);
    expect(isStageId('moon')).toBe(false);
    expect(stageById('moon').id).toBe('meadows');
    expect(stageById(undefined).id).toBe('meadows');
  });

  test('locked stages expose previous stage and target', () => {
    expect(stageUnlockTarget(STAGES.meadows)).toBeNull();
    const dunes = stageUnlockTarget(STAGES.dunes);
    expect(dunes?.previous.id).toBe('meadows');
    expect(dunes?.meters).toBe(STAGES.dunes.unlock.meters);
  });
});

describe('profileHeight', () => {
  test('the start pad is flat and every stage varies further out', () => {
    for (const id of STAGE_IDS) {
      const stage = STAGES[id];
      expect(profileHeight(stage, noise, -300)).toBeCloseTo(stage.terrain.baseY, 5);
      expect(profileHeight(stage, noise, 300)).toBeCloseTo(stage.terrain.baseY, 5);

      let min = Infinity;
      let max = -Infinity;
      for (let x = 700; x <= 6000; x += 40) {
        const y = profileHeight(stage, noise, x);
        expect(Number.isFinite(y)).toBe(true);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(stage.terrain.baseY + 400);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
      expect(max - min).toBeGreaterThan(40);
    }
  });

  test('stages shape the same noise differently', () => {
    const sample = (id: (typeof STAGE_IDS)[number]): number[] =>
      Array.from({ length: 20 }, (_, index) => profileHeight(STAGES[id], noise, 800 + index * 210));
    const dunes = sample('dunes');
    const canyon = sample('canyon');
    const volcano = sample('volcano');
    expect(dunes).not.toEqual(canyon);
    expect(canyon).not.toEqual(volcano);
    expect(dunes).not.toEqual(volcano);
  });
});
