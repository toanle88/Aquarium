/**
 * Allocation-free procedural wag policy for the prototype fish.
 *
 * The entity owns the elapsed phase and applies the returned scalar to its
 * existing body/tail transforms. Keeping this policy numeric makes the speed
 * and reduced-motion contract testable without creating a Three.js scene.
 */

export const FISH_WAG_MIN_FREQUENCY_HZ = 1.8;
export const FISH_WAG_MAX_FREQUENCY_HZ = 5.2;
export const FISH_WAG_MAX_AMPLITUDE_RADIANS = 0.28;
export const FISH_REDUCED_MOTION_SPEED_SCALE = 0.65;
export const FISH_REDUCED_MOTION_FREQUENCY_SCALE = 0.65;
export const FISH_REDUCED_MOTION_AMPLITUDE_SCALE = 0.35;

const TWO_PI = Math.PI * 2;

function speedRatio(speed: number, maxSpeed: number): number {
  if (!Number.isFinite(speed) || !Number.isFinite(maxSpeed) || maxSpeed <= 0) {
    return 0;
  }
  return Math.min(Math.max(speed / maxSpeed, 0), 1);
}

/**
 * Sanitize a caller-supplied activity factor (sleeping, #42): non-finite
 * falls back to full activity (1), finite values clamp to [0, 1].
 */
function activityScale(activityScale: number): number {
  if (!Number.isFinite(activityScale)) {
    return 1;
  }
  return Math.min(Math.max(activityScale, 0), 1);
}

/** Reduced-motion movement factor shared by the entity's steering update. */
export function fishMotionSpeedScale(reducedMotion: boolean): number {
  return reducedMotion ? FISH_REDUCED_MOTION_SPEED_SCALE : 1;
}

/**
 * Wag cadence in cycles per second; faster swimming produces faster wag.
 * `activityScale` (default 1) additionally scales cadence for calmer
 * states such as sleeping (#42).
 */
export function fishWagFrequency(
  speed: number,
  maxSpeed: number,
  reducedMotion: boolean,
  activityScaleFactor = 1,
): number {
  const frequency =
    FISH_WAG_MIN_FREQUENCY_HZ +
    speedRatio(speed, maxSpeed) * (FISH_WAG_MAX_FREQUENCY_HZ - FISH_WAG_MIN_FREQUENCY_HZ);
  const reduced = reducedMotion ? frequency * FISH_REDUCED_MOTION_FREQUENCY_SCALE : frequency;
  return reduced * activityScale(activityScaleFactor);
}

/**
 * Wag amplitude in radians; a stationary fish has no tail/body sway.
 * `activityScale` (default 1) additionally scales amplitude for calmer
 * states such as sleeping (#42).
 */
export function fishWagAmplitude(
  speed: number,
  maxSpeed: number,
  reducedMotion: boolean,
  activityScaleFactor = 1,
): number {
  const amplitude = speedRatio(speed, maxSpeed) * FISH_WAG_MAX_AMPLITUDE_RADIANS;
  const reduced = reducedMotion ? amplitude * FISH_REDUCED_MOTION_AMPLITUDE_SCALE : amplitude;
  return reduced * activityScale(activityScaleFactor);
}

/** Return the current sinusoidal wag angle without allocating. */
export function fishWagAngle(
  elapsedSeconds: number,
  speed: number,
  maxSpeed: number,
  reducedMotion: boolean,
  activityScaleFactor = 1,
): number {
  const time = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  return (
    Math.sin(
      time * fishWagFrequency(speed, maxSpeed, reducedMotion, activityScaleFactor) * TWO_PI,
    ) * fishWagAmplitude(speed, maxSpeed, reducedMotion, activityScaleFactor)
  );
}
