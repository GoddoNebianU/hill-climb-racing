import { describe, expect, test } from 'bun:test';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  TARGET_WORLD_WIDTH,
  computeViewport,
  screenLayerTransform,
} from '../src/viewport';

describe('field of view', () => {
  test('a 390 px phone sees the full target world width', () => {
    const view = computeViewport(390, 844);
    expect(view.zoom).toBeLessThan(0.6);
    expect(view.worldWidth).toBeCloseTo(TARGET_WORLD_WIDTH, 5);
    expect(view.worldWidth).toBeGreaterThan(700);
    expect(view.zoom).toBeGreaterThan(MIN_ZOOM);
  });

  test('a 1280 px desktop stays at 1:1', () => {
    const view = computeViewport(1280, 800);
    expect(view.zoom).toBe(MAX_ZOOM);
    expect(view.worldWidth).toBe(1280);
    expect(view.worldHeight).toBe(800);
  });

  test('wide screens never zoom in past 1', () => {
    expect(computeViewport(1920, 1080).zoom).toBe(MAX_ZOOM);
    expect(computeViewport(2560, 1440).worldWidth).toBe(2560);
  });

  test('tiny screens hit the zoom floor', () => {
    const view = computeViewport(280, 500);
    expect(view.zoom).toBe(MIN_ZOOM);
    expect(view.worldWidth).toBeCloseTo(280 / MIN_ZOOM, 5);
  });

  test('view is monotonic in width and ignores invalid sizes', () => {
    const widths = [320, 390, 480, 640, 820, 1280];
    for (let i = 1; i < widths.length; i++) {
      expect(computeViewport(widths[i]!, 800).zoom).toBeGreaterThanOrEqual(
        computeViewport(widths[i - 1]!, 800).zoom,
      );
    }
    expect(computeViewport(0, 0).zoom).toBeGreaterThan(0);
  });
});

describe('screen layer transform', () => {
  test('1:1 leaves the layer untouched', () => {
    expect(screenLayerTransform(1280, 800, 1)).toEqual({ x: 0, y: 0, scale: 1 });
  });

  test('zoomed layers map a local point back to the same screen pixel', () => {
    const width = 390;
    const height = 844;
    const zoom = 0.464;
    const transform = screenLayerTransform(width, height, zoom);

    for (const [px, py] of [
      [0, 0],
      [100, 240],
      [width, height],
    ]) {
      const screenX = width / 2 + zoom * (transform.x + transform.scale * px - width / 2);
      const screenY = height / 2 + zoom * (transform.y + transform.scale * py - height / 2);
      expect(screenX).toBeCloseTo(px, 5);
      expect(screenY).toBeCloseTo(py, 5);
    }
  });
});
