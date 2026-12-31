/**
 * Allocation-free procedural sway policy for plant decorations (#73).
 *
 * The entity owns the elapsed phase and a per-instance phase offset and
 * applies the returned scalar to its existing plant pivot. Keeping this
 * policy numeric makes the sway and reduced-motion contract testable
 * without creating a Three.js scene — the same split as fish wag
 * (`fish-wag.ts`).
 *
 * Reduced-motion policy: dampened, not frozen — amplitude ×0.35 and
 * frequency ×0.65, exactly the fish-wag factors. Plants are placed
 * objects (unlike the ambient bubbles/caustics, which hide/freeze), so
 * they keep swaying gently rather than looking dead. Night mode does
 * not change sway: the current does not stop at night, and the lighting
 * preset alone carries the bedtime look (see docs/specs/aquascaping.md).
 */
import type { DecorSwayProfile } from '@/types/index.ts';

export const DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE = 0.35;
export const DECOR_SWAY_REDUCED_MOTION_FREQUENCY_SCALE = 0.65;

const TWO_PI = Math.PI * 2;

function sanitizedSwayValue(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Base sway cadence in cycles per second (0 for an invalid profile). */
export function decorSwayFrequency(profile: DecorSwayProfile, reducedMotion: boolean): number {
  const frequency = sanitizedSwayValue(profile.frequencyHz);
  return reducedMotion ? frequency * DECOR_SWAY_REDUCED_MOTION_FREQUENCY_SCALE : frequency;
}

/** Peak sway angle in radians (0 for an invalid profile). */
export function decorSwayAmplitude(profile: DecorSwayProfile, reducedMotion: boolean): number {
  const amplitude = sanitizedSwayValue(profile.amplitudeRadians);
  return reducedMotion ? amplitude * DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE : amplitude;
}

/**
 * Return the current sinusoidal sway angle without allocating. Static
 * items (no sway profile) never sway; non-finite time/phase fall back
 * to 0 so a malformed clock can never throw the plant sideways.
 */
export function decorSwayAngle(
  elapsedSeconds: number,
  phaseRadians: number,
  profile: DecorSwayProfile | undefined,
  reducedMotion: boolean,
): number {
  if (!profile) {
    return 0;
  }
  const time = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  const phase = Number.isFinite(phaseRadians) ? phaseRadians : 0;
  return (
    Math.sin(time * decorSwayFrequency(profile, reducedMotion) * TWO_PI + phase) *
    decorSwayAmplitude(profile, reducedMotion)
  );
}
