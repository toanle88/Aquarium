// Save store + persistence + migrations (issue #6 contract core).
// Pure logic only here; runtime wiring (auto-save, store events) is
// Phase 3 work against docs/specs/save-data.md.
export {
  CURRENT_SAVE_VERSION,
  SAVE_MIGRATIONS,
  SAVE_STORAGE_KEY,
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
