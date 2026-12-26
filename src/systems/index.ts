export {
  DEFAULT_FISH_STEERING_TUNING,
  createFishSteeringState,
  getFishMovementBounds,
  reselectWanderTarget,
  updateFishSteering,
} from './fish-steering.ts';
export {
  FISH_REDUCED_MOTION_AMPLITUDE_SCALE,
  FISH_REDUCED_MOTION_FREQUENCY_SCALE,
  FISH_REDUCED_MOTION_SPEED_SCALE,
  FISH_WAG_MAX_AMPLITUDE_RADIANS,
  FISH_WAG_MAX_FREQUENCY_HZ,
  FISH_WAG_MIN_FREQUENCY_HZ,
  fishMotionSpeedScale,
  fishWagAmplitude,
  fishWagAngle,
  fishWagFrequency,
} from './fish-wag.ts';
export type { FishMovementBounds, FishSteeringState, FishSteeringTuning } from './fish-steering.ts';
