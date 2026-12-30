// Persisted save shape — the ONE obvious location for SaveData (issue #4).
// This is the type only; the binding contract (schema `version` values,
// migration path, corrupt-save fallback, storage key, ID generation) is
// docs/specs/save-data.md, implemented in src/state/save-data.ts (#6).
// Shape follows ROADMAP.md §4 (v1): keep it minimal until concept-derived
// fields are approved (they would arrive via a version migration).
//
// Saved fish/decorations are plain serialisable records referencing a
// catalog definition by id. They are NOT live runtime entities — a live
// Fish/decoration instance (issue #7, src/entities/) is created from its
// FishDef/DecorDef and mirrors one of these records.

/** Day/night theme stored in the save. */
export type TankTheme = 'day' | 'night';

/** A position in tank coordinates (see src/core/constants.ts frame). */
export interface TankPosition {
  x: number;
  y: number;
  z: number;
}

/** One saved fish. `species` is a FishDef id from src/data/. */
export interface SavedFish {
  id: string;
  species: string;
  name: string;
  size: number;
  happiness: number;
}

/** One saved decoration. `type` is a DecorDef id from src/data/. */
export interface SavedDecoration {
  id: string;
  type: string;
  position: TankPosition;
  rotationY: number;
  scale: number;
}

/** Owned unplaced decoration counts keyed by DecorDef id (v2+). */
export type DecorInventory = Record<string, number>;

/** The full tank state persisted to localStorage as JSON. */
export interface SaveData {
  version: number;
  coins: number;
  pearls: number;
  theme: TankTheme;
  muted: boolean;
  fish: SavedFish[];
  decorations: SavedDecoration[];
  decorInventory: DecorInventory;
  lastSavedAt: string;
}
