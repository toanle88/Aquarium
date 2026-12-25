// Save-data contract (issue #6) — the pure core Phase 3 persistence
// adopts unchanged. The written contract lives in docs/specs/save-data.md;
// this module is its executable form: schema versioning, step-by-step
// migration, validation, corrupt-save fallback, and ID generation.
//
// No DOM, no Three.js, no network: storage is injected so every rule is
// Vitest-testable in Node. Runtime wiring (auto-save triggers, store
// events) lands in Phase 3 (ROADMAP §Phase 3) against these functions.
import type {
  SaveData,
  SavedDecoration,
  SavedFish,
  TankPosition,
  TankTheme,
} from '../types/save.ts';

/** localStorage key for the single JSON save object. Never rename it
 *  casually: renaming orphans every existing player's tank. */
export const SAVE_STORAGE_KEY = 'little-reef-save-v1';

/** Current save schema version. Bump ONLY by adding a migration step
 *  (see SAVE_MIGRATIONS) — never change the meaning of a version. */
export const CURRENT_SAVE_VERSION = 1;

/** Minimal storage surface this module needs (a subset of `Storage`),
 *  so tests can inject faults without a DOM. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** One migration step: transforms a save of version `n` into version
 *  `n + 1`. Receives and returns unvalidated `unknown` data — the
 *  result is always re-validated against the current schema. */
export type SaveMigration = (save: unknown) => unknown;

/**
 * Ordered migration chain: `SAVE_MIGRATIONS[n]` upgrades a v`n` save to
 * v`n+1`. Empty today because v1 is the first schema; when v2 ships,
 * add step `1` here and bump `CURRENT_SAVE_VERSION` — older saves then
 * walk 1 → 2 automatically, and a missing step fails safe (fresh tank).
 */
export const SAVE_MIGRATIONS: Readonly<Record<number, SaveMigration>> = {};

/** A brand-new tank: no currency, no fish/decor yet (Phase 3 may seed
 *  starter contents when it wires persistence into the game). */
export function createFreshSave(now: Date = new Date()): SaveData {
  return {
    version: CURRENT_SAVE_VERSION,
    coins: 0,
    pearls: 0,
    theme: 'day',
    muted: false,
    fish: [],
    decorations: [],
    lastSavedAt: now.toISOString(),
  };
}

/**
 * Unique ID for a saved fish/decoration (REQ-4). Prefers
 * `crypto.randomUUID()`; falls back to a timestamp+random token on the
 * rare runtime without it so ID creation never crashes the game.
 */
