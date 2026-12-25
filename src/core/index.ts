// Core plumbing every layer may depend on: shared constants, the
// Entity lifecycle contract, the render loop, and WebGL detection.
export {
  SAFE_FLOOR_Y,
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_MARGIN,
  SAFE_SURFACE_Y,
  TANK_DEPTH,
  TANK_FLOOR_Y,
  TANK_HEIGHT,
  TANK_WIDTH,
} from './constants.ts';
export { createAssetLoading } from './asset-loading.ts';
export type { AssetLoadOutcome, AssetLoading, AssetLoadingHooks } from './asset-loading.ts';
export { disposeObject3D } from './entity.ts';
export type { Entity } from './entity.ts';
export {
  MAX_DELTA_SECONDS,
  MAX_PIXEL_RATIO,
  RenderLoop,
  applyResize,
  cappedPixelRatio,
  clampDeltaSeconds,
} from './render-loop.ts';
export type {
  FrameCanceller,
  FrameRequester,
  RenderLoopOptions,
  ResizableCamera,
  ResizableRenderer,
  VisibilityDocumentLike,
} from './render-loop.ts';
export { WEBGL_FALLBACK_MESSAGE, isWebGL2Available } from './webgl.ts';
export type { WebGLContextFactory } from './webgl.ts';
