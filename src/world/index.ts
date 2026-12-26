// The tank scene itself: glass box, plinth, water surface, sand,
// backdrops, camera, and the day/night lighting rig (issues #20/#21).
// The kid-proof constrained camera rig (#22) lives in camera.ts;
// atmosphere (#24) extends this layer. See docs/ARCHITECTURE.md.
export { TankScene, applyVerticalGradient, createSpeckledSandTexture } from './tank-scene.ts';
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
export type { TankSceneParts } from './tank-scene.ts';
export {
  DAY_LIGHTING_PRESET,
  LIGHTING_PRESETS,
  NIGHT_LIGHTING_PRESET,
  TankLightingRig,
} from './lighting.ts';
export type { LightingMode, LightingPreset } from './lighting.ts';
