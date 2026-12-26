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

/** Reduced-motion movement factor shared by the entity's steering update. */
export function fishMotionSpeedScale(reducedMotion: boolean): number {
  return reducedMotion ? FISH_REDUCED_MOTION_SPEED_SCALE : 1;
}

/** Wag cadence in cycles per second; faster swimming produces faster wag. */
export function fishWagFrequency(speed: number, maxSpeed: number, reducedMotion: boolean): number {
  const frequency =
    FISH_WAG_MIN_FREQUENCY_HZ +
    speedRatio(speed, maxSpeed) * (FISH_WAG_MAX_FREQUENCY_HZ - FISH_WAG_MIN_FREQUENCY_HZ);
  return reducedMotion ? frequency * FISH_REDUCED_MOTION_FREQUENCY_SCALE : frequency;
}

/** Wag amplitude in radians; a stationary fish has no tail/body sway. */
export function fishWagAmplitude(speed: number, maxSpeed: number, reducedMotion: boolean): number {
  const amplitude = speedRatio(speed, maxSpeed) * FISH_WAG_MAX_AMPLITUDE_RADIANS;
  return reducedMotion ? amplitude * FISH_REDUCED_MOTION_AMPLITUDE_SCALE : amplitude;
}

/** Return the current sinusoidal wag angle without allocating. */
export function fishWagAngle(
  elapsedSeconds: number,
  speed: number,
  maxSpeed: number,
  reducedMotion: boolean,
): number {
  const time = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  return (
    Math.sin(time * fishWagFrequency(speed, maxSpeed, reducedMotion) * TWO_PI) *
    fishWagAmplitude(speed, maxSpeed, reducedMotion)
  );
}