export function generateSaveId(): string {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.randomUUID === 'function') {
    return cryptoObject.randomUUID();
  }
  return `save-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateSavedFish(value: unknown): SavedFish | null {
  if (!isPlainRecord(value)) return null;
  const { id, species, name, size, happiness } = value;
  if (typeof id !== 'string' || id.length === 0) return null;
  if (typeof species !== 'string' || species.length === 0) return null;
  if (typeof name !== 'string') return null;
  if (!isPositiveFinite(size)) return null;
  if (!isFiniteNumber(happiness)) return null;
  // Happiness is positive-only (zero-stress invariant): clamp into
  // [0, 100] rather than rejecting an otherwise playable save.
  return { id, species, name, size, happiness: Math.min(100, Math.max(0, happiness)) };
}

function validateTankPosition(value: unknown): TankPosition | null {
  if (!isPlainRecord(value)) return null;
  const { x, y, z } = value;
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) return null;
  return { x, y, z };
}

function validateSavedDecoration(value: unknown): SavedDecoration | null {
  if (!isPlainRecord(value)) return null;
  const { id, type, position, rotationY, scale } = value;
  if (typeof id !== 'string' || id.length === 0) return null;
  if (typeof type !== 'string' || type.length === 0) return null;
  const validPosition = validateTankPosition(position);
  if (validPosition === null) return null;
  if (!isFiniteNumber(rotationY)) return null;
  if (!isPositiveFinite(scale)) return null;
  return { id, type, position: validPosition, rotationY, scale };
}

function hasUniqueIds(ids: readonly string[]): boolean {
  return new Set(ids).size === ids.length;
}

/**
 * Validate `unknown` data against the CURRENT schema. Returns a clean,
 * normalised `SaveData` (unknown extra fields stripped — forward
 * compatible within a version) or `null` when the data is not a save.
 * Never throws.
 */
export function validateSaveData(value: unknown): SaveData | null {
  if (!isPlainRecord(value)) return null;
  const { version, coins, pearls, theme, muted, fish, decorations, lastSavedAt } = value;

  if (!isNonNegativeInteger(version) || version < 1) return null;
  if (!isNonNegativeInteger(coins) || !isNonNegativeInteger(pearls)) return null;
  if (theme !== 'day' && theme !== 'night') return null;
  if (typeof muted !== 'boolean') return null;
  if (!Array.isArray(fish) || !Array.isArray(decorations)) return null;
  if (typeof lastSavedAt !== 'string' || Number.isNaN(Date.parse(lastSavedAt))) return null;

  const validFish: SavedFish[] = [];
  for (const entry of fish) {
    const validated = validateSavedFish(entry);
    if (validated === null) return null;
    validFish.push(validated);
  }
  if (!hasUniqueIds(validFish.map((entry) => entry.id))) return null;

  const validDecorations: SavedDecoration[] = [];
  for (const entry of decorations) {
    const validated = validateSavedDecoration(entry);
    if (validated === null) return null;
    validDecorations.push(validated);
  }
  if (!hasUniqueIds(validDecorations.map((entry) => entry.id))) return null;

  const validTheme: TankTheme = theme;
  return {
    version,
    coins,
    pearls,
    theme: validTheme,
    muted,
    fish: validFish,
    decorations: validDecorations,
    lastSavedAt,
  };
}

/**
 * Migrate `unknown` data to the current schema version, step by step.
 * Returns `null` (never throws) when: the version is missing/invalid,
 * a migration step is missing or throws, the migrated data fails
 * validation, or the save is from a FUTURE version (> current) — a
 * future save is never silently downgraded.
 */
export function migrateSaveData(
  value: unknown,
  options?: {
    migrations?: Readonly<Record<number, SaveMigration>>;
    targetVersion?: number;
  },
): SaveData | null {
  const migrations = options?.migrations ?? SAVE_MIGRATIONS;
  const targetVersion = options?.targetVersion ?? CURRENT_SAVE_VERSION;
  if (!isPlainRecord(value)) return null;
  const version = value.version;
  if (!isNonNegativeInteger(version) || version < 1) return null;
  if (version > targetVersion) return null;

  let current: unknown = value;
  for (let step = version; step < targetVersion; step += 1) {
    const migrate = migrations[step];
    if (typeof migrate !== 'function') return null;
    try {
      current = migrate(current);
    } catch {
      return null;
    }
    if (!isPlainRecord(current)) return null;
  }
  const validated = validateSaveData(current);
  if (validated === null || validated.version !== targetVersion) return null;
  return validated;
}

/**
 * Parse a stored JSON string into a `SaveData`. NEVER throws: `null`,
 * invalid JSON, failed validation/migration, and future-version saves
 * all fall back to a fresh tank (the corrupt-save contract, REQ-3).
 */
export function parseSaveData(json: string | null, now: Date = new Date()): SaveData {
  if (json === null) return createFreshSave(now);
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return createFreshSave(now);
  }
  return migrateSaveData(parsed) ?? createFreshSave(now);
}

/**
 * Serialise a save for storage, stamping the current schema version and
 * `lastSavedAt`. Throws `TypeError` on an invalid save — that is a
 * programmer error (our own state is broken), unlike corrupt *stored*
 * data, which `parseSaveData` absorbs. Callers that must never crash
 * (game loop) should use `saveToStorage`, which reports failure instead.
 */
export function serializeSaveData(save: SaveData, now: Date = new Date()): string {
  const stamped: SaveData = {
    ...save,
    version: CURRENT_SAVE_VERSION,
    lastSavedAt: now.toISOString(),
  };
  if (validateSaveData(stamped) === null) {
    throw new TypeError('serializeSaveData: invalid SaveData');
  }
  return JSON.stringify(stamped);
}

/** Load the save from `storage`; any read failure or corrupt content
 *  yields a fresh tank. Never throws. */
export function loadSaveData(storage: SaveStorage, now: Date = new Date()): SaveData {
  let json: string | null;
  try {
    json = storage.getItem(SAVE_STORAGE_KEY);
  } catch {
    return createFreshSave(now);
  }
  return parseSaveData(json, now);
}

/** Persist `save` to `storage`. Returns `false` (never throws) when
 *  storage is unavailable/full or the save is invalid, so a failed
 *  auto-save can never crash or punish play. */
export function saveToStorage(
  storage: SaveStorage,
  save: SaveData,
  now: Date = new Date(),
): boolean {
  try {
    storage.setItem(SAVE_STORAGE_KEY, serializeSaveData(save, now));
    return true;
  } catch {
    return false;
  }
}
