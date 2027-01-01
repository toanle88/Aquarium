// Tank store (issue #56, Phase 3): wires the Phase 0 save-data
// contract (docs/specs/save-data.md) into the running game. The store
// owns the in-memory tank snapshot, classifies how storage loaded,
// seeds the starter tank only when there is no save, auto-saves
// fail-soft, and emits typed events entities/UI subscribe to through
// this public API. Dependency direction (docs/ARCHITECTURE.md):
// state/ imports types/ + data/ + its own contract core + the pure
// placement rules from systems/ (#74) — never entities, world, or
// DOM UI; lifecycle events (pagehide / visibilitychange) are wired
// by the composition root in main.ts, which calls flush() at the
// right moments.
import { FISH_DEFS } from '../data/fish-catalog.ts';
import type {
  SaveData,
  SavedDecoration,
  SavedFish,
  TankPosition,
  TankTheme,
} from '../types/save.ts';
import {
  CURRENT_SAVE_VERSION,
  SAVE_STORAGE_KEY,
  STARTER_DECOR_INVENTORY,
  createFreshSave,
  generateSaveId,
  migrateSaveData,
  saveToStorage,
} from './save-data.ts';
import type { SaveStorage } from './save-data.ts';
import {
  decorInventoryAfterPlacing,
  decorInventoryAfterStoring,
  normalizeDecorRotationY,
} from '../systems/decor-placement.ts';

/** Periodic auto-save cadence: dirty-only flush, never per frame (#56). */
export const AUTO_SAVE_INTERVAL_MS = 30_000;

/** Species in the starter tank, in spawn order. Both are real catalog
 *  entries (Phase 2, #37) so their ids are safe to persist in v1 saves. */
export const STARTER_FISH_SPECIES_IDS = ['clownfish', 'neon-tetra'] as const;

/**
 * How the tank loaded from storage. `loadSaveData` alone cannot tell
 * these apart (it falls back to a fresh tank for every failure), so
 * the store classifies the raw stored value first and only then uses
 * the contract core (`migrateSaveData` — the exact step `loadSaveData`
 * runs after parsing) for usable saves.
 */
export type TankLoadOutcome = 'loaded' | 'seeded' | 'corrupt-fallback' | 'future-version-fallback';

/** Why the snapshot changed; carried by `changed` events. */
export type TankStoreChangeReason =
  'coins' | 'pearls' | 'theme' | 'muted' | 'decorations' | 'new-play';

/** Input for placing a decoration from inventory onto the tank floor. */
export interface PlaceDecorationInput {
  /** Optional explicit id (tests/deterministic wiring). Defaults to `generateId()`. */
  id?: string;
  /** Catalog id from `decorInventory`; must have count >= 1. */
  type: string;
  /** Target floor position (finite coordinates). */
  position: TankPosition;
  /** Y-axis rotation in radians (finite). */
  rotationY: number;
  /** Overall scale (positive finite). */
  scale: number;
}

/** Input for moving/rotating an already placed decoration. */
export interface MoveDecorationInput {
  /** ID of the placed decoration in `save.decorations`. */
  id: string;
  /** New floor position (finite coordinates). */
  position: TankPosition;
  /** New Y-axis rotation in radians (finite). */
  rotationY: number;
}

/** Context passed to the optional pure placement validator from `systems/` (#74). */
export interface DecorPlacementContext {
  /** Cloned candidate decoration being placed or moved. */
  candidate: SavedDecoration;
  /** Cloned existing decorations (excludes the moved item itself when `mode === 'move'`). */
  existing: readonly SavedDecoration[];
  /** Whether the candidate is a new placement or a move/rotate of an existing item. */
  mode: 'place' | 'move';
}

/** Pure validation predicate injected from `systems/` (#74) so the store never trusts UI. */
export type DecorPlacementValidator = (context: DecorPlacementContext) => boolean;

/** Typed events emitted by the store. `save` is always a defensive copy.
 *  Subscribers read the initial tank via `getSave()`/`loadOutcome`
 *  right after construction, then receive every later change here. */
