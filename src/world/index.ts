// The tank scene itself: glass box, plinth, water surface, sand,
// backdrops, camera, and the day/night lighting rig (issues #20/#21).
// Constrained camera (#22) and atmosphere (#24) extend this layer.
// See docs/ARCHITECTURE.md.
export { TankScene, applyVerticalGradient, createSpeckledSandTexture } from './tank-scene.ts';
export type { TankSceneParts } from './tank-scene.ts';
export {
  DAY_LIGHTING_PRESET,
  LIGHTING_PRESETS,
  NIGHT_LIGHTING_PRESET,
  TankLightingRig,
} from './lighting.ts';
export type { LightingMode, LightingPreset } from './lighting.ts';
