/**
 * Landing feedback scales with the vertical speed captured just before the
 * wheels touch down. Normal driving stays quiet; a real drop rumbles, throws
 * dirt and awards points.
 */

export interface LandingFeedback {
  shake: boolean;
  shakeMagnitude: number;
  shakeDuration: number;
  dust: number;
  points: number;
  sound: boolean;
}

const QUIET: LandingFeedback = {
  shake: false,
  shakeMagnitude: 0,
  shakeDuration: 0,
  dust: 0,
  points: 0,
  sound: false,
};

export function landingFeedback(verticalSpeed: number): LandingFeedback {
  if (!Number.isFinite(verticalSpeed) || verticalSpeed < 3.2) return QUIET;

  const strength = Math.max(0, Math.min(1, (verticalSpeed - 3) / 20));
  return {
    shake: true,
    shakeMagnitude: 0.004 + strength * 0.012,
    shakeDuration: 90 + verticalSpeed * 12,
    dust: 4 + Math.round(strength * 8),
    points: verticalSpeed > 8 ? Math.round(verticalSpeed * 4) : 0,
    sound: true,
  };
}
