// Shared types only — used by 2+ layers (SaveData, catalog-def shapes).
// Single-use types stay co-located with their module instead of here.
export type {
  FishDef,
  DecorDef,
  DecorLayer,
} from './catalog.ts';
export type {
  SaveData,
  SavedFish,
  SavedDecoration,
  TankPosition,
  TankTheme,
} from './save.ts';