export type TankStoreEvent =
  | { type: 'changed'; reason: TankStoreChangeReason; save: SaveData }
  | { type: 'save-failed'; save: SaveData };

export type TankStoreListener = (event: TankStoreEvent) => void;

/** Injectable interval scheduler so tests never touch real timers. */
export interface TankStoreScheduler {
  setInterval(callback: () => void, delayMs: number): unknown;
  clearInterval(handle: unknown): void;
}

const defaultScheduler: TankStoreScheduler = {
  setInterval: (callback, delayMs) => globalThis.setInterval(callback, delayMs),
  clearInterval: (handle) => {
    globalThis.clearInterval(handle as ReturnType<typeof setInterval>);
  },
};

export interface TankStoreOptions {
  /** Clock for save timestamps/seeded saves. Default: `new Date()`. */
  now?: () => Date;
  /** Fish ID generator for starter seeding. Default: `generateSaveId`. */
  generateId?: () => string;
  /**
   * Periodic dirty-only auto-save interval in ms. Default
   * `AUTO_SAVE_INTERVAL_MS` (30 s); a non-finite or non-positive value
   * disables the periodic timer (immediate/lifecycle saves still work).
   */
  autoSaveIntervalMs?: number;
  /** Timer injection for tests. Default: the host timers. */
  scheduler?: TankStoreScheduler;
  /**
   * Optional pure placement/move validator (wired to `systems/` bounds
   * and overlap rules in #74). Receives defensive copies; returning
   * `false` rejects the placement/move as a calm no-op.
   */
  validateDecorPlacement?: DecorPlacementValidator;
}

function cloneDecoration(decoration: SavedDecoration): SavedDecoration {
  return {
    ...decoration,
    position: { ...decoration.position },
  };
}

function isValidPosition(position: TankPosition): boolean {
  return (
    typeof position === 'object' &&
    position !== null &&
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    Number.isFinite(position.z)
  );
}

