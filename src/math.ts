/** Numeric helpers shared by the physics modules. */

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Shortest signed angle equivalent to `angle`, in `[-PI, PI)`. */
export function wrapAngle(angle: number): number {
  const range = Math.PI * 2;
  return ((((angle + Math.PI) % range) + range) % range) - Math.PI;
}
