// Pure-logic tests for TankStore (issue #56). Storage, scheduler,
// clock, and ids are injected/faked; no DOM, no localStorage, no
// real timers, no Three.js.
import { describe, expect, it } from 'vitest';

import { FISH_DEFS } from '../data/fish-catalog.ts';
import type { SaveData } from '../types/save.ts';
import { CURRENT_SAVE_VERSION, SAVE_STORAGE_KEY, serializeSaveData } from './save-data.ts';
import type { SaveStorage } from './save-data.ts';
import { AUTO_SAVE_INTERVAL_MS, TankStore, createStarterSave } from './tank-store.ts';
import type { TankStoreEvent, TankStoreScheduler } from './tank-store.ts';

const NOW = new Date('2026-12-28T09:00:00.000Z');

class MemoryStorage implements SaveStorage {
  readonly data: Record<string, string>;
  writeAttempts = 0;
  failReads = false;
  failWrites = false;

  constructor(initial: Record<string, string> = {}) {
    this.data = { ...initial };
  }

  getItem(key: string): string | null {
    if (this.failReads) {
      throw new Error('denied');
    }
    return this.data[key] ?? null;
  }

  setItem(key: string, value: string): void {
    this.writeAttempts += 1;
    if (this.failWrites) {
      throw new Error('quota');
    }
    this.data[key] = value;
  }

  storedSave(): SaveData | null {
    const raw = this.data[SAVE_STORAGE_KEY];
    return raw === undefined ? null : (JSON.parse(raw) as SaveData);
  }
}

class FakeScheduler implements TankStoreScheduler {
  callback: (() => void) | null = null;
  delayMs: number | null = null;
  clearedHandles: unknown[] = [];
  readonly #handle = { fakeTimer: true };

  setInterval(callback: () => void, delayMs: number): unknown {
    this.callback = callback;
    this.delayMs = delayMs;
    return this.#handle;
  }

  clearInterval(handle: unknown): void {
    this.clearedHandles.push(handle);
  }

  tick(): void {
    this.callback?.();
  }
}

function makeStore(
  storage: MemoryStorage,
  scheduler: FakeScheduler = new FakeScheduler(),
): { store: TankStore; scheduler: FakeScheduler } {
  let idCounter = 0;
  const store = new TankStore(storage, {
    now: () => NOW,
    generateId: () => `generated-${++idCounter}`,
    scheduler,
  });
  return { store, scheduler };
}

function validSave(overrides: Partial<SaveData> = {}): SaveData {
  return {
    version: CURRENT_SAVE_VERSION,
    coins: 120,
    pearls: 45,
    theme: 'night',
    muted: true,
    fish: [{ id: 'fish-1', species: 'clownfish', name: 'Nemo', size: 1.25, happiness: 80 }],
    decorations: [
      {
        id: 'dec-1',
        type: 'rock_cluster',
        position: { x: 0.5, y: 0, z: -0.8 },
        rotationY: 1.57,
        scale: 1.1,
      },
    ],
    decorInventory: {},
    lastSavedAt: NOW.toISOString(),
    ...overrides,
  };
}

function storageWith(save: SaveData): MemoryStorage {
  return new MemoryStorage({ [SAVE_STORAGE_KEY]: serializeSaveData(save, NOW) });
}

describe('createStarterSave', () => {
  it('seeds the two Phase 2 species at default size with default names', () => {
    let counter = 0;
    const starter = createStarterSave(NOW, () => `id-${++counter}`);
    expect(starter.fish.map((fish) => fish.species)).toEqual(['clownfish', 'neon-tetra']);
    expect(starter.fish.map((fish) => fish.name)).toEqual(['Clownfish', 'Neon Tetra']);
    expect(starter.fish.map((fish) => fish.size)).toEqual(
      FISH_DEFS.map((definition) => definition.defaultSize),
    );
    expect(starter.fish.map((fish) => fish.id)).toEqual(['id-1', 'id-2']);
    expect(starter.coins).toBe(0);
    expect(starter.pearls).toBe(0);
    expect(starter.theme).toBe('day');
    expect(starter.muted).toBe(false);
    expect(starter.decorations).toEqual([]);
  });
});