function cloneSave(save: SaveData): SaveData {
  return {
    ...save,
    fish: save.fish.map((fish) => ({ ...fish })),
    decorations: save.decorations.map((decoration) => ({
      ...decoration,
      position: { ...decoration.position },
    })),
    decorInventory: { ...save.decorInventory },
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A future-version save: a plain record whose integer version exceeds
 *  the current schema. Such saves are preserved, never downgraded or
 *  auto-overwritten (see docs/specs/save-data.md). */
function isFutureVersionSave(value: unknown): boolean {
  return (
    isPlainRecord(value) &&
    typeof value.version === 'number' &&
    Number.isInteger(value.version) &&
    value.version > CURRENT_SAVE_VERSION
  );
}

function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function starterFish(speciesId: string, generateId: () => string): SavedFish {
  const definition = FISH_DEFS.find((candidate) => candidate.id === speciesId);
  if (!definition) {
    // Programmer error in the static catalog, not user data — surfacing
    // it beats silently seeding the wrong tank.
    throw new Error(`TankStore: starter species "${speciesId}" is missing from FISH_DEFS.`);
  }
  return {
    id: generateId(),
    species: definition.id,
    name: definition.displayName,
    size: definition.defaultSize,
    happiness: 100,
  };
}

/**
 * Build the starter-tank save: a fresh tank plus one fish per starter
 * species (`FishDef.defaultSize`, default display name, generated ids).
 * Exported for tests/callers that need the same seed the store writes.
 */
export function createStarterSave(
  now: Date = new Date(),
  generateId: () => string = generateSaveId,
): SaveData {
  return {
    ...createFreshSave(now),
    fish: STARTER_FISH_SPECIES_IDS.map((speciesId) => starterFish(speciesId, generateId)),
    decorInventory: { ...STARTER_DECOR_INVENTORY },
  };
}

/**
 * The live tank store. Constructing it loads storage synchronously
 * (before the first frame, so a saved night tank never flashes day)
 * and, for the no-save case, seeds + persists the starter tank so a
 * reload never re-seeds or duplicates fish.
 *
 * Corrupt/future-version saves fall back to an in-memory starter tank
 * with writes **blocked** (`canPersist === false`): the stored bytes
 * are preserved untouched until the player explicitly starts new play
 * via `beginNewPlay()`. A failed save never throws — the change stays
 * dirty and the next flush/periodic/immediate save retries it.
 */
export class TankStore {
  readonly #storage: SaveStorage;
  readonly #now: () => Date;
  readonly #generateId: () => string;
  readonly #scheduler: TankStoreScheduler;
  readonly #validateDecorPlacement: DecorPlacementValidator | undefined;
  readonly #listeners = new Set<TankStoreListener>();
  #save: SaveData;
  readonly #loadOutcome: TankLoadOutcome;
  #canPersist: boolean;
  #dirty = false;
  #disposed = false;
  #intervalHandle: unknown = null;

  constructor(storage: SaveStorage, options: TankStoreOptions = {}) {
    this.#storage = storage;
    this.#now = options.now ?? (() => new Date());
    this.#generateId = options.generateId ?? generateSaveId;
    this.#scheduler = options.scheduler ?? defaultScheduler;
    this.#validateDecorPlacement = options.validateDecorPlacement;
    const generateId = this.#generateId;

    let raw: string | null = null;
    let readFailed = false;
    try {
      raw = storage.getItem(SAVE_STORAGE_KEY);
    } catch {
      readFailed = true;
    }

    if (readFailed) {
      this.#loadOutcome = 'corrupt-fallback';
      this.#save = createStarterSave(this.#now(), generateId);
      this.#canPersist = false;
    } else if (raw === null) {
      // No save at all: seed and persist immediately so reloads load
      // these exact fish instead of re-seeding duplicates.
      this.#loadOutcome = 'seeded';
      this.#save = createStarterSave(this.#now(), generateId);
      this.#canPersist = true;
      this.#dirty = true;
      this.#persist();
    } else {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch {
        parsed = undefined;
      }
      const migrated = parsed === undefined ? null : migrateSaveData(parsed);
      if (migrated !== null) {
        this.#loadOutcome = 'loaded';
        this.#save = migrated;
        this.#canPersist = true;
      } else if (isFutureVersionSave(parsed)) {
        this.#loadOutcome = 'future-version-fallback';
        this.#save = createStarterSave(this.#now(), generateId);
        this.#canPersist = false;
      } else {
        this.#loadOutcome = 'corrupt-fallback';
        this.#save = createStarterSave(this.#now(), generateId);
        this.#canPersist = false;
      }
    }

    const intervalMs = options.autoSaveIntervalMs ?? AUTO_SAVE_INTERVAL_MS;
    if (Number.isFinite(intervalMs) && intervalMs > 0) {
      this.#intervalHandle = this.#scheduler.setInterval(() => {
        this.flush();
      }, intervalMs);
    }
  }

  /** How this tank loaded (historical: `beginNewPlay()` does not rewrite it). */
  get loadOutcome(): TankLoadOutcome {
    return this.#loadOutcome;
  }

  /** Whether auto-save may write to storage (false while a corrupt or
   *  future-version save is being preserved). */
  get canPersist(): boolean {
    return this.#canPersist;
  }

  /** Whether the snapshot has unpublished changes. */
  get isDirty(): boolean {
    return this.#dirty;
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** A defensive copy of the current tank; mutating it cannot affect the store. */
  getSave(): SaveData {
    return cloneSave(this.#save);
  }

  /**
   * Subscribe to store events; returns an idempotent unsubscribe.
   * Listeners run on the mutating call stack and a throwing listener
   * is isolated — it can never crash the game or block other listeners.
   */
  subscribe(listener: TankStoreListener): () => void {
    if (this.#disposed) {
      return () => undefined;
    }
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** Collect coins: applies immediately and auto-saves. Invalid
   *  amounts (non-positive, fractional, non-finite) are a calm no-op. */
  addCoins(amount: number): boolean {
    if (!isPositiveSafeInteger(amount) || !Number.isSafeInteger(this.#save.coins + amount)) {
      return false;
    }
    return this.#applyChange('coins', () => {
      this.#save.coins += amount;
    });
  }

  /** Collect pearls: applies immediately and auto-saves. Same rules as `addCoins`. */
  addPearls(amount: number): boolean {
    if (!isPositiveSafeInteger(amount) || !Number.isSafeInteger(this.#save.pearls + amount)) {
      return false;
    }
    return this.#applyChange('pearls', () => {
      this.#save.pearls += amount;
    });
  }

  /** Set the day/night theme: applies and auto-saves when it changes. */
  setTheme(theme: TankTheme): boolean {
    if ((theme !== 'day' && theme !== 'night') || theme === this.#save.theme) {
      return false;
    }
    return this.#applyChange('theme', () => {
      this.#save.theme = theme;
    });
  }

  /** Set the muted flag: applies and auto-saves when it changes. */
  setMuted(muted: boolean): boolean {
    if (typeof muted !== 'boolean' || muted === this.#save.muted) {
      return false;
    }
    return this.#applyChange('muted', () => {
      this.#save.muted = muted;
    });
  }

  /**
   * Place a decoration from inventory onto the tank floor and auto-save.
   * Decrements `decorInventory[type]` by 1. Unknown/missing/`x0` items,
   * duplicate IDs, non-finite coordinates, non-positive scales, and
   * validator-rejected placements are calm no-ops.
   */
  placeDecoration(input: PlaceDecorationInput): boolean {
    if (this.#disposed) {
      return false;
    }
    const { type, position, rotationY, scale } = input;
    if (typeof type !== 'string' || type.length === 0) {
      return false;
    }
    // Pure inventory transition (#74): owned key with a safe-integer
    // count >= 1, decremented exactly once on success.
    const nextInventory = decorInventoryAfterPlacing(this.#save.decorInventory, type);
    if (nextInventory === null) {
      return false;
    }
    if (!isValidPosition(position) || !Number.isFinite(rotationY)) {
      return false;
    }
    if (!Number.isFinite(scale) || scale <= 0) {
      return false;
    }
    const id = input.id ?? this.#generateId();
    if (typeof id !== 'string' || id.length === 0) {
      return false;
    }
    if (this.#save.decorations.some((entry) => entry.id === id)) {
      return false;
    }
    const candidate: SavedDecoration = {
      id,
      type,
      position: { x: position.x, y: position.y, z: position.z },
      // Saved rotationY is always normalised to [0, 2π) (#74).
      rotationY: normalizeDecorRotationY(rotationY),
      scale,
    };
    if (
      this.#validateDecorPlacement &&
      !this.#validateDecorPlacement({
        candidate: cloneDecoration(candidate),
        existing: this.#save.decorations.map(cloneDecoration),
        mode: 'place',
      })
    ) {
      return false;
    }
    return this.#applyChange('decorations', () => {
      this.#save.decorations.push(candidate);
      this.#save.decorInventory = nextInventory;
    });
  }

  /**
   * Move/rotate an already placed decoration and auto-save. Unknown IDs,
   * non-finite coordinates/rotations, unchanged transforms, and
   * validator-rejected placements (checked with self excluded) are calm
   * no-ops.
   */
  moveDecoration(input: MoveDecorationInput): boolean {
    if (this.#disposed) {
      return false;
    }
    const { id, position, rotationY } = input;
    if (typeof id !== 'string' || id.length === 0) {
      return false;
    }
    const index = this.#save.decorations.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return false;
    }
    if (!isValidPosition(position) || !Number.isFinite(rotationY)) {
      return false;
    }
    const current = this.#save.decorations[index]!;
    // Persisted rotationY is normalised to [0, 2π) (#74); the
    // unchanged check compares against the normalised value.
    const normalizedRotationY = normalizeDecorRotationY(rotationY);
    if (
      current.position.x === position.x &&
      current.position.y === position.y &&
      current.position.z === position.z &&
      current.rotationY === normalizedRotationY
    ) {
      return false;
    }
    const candidate: SavedDecoration = {
      ...current,
      position: { x: position.x, y: position.y, z: position.z },
      rotationY: normalizedRotationY,
    };
    if (
      this.#validateDecorPlacement &&
      !this.#validateDecorPlacement({
        candidate: cloneDecoration(candidate),
        existing: this.#save.decorations.filter((_, i) => i !== index).map(cloneDecoration),
        mode: 'move',
      })
    ) {
      return false;
    }
    return this.#applyChange('decorations', () => {
      this.#save.decorations[index] = candidate;
    });
  }

  /**
   * Store a placed decoration back into inventory (reversible — no
   * destroy/delete in Phase 4) and auto-save. Unknown IDs are calm
   * no-ops.
   */
  storeDecoration(id: string): boolean {
    if (this.#disposed || typeof id !== 'string' || id.length === 0) {
      return false;
    }
    const index = this.#save.decorations.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return false;
    }
    const item = this.#save.decorations[index]!;
    // Pure inventory transition (#74): the count increments by
    // exactly 1 (a missing key starts at 1), never past safe integers.
    const nextInventory = decorInventoryAfterStoring(this.#save.decorInventory, item.type);
    if (nextInventory === null) {
      return false;
    }
    return this.#applyChange('decorations', () => {
      this.#save.decorations.splice(index, 1);
      this.#save.decorInventory = nextInventory;
    });
  }

  /**
   * Explicit new play — the only path that overwrites a preserved
   * corrupt/future-version save. Keeps the currently displayed tank
   * (including fallback-session changes, so no shown progress is lost),
   * unblocks writes, and persists immediately (fail-soft: stays dirty
   * for a retry on failure). On an already-writable tank this simply
   * persists any pending changes.
   */
  beginNewPlay(): boolean {
    if (this.#disposed) {
      return false;
    }
    this.#canPersist = true;
    this.#dirty = true;
    const persisted = this.#persist();
    this.#emit({ type: 'changed', reason: 'new-play', save: cloneSave(this.#save) });
    return persisted;
  }

  /**
   * Persist pending changes now (dirty-only: a clean store writes
   * nothing). Returns true when storage is up to date afterwards —
   * including the already-clean case — and false when writes are
   * blocked (preserved save) or the write failed (stays dirty).
   * Never throws.
   */
  flush(): boolean {
    if (this.#disposed || !this.#canPersist) {
      return false;
    }
    if (!this.#dirty) {
      return true;
    }
    return this.#persist();
  }

  /**
   * Stop the periodic timer and drop listeners. Idempotent. Does not
   * flush — the composition root calls `flush()` before disposal on
   * `pagehide` (issue #56 ordering rule).
   */
  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    if (this.#intervalHandle !== null) {
      this.#scheduler.clearInterval(this.#intervalHandle);
      this.#intervalHandle = null;
    }
    this.#listeners.clear();
  }

  #applyChange(reason: TankStoreChangeReason, mutate: () => void): boolean {
    if (this.#disposed) {
      return false;
    }
    mutate();
    this.#dirty = true;
    // Immediate auto-save on currency/theme/muted changes. Blocked
    // (preserved-save) stores keep the change in memory only; a failed
    // write keeps the dirty flag for the next retry. Play never crashes.
    if (this.#canPersist) {
      this.#persist();
    }
    this.#emit({ type: 'changed', reason, save: cloneSave(this.#save) });
    return true;
  }

  #persist(): boolean {
    const persisted = saveToStorage(this.#storage, this.#save, this.#now());
    if (persisted) {
      this.#dirty = false;
      return true;
    }
    this.#dirty = true;
    this.#emit({ type: 'save-failed', save: cloneSave(this.#save) });
    return false;
  }

  #emit(event: TankStoreEvent): void {
    for (const listener of this.#listeners) {
      try {
        listener(event);
      } catch {
        // A misbehaving subscriber must never crash play or starve
        // the remaining listeners (zero-stress invariant).
      }
    }
  }
}
