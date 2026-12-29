// Pure HUD view-model rules (issue #58, Phase 3): counter formatting,
// the Happy Tank meter scale, and toggle derivations. No DOM here —
// `hud.ts` renders what these functions decide, and Vitest covers the
// math (repo rule: never unit-test rendering). Tuning recorded in
// docs/specs/hud.md.
import type { TankTheme } from '../types/save.ts';

/** Hearts shown on the Happy Tank meter at full scale (provisional
 *  Phase 3 scale; Phase 4 drives the live value — see hud spec). */
export const HAPPY_TANK_MAX_HEARTS = 3;

/** Hearts at the no-decorations ×1 baseline (one heart filled). */
export const HAPPY_TANK_BASELINE_HEARTS = 1;

/** Gesture-arbitration modes the Feed toggle drives. Same literals as
 *  `GestureMode` in `world/gestures.ts` (structurally compatible) —
 *  `ui/` does not import `world/` (dependency rules). */
export type HudFeedMode = 'view' | 'interact';

/**
 * Format a counter for the HUD: whole numbers only, thousands grouped
 * with commas, and anything unusable (non-finite, negative) shown as
 * `0` — a bad value can never render garbage to a child.
 */
export function formatHudCounter(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }
  const digits = String(Math.floor(value));
  // Exponent notation (≥1e21) has no plain digits to group; counters
  // are safe integers in the store, so this is only a calm fallback.
  if (digits.includes('e') || digits.includes('E')) {
    return digits;
  }
  let grouped = '';
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    grouped = digits[index] + grouped;
    const fromRight = digits.length - index;
    if (fromRight % 3 === 0 && index > 0) {
      grouped = ',' + grouped;
    }
  }
  return grouped;
}

/**
 * Map a Happy Tank multiplier to filled hearts: ×1 (the no-decor
 * baseline) fills one heart, the value rounds to the nearest heart,
 * and the result clamps to `[0, maxHearts]`. Invalid multipliers
 * (non-finite/negative) fill none; an invalid `maxHearts` falls back
 * to `HAPPY_TANK_MAX_HEARTS`.
 */
export function happyTankHeartsForMultiplier(
  multiplier: number,
  maxHearts: number = HAPPY_TANK_MAX_HEARTS,
): number {
  const safeMax =
    Number.isFinite(maxHearts) && maxHearts > 0 ? Math.floor(maxHearts) : HAPPY_TANK_MAX_HEARTS;
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    return 0;
  }
  const hearts = Math.round(multiplier);
  if (hearts <= 0) {
    return 0;
  }
  return Math.min(hearts, safeMax);
}

/** Feed toggle ON → `interact` (taps feed, camera locked off); OFF →
 *  `view` (the camera is never locked). Only booleans count as ON. */
export function feedGestureMode(feedActive: boolean): HudFeedMode {
  return feedActive === true ? 'interact' : 'view';
}

/** Day/Night toggle is pressed exactly in the night theme. */
export function isNightThemePressed(theme: TankTheme): boolean {
  return theme === 'night';
}

/** Short bedtime copy shown in night theme (issue #59). English,
 *  icon-first HUD: one calm sentence, no reading burden beyond it. */
export const BEDTIME_MESSAGE = 'Good night, little fish. Sweet dreams!';

/**
 * Bedtime message for a theme: the message in night, `null` in day
 * (dismissed). Any non-night value (including invalid runtime data)
 * yields no message — night copy can never leak into day play.
 */
export function bedtimeMessageForTheme(theme: TankTheme): string | null {
  return theme === 'night' ? BEDTIME_MESSAGE : null;
}

/** The theme the Day/Night toggle switches to: night → day, else night. */
export function nextTheme(theme: TankTheme): TankTheme {
  return theme === 'night' ? 'day' : 'night';
}

/** Fish sleep exactly in the night theme (issue #59): the single
 *  derivation `main.ts` feeds to `FishEntity.setSleeping`. */
export function sleepingForTheme(theme: TankTheme): boolean {
  return theme === 'night';
}

/** Mute toggle is pressed exactly when muted. */
export function isMutedPressed(muted: boolean): boolean {
  return muted === true;
}
