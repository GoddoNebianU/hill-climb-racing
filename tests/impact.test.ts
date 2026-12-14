import { describe, expect, test } from 'bun:test';
import { landingFeedback } from '../src/impact';

describe('landing feedback', () => {
  test('normal driving and small drops stay quiet', () => {
    for (const speed of [0, 1.5, 3.19, Number.NaN, -4]) {
      const feedback = landingFeedback(speed);
      expect(feedback.shake).toBe(false);
      expect(feedback.dust).toBe(0);
      expect(feedback.points).toBe(0);
      expect(feedback.sound).toBe(false);
    }
  });

  test('a real drop shakes, sounds and throws dust', () => {
    const feedback = landingFeedback(6);
    expect(feedback.shake).toBe(true);
    expect(feedback.sound).toBe(true);
    expect(feedback.dust).toBeGreaterThan(0);
    expect(feedback.shakeDuration).toBeGreaterThan(150);
    expect(feedback.points).toBe(0);
  });

  test('a huge drop scales up and scores', () => {
    const small = landingFeedback(6);
    const huge = landingFeedback(18);
    expect(huge.shakeMagnitude).toBeGreaterThan(small.shakeMagnitude);
    expect(huge.dust).toBeGreaterThan(small.dust);
    expect(huge.points).toBeGreaterThan(0);
    expect(huge.shakeDuration).toBeGreaterThan(small.shakeDuration);
  });

  test('feedback is capped for absurd speeds', () => {
    const feedback = landingFeedback(400);
    expect(feedback.shakeMagnitude).toBeLessThanOrEqual(0.016);
  });
});