describe('TankStore load outcomes', () => {
  it('seeds and persists the starter tank when there is no save', () => {
    const storage = new MemoryStorage();
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('seeded');
    expect(store.canPersist).toBe(true);
    expect(store.isDirty).toBe(false);
    expect(store.getSave().fish).toHaveLength(2);
    // Persisted immediately, under the contract key, with the same ids.
    expect(storage.storedSave()?.fish).toEqual(store.getSave().fish);
    store.dispose();
  });

  it('reloads the seeded tank without re-seeding or duplicating fish', () => {
    const storage = new MemoryStorage();
    const first = makeStore(storage).store;
    const seededIds = first.getSave().fish.map((fish) => fish.id);
    const writesAfterSeed = storage.writeAttempts;
    first.dispose();

    const second = makeStore(storage).store;
    expect(second.loadOutcome).toBe('loaded');
    expect(second.getSave().fish.map((fish) => fish.id)).toEqual(seededIds);
    expect(second.getSave().fish).toHaveLength(2);
    // Loading a usable save must not write anything.
    expect(storage.writeAttempts).toBe(writesAfterSeed);
    second.dispose();
  });

  it('loads a usable save exactly (currency, theme, muted, fish)', () => {
    const storage = storageWith(validSave());
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('loaded');
    expect(store.canPersist).toBe(true);
    expect(store.isDirty).toBe(false);
    expect(storage.writeAttempts).toBe(0);
    expect(store.getSave()).toEqual(validSave());
    store.dispose();
  });

  it('does not seed over a usable save with an empty fish list', () => {
    const storage = storageWith(validSave({ coins: 3, fish: [] }));
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('loaded');
    expect(store.getSave().fish).toEqual([]);
    store.dispose();
  });

  it.each([
    ['invalid JSON', '{not json'],
    ['valid JSON, invalid shape', '{"version":1}'],
    ['empty string', ''],
  ])('falls back calmly on %s and never overwrites it on load', (_label, raw) => {
    const storage = new MemoryStorage({ [SAVE_STORAGE_KEY]: raw });
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('corrupt-fallback');
    expect(store.canPersist).toBe(false);
    // Fallback tank is playable in memory…
    expect(store.getSave().fish).toHaveLength(2);
    // …but the stored bytes are preserved untouched.
    expect(storage.data[SAVE_STORAGE_KEY]).toBe(raw);
    expect(storage.writeAttempts).toBe(0);
    expect(store.flush()).toBe(false);
    expect(storage.data[SAVE_STORAGE_KEY]).toBe(raw);
    store.dispose();
  });

  it('treats a throwing storage read as corrupt-fallback (preserved, blocked)', () => {
    const storage = new MemoryStorage();
    storage.failReads = true;
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('corrupt-fallback');
    expect(store.canPersist).toBe(false);
    expect(store.getSave().fish).toHaveLength(2);
    store.dispose();
  });

  it('distinguishes a future-version save and preserves it until explicit new play', () => {
    const futureRaw = serializeSaveData(validSave({ version: 999 }), NOW).replace(
      `"version":${CURRENT_SAVE_VERSION}`,
      '"version":999',
    );
    const storage = new MemoryStorage({ [SAVE_STORAGE_KEY]: futureRaw });
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('future-version-fallback');
    expect(store.canPersist).toBe(false);
    expect(store.getSave().fish).toHaveLength(2);
    expect(storage.data[SAVE_STORAGE_KEY]).toBe(futureRaw);

    // In-memory play continues; nothing reaches storage. (The fallback
    // starter tank starts in `day`, so muting is the visible change.)
    expect(store.addPearls(7)).toBe(true);
    expect(store.setTheme('day')).toBe(false);
    expect(store.setMuted(true)).toBe(true);
    expect(store.flush()).toBe(false);
    expect(storage.data[SAVE_STORAGE_KEY]).toBe(futureRaw);
    expect(storage.writeAttempts).toBe(0);

    // Explicit new play is the only write path — and it keeps the
    // tank the player sees (pearls/theme included).
    expect(store.beginNewPlay()).toBe(true);
    expect(store.canPersist).toBe(true);
    const written = storage.storedSave();
    expect(written?.version).toBe(CURRENT_SAVE_VERSION);
    expect(written?.pearls).toBe(7);
    expect(written?.theme).toBe('day');
    expect(written?.muted).toBe(true);
    expect(written?.fish).toEqual(store.getSave().fish);
    store.dispose();
  });

  it('beginNewPlay on a corrupt fallback persists the displayed tank', () => {
    const storage = new MemoryStorage({ [SAVE_STORAGE_KEY]: 'garbage{' });
    const { store } = makeStore(storage);
    expect(store.addCoins(10)).toBe(true);
    expect(storage.data[SAVE_STORAGE_KEY]).toBe('garbage{');
    expect(store.beginNewPlay()).toBe(true);
    expect(storage.storedSave()?.coins).toBe(10);
    expect(storage.storedSave()?.fish).toHaveLength(2);
    store.dispose();
  });
});

