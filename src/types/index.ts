// Shared types only — used by 2+ layers (SaveData, catalog-def shapes).
// Single-use types stay co-located with their module instead of here.
export type {
  DecorDef,
  DecorLayer,
  DecorMeshStyle,
  DecorSwayProfile,
  FishDef,
  FishMeshStyle,
  FishSwimProfile,
} from './catalog.ts';
export type {
  DecorInventory,
  SaveData,
  SavedFish,
  SavedDecoration,
  TankPosition,
  TankTheme,
} from './save.ts';
