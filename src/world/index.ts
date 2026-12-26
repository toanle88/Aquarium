// The tank scene itself: glass box, plinth, water surface, sand,
// backdrops, camera, and day lights (issue #20). Constrained camera
// (#22) and atmosphere (#24) extend this layer. See docs/ARCHITECTURE.md.
export { TankScene, applyVerticalGradient, createSpeckledSandTexture } from './tank-scene.ts';
export type { TankSceneParts } from './tank-scene.ts';
