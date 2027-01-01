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
export type {
  FishMovementBounds,
  FishSteeringState,
  FishSteeringTarget,
  FishSteeringTuning,
} from './fish-steering.ts';
export {
  FEED_EAT_RADIUS,
  FEED_PARTICLE_POOL_SIZE,
  FEED_PELLET_POOL_SIZE,
  FEED_PELLETS_PER_TAP,
  FEED_PELLET_SINK_SPEED,
  FEED_SEEK_RADIUS,
  activateFeedingPellet,
  advanceFeedingPellet,
  claimFeedingPellet,
  completeFeedingEat,
  createFeedingPelletState,
  findNearestAvailablePellet,
  isWithinFeedingEatRadius,
  releaseFeedingPellet,
} from './fish-feeding.ts';
export type { FeedingFishState, FeedingPelletState } from './fish-feeding.ts';
export {
  HUNGER_INTERVAL_SECONDS,
  HUNGER_SLOWED_SPEED_SCALE,
  advanceFishHunger,
  createFishHungerState,
  fishHungerSpeedScale,
  resetFishHunger,
} from './fish-hunger.ts';
export type { FishHungerState } from './fish-hunger.ts';
export { SLEEPING_ACTIVITY_SCALE, fishSleepingActivityScale } from './fish-sleep.ts';
export {
  DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE,
  DECOR_SWAY_REDUCED_MOTION_FREQUENCY_SCALE,
  decorSwayAmplitude,
  decorSwayAngle,
  decorSwayFrequency,
} from './decor-sway.ts';
export {
  HAPPY_TANK_BASE_MULTIPLIER,
  HAPPY_TANK_MAX_MULTIPLIER,
  HAPPY_TANK_MULTIPLIER_PER_PLACED_DECORATION,
  PEARL_AUTO_COLLECT_DELAY_SECONDS,
  PEARL_POOL_SIZE,
  PEARL_REDUCED_MOTION_RISE_SCALE,
  PEARL_RISE_SPEED,
  PEARL_TAP_RADIUS,
  activatePearl,
  advancePearl,
  advancePearlGeneration,
  createPearlEconomyState,
  createPearlState,
  findPearlAtTap,
  happyTankMultiplierForPlacedCount,
  releasePearl,
  totalEarnRatePerMinute,
} from './economy.ts';
export type { PearlEconomyState, PearlPoint, PearlState } from './economy.ts';
export {
  DECOR_ROTATION_STEP_RADIANS,
  canPlaceDecorFromInventory,
  clampDecorPosition,
  decorInventoryAfterPlacing,
  decorInventoryAfterStoring,
  doDecorFootprintsOverlap,
  getDecorPlacementBounds,
  isDecorPositionWithinBounds,
  isValidDecorPlacement,
  normalizeDecorRotationY,
  rotateDecorY,
  scaledDecorCollisionRadius,
  validateDecorPlacementContext,
} from './decor-placement.ts';
export type {
  DecorDefResolver,
  DecorPlacementBounds,
  DecorPlacementDefLike,
  DecorPlacementValidationContext,
} from './decor-placement.ts';
