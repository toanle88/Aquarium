// Live runtime entities (fish, decorations, food) live here. The Entity
// lifecycle contract is in src/core/entity.ts (#7). Dependency rules:
// see docs/ARCHITECTURE.md (entities never import ui/).
export {
  FishEntity,
  FishMeshFactory,
  PROTOTYPE_FISH_COUNT,
  createFishEntitiesFromSave,
  createPrototypeFish,
  getSavedFishSpawnPosition,
} from './fish.ts';
export type {
  CreateFishEntitiesFromSaveResult,
  FishEntityOptions,
  FishMeshHandle,
  FishReducedMotionQueryLike,
} from './fish.ts';
export {
  DecorEntity,
  DecorMeshFactory,
  createBlobShadowTexture,
  createDecorEntitiesFromSave,
} from './decor.ts';
export type {
  CreateDecorEntitiesFromSaveResult,
  DecorEntityOptions,
  DecorMeshHandle,
  DecorReducedMotionQueryLike,
} from './decor.ts';
export { FoodPelletPool } from './food-pellets.ts';
export type { FoodPelletPoolOptions } from './food-pellets.ts';
export { PearlPool } from './pearls.ts';
export type { PearlPoolOptions, PearlTapViewportRect } from './pearls.ts';
