/**
 * Screen-to-world framing. Phones keep a fixed amount of world visible ahead
 * of the car instead of shrinking the field of view with the viewport.
 */

/** World pixels we want across a small screen. */
export const TARGET_WORLD_WIDTH = 760;
/** Never zoom in past 1:1 on desktop, never out past the floor on tiny phones. */
export const MIN_ZOOM = 0.38;
export const MAX_ZOOM = 1;

export interface Viewport {
  zoom: number;
  worldWidth: number;
  worldHeight: number;
}

export function computeViewport(width: number, height: number): Viewport {
  const safeWidth = Number.isFinite(width) ? Math.max(1, width) : 1;
  const safeHeight = Number.isFinite(height) ? Math.max(1, height) : 1;
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, safeWidth / TARGET_WORLD_WIDTH));
  return {
    zoom,
    worldWidth: safeWidth / zoom,
    worldHeight: safeHeight / zoom,
  };
}

/**
 * Position and inverse scale for a screen-space layer (HUD, overlays,
 * backdrop) so its children keep exact pixel coordinates under camera zoom.
 * Phaser zooms around the camera midpoint, hence the offset.
 */
export function screenLayerTransform(
  width: number,
  height: number,
  zoom: number,
): { x: number; y: number; scale: number } {
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const scale = 1 / safeZoom;
  return {
    x: (width / 2) * (1 - scale),
    y: (height / 2) * (1 - scale),
    scale,
  };
}
