// Save store + persistence + migrations (issue #6 contract core).
// TankStore (#56) wires the contract into the running game: load
// outcomes, starter seeding, fail-soft auto-save, and change events.
export {
  CURRENT_SAVE_VERSION,
  SAVE_MIGRATIONS,
  SAVE_STORAGE_KEY,
  STARTER_DECOR_INVENTORY,
  createFreshSave,
  generateSaveId,
  loadSaveData,
  migrateSaveData,
  parseSaveData,
  saveToStorage,
  serializeSaveData,
  validateSaveData,
} from './save-data.ts';
export type { SaveMigration, SaveStorage } from './save-data.ts';
export {
  AUTO_SAVE_INTERVAL_MS,
  STARTER_FISH_SPECIES_IDS,
  TankStore,
  createStarterSave,
} from './tank-store.ts';
export type {
  DecorPlacementContext,
  DecorPlacementValidator,
  MoveDecorationInput,
  PlaceDecorationInput,
  TankLoadOutcome,
  TankStoreChangeReason,
  TankStoreEvent,
  TankStoreListener,
  TankStoreOptions,
  TankStoreScheduler,
} from './tank-store.ts';
