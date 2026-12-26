// The tank scene itself: glass box, plinth, water surface, sand,
// backdrops, camera, lighting, and atmosphere (issues #20/#21/#24).
// The kid-proof constrained camera rig (#22) lives in camera.ts;
// atmosphere (#24) extends this layer. See docs/ARCHITECTURE.md.
export { TankScene, applyVerticalGradient, createSpeckledSandTexture } from './tank-scene.ts';
export {
  BUBBLE_MAX_SPEED,
  BUBBLE_MIN_SPEED,
  BUBBLE_POOL_SIZE,
  BUBBLE_RADIUS,
  CAUSTICS_TEXTURE_SIZE,
  TankAtmosphere,
  advanceBubble,
  createBubbleStates,
  createCausticsTexture,
} from './atmosphere.ts';
export type {
  AtmosphereReducedMotionQueryLike,
  BubbleState,
  TankAtmosphereOptions,
} from './atmosphere.ts';
export {
  CAMERA_FIT_HALF_DEPTH,
  CAMERA_FIT_HALF_WIDTH,
  CAMERA_FOV_DEGREES,
  CAMERA_GLASS_MARGIN,
  CAMERA_MAX_AZIMUTH_DEGREES,
  CAMERA_MAX_DISTANCE_MULTIPLIER,
  CAMERA_MAX_POLAR_DEGREES,
  CAMERA_MIN_AZIMUTH_DEGREES,
  CAMERA_MIN_POLAR_DEGREES,
  CAMERA_START_AZIMUTH_DEGREES,
  CAMERA_START_POLAR_DEGREES,
  TankCameraRig,
  cameraStartPosition,
  ensureCameraFitDistance,
  ensureCameraOutsideGlass,
  fitCameraDistance,
  glassExitDistance,
  isCameraOutsideGlass,
  maxCameraDistanceForAspect,
  minimumOutsideGlassDistance,
  tankCameraTarget,
} from './camera.ts';
export type { ReducedMotionQueryLike, TankCameraRigOptions } from './camera.ts';
export {
  GestureArbiter,
  TAP_MAX_DISTANCE_PX,
  TAP_MAX_DURATION_MS,
  classifyPointerGesture,
  isTapGesture,
} from './gestures.ts';
export type {
  GestureArbiterOptions,
  GestureControlsLike,
  GestureMode,
  GestureTapEvent,
  GestureTapListener,
  PointerGestureKind,
  PointerGestureSample,
} from './gestures.ts';
export type { TankSceneOptions, TankSceneParts } from './tank-scene.ts';
export { FeedTapTargetCalculator, clampFeedTapTarget } from './feed-target.ts';
export type { FeedTapTarget, FeedViewportRect } from './feed-target.ts';
export {
  DAY_LIGHTING_PRESET,
  LIGHTING_PRESETS,
  NIGHT_LIGHTING_PRESET,
  TankLightingRig,
} from './lighting.ts';
export type { LightingMode, LightingPreset } from './lighting.ts';