describe('TankStore auto-save', () => {
  it('saves immediately on currency collection and theme/muted changes', () => {
    const storage = storageWith(validSave({ theme: 'day', muted: false }));
    const { store } = makeStore(storage);
    const events: TankStoreEvent[] = [];
    store.subscribe((event) => events.push(event));

    expect(store.addCoins(5)).toBe(true);
    expect(storage.storedSave()?.coins).toBe(125);
    expect(store.isDirty).toBe(false);

    expect(store.addPearls(3)).toBe(true);
    expect(storage.storedSave()?.pearls).toBe(48);

    expect(store.setTheme('night')).toBe(true);
    expect(storage.storedSave()?.theme).toBe('night');

    expect(store.setMuted(true)).toBe(true);
    expect(storage.storedSave()?.muted).toBe(true);

    expect(events.map((event) => event.type)).toEqual(['changed', 'changed', 'changed', 'changed']);
    store.dispose();
  });

  it('is a calm no-op for unchanged or invalid mutations (no write, no event)', () => {
    const storage = storageWith(validSave());
    const { store } = makeStore(storage);
    const events: TankStoreEvent[] = [];
    store.subscribe((event) => events.push(event));

    expect(store.setTheme('night')).toBe(false); // already night
    expect(store.setMuted(true)).toBe(false); // already muted
    expect(store.addCoins(0)).toBe(false);
    expect(store.addCoins(-5)).toBe(false);
    expect(store.addPearls(1.5)).toBe(false);
    expect(store.addPearls(Number.NaN)).toBe(false);
    expect(store.addCoins(Number.POSITIVE_INFINITY)).toBe(false);

    expect(storage.writeAttempts).toBe(0);
    expect(events).toEqual([]);
    expect(store.getSave()).toEqual(validSave());
    store.dispose();
  });

  it('flushes periodically (~30 s) only when dirty', () => {
    const storage = storageWith(validSave());
    const { store, scheduler } = makeStore(storage);
    expect(scheduler.delayMs).toBe(AUTO_SAVE_INTERVAL_MS);
    expect(AUTO_SAVE_INTERVAL_MS).toBe(30_000);

    scheduler.tick();
    expect(storage.writeAttempts).toBe(0); // clean: no write

    storage.failWrites = true;
    expect(store.addCoins(1)).toBe(true); // applies in memory, write fails soft
    expect(store.isDirty).toBe(true);
    expect(storage.storedSave()?.coins).toBe(120);

    storage.failWrites = false;
    scheduler.tick();
    expect(store.isDirty).toBe(false);
    expect(storage.storedSave()?.coins).toBe(121);

    const writes = storage.writeAttempts;
    scheduler.tick();
    expect(storage.writeAttempts).toBe(writes); // clean again: no write
    store.dispose();
  });

  it('keeps a failed seeded write dirty and retries the same fish ids', () => {
    const storage = new MemoryStorage();
    storage.failWrites = true;
    const { store } = makeStore(storage);
    expect(store.loadOutcome).toBe('seeded');
    expect(store.isDirty).toBe(true);
    const seededIds = store.getSave().fish.map((fish) => fish.id);
    expect(storage.storedSave()).toBeNull();

    storage.failWrites = false;
    expect(store.flush()).toBe(true);
    expect(storage.storedSave()?.fish.map((fish) => fish.id)).toEqual(seededIds);
    store.dispose();
  });

  it('reports save failure via event without throwing', () => {
    const storage = storageWith(validSave());
    const { store } = makeStore(storage);
    const events: TankStoreEvent[] = [];
    store.subscribe((event) => events.push(event));
    storage.failWrites = true;
    expect(() => store.addPearls(2)).not.toThrow();
    expect(events.map((event) => event.type)).toEqual(['save-failed', 'changed']);
    expect(store.getSave().pearls).toBe(47);
    store.dispose();
  });

  it('can run without a periodic timer', () => {
    const storage = new MemoryStorage();
    const scheduler = new FakeScheduler();
    const store = new TankStore(storage, {
      now: () => NOW,
      scheduler,
      autoSaveIntervalMs: 0,
    });
    expect(scheduler.callback).toBeNull();
    store.dispose();
    expect(scheduler.clearedHandles).toEqual([]);
  });
});

describe('TankStore events, snapshots, and disposal', () => {
  it('hands out defensive copies (snapshot and event payloads)', () => {
    const storage = storageWith(validSave());
    const { store } = makeStore(storage);
    const snapshot = store.getSave();
    snapshot.coins = 999_999;
    snapshot.fish[0]!.name = 'Hacked';
    snapshot.fish.push({ id: 'x', species: 'guppy', name: 'X', size: 1, happiness: 1 });
    expect(store.getSave().coins).toBe(120);
    expect(store.getSave().fish).toHaveLength(1);
    expect(store.getSave().fish[0]?.name).toBe('Nemo');

    let changedSave: SaveData | null = null;
    store.subscribe((event) => {
      if (event.type === 'changed') {
        changedSave = event.save;
      }
    });
    store.addCoins(1);
    (changedSave as SaveData | null)?.fish.push({
      id: 'y',
      species: 'guppy',
      name: 'Y',
      size: 1,
      happiness: 1,
    });
    expect(store.getSave().fish).toHaveLength(1);
    store.dispose();
  });

  it('isolates throwing listeners and supports unsubscribe', () => {
    const storage = storageWith(validSave());
    const { store } = makeStore(storage);
    const seen: string[] = [];
    store.subscribe(() => {
      throw new Error('bad listener');
    });
    const unsubscribe = store.subscribe((event) => {
      if (event.type === 'changed') {
        seen.push(event.reason);
      }
    });

    expect(() => store.addCoins(1)).not.toThrow();
    expect(seen).toEqual(['coins']);
    expect(storage.storedSave()?.coins).toBe(121);

    unsubscribe();
    unsubscribe(); // idempotent
    store.addCoins(1);
    expect(seen).toEqual(['coins']);
    store.dispose();
  });

  it('dispose clears the timer/listeners and makes mutations inert', () => {
    const storage = storageWith(validSave());
    const { store, scheduler } = makeStore(storage);
    const events: TankStoreEvent[] = [];
    store.subscribe((event) => events.push(event));

    store.dispose();
    store.dispose(); // idempotent
    expect(store.isDisposed).toBe(true);
    expect(scheduler.clearedHandles).toHaveLength(1);

    expect(store.addCoins(5)).toBe(false);
    expect(store.flush()).toBe(false);
    expect(storage.writeAttempts).toBe(0);
    expect(events).toEqual([]);
    expect(store.getSave().coins).toBe(120);
  });
});
