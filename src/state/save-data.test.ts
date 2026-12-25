// Pure-logic tests for the save-data contract (issue #6). Storage is
// injected/faked; no DOM, no localStorage, no Three.js involved.
import { describe, expect, it } from 'vitest';

import type { SaveData } from '../types/save.ts';
import {
  CURRENT_SAVE_VERSION,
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
import type { SaveStorage } from './save-data.ts';

const NOW = new Date('2026-12-25T09:23:00.000Z');

function validSave(overrides: Partial<SaveData> = {}): SaveData {
  return {
    version: CURRENT_SAVE_VERSION,
    coins: 120,
    pearls: 45,
    theme: 'day',
    muted: false,
    fish: [
      { id: 'fish-1', species: 'clownfish', name: 'Nemo', size: 1.0, happiness: 100 },
    ],
    decorations: [
      {
        id: 'dec-1',
        type: 'rock_cluster',
        position: { x: 0.5, y: 0, z: -0.8 },
        rotationY: 1.57,
        scale: 1.1,
      },
    ],
    lastSavedAt: NOW.toISOString(),
    ...overrides,
  };
}

describe('createFreshSave', () => {
  it('creates an empty current-version tank', () => {
    const fresh = createFreshSave(NOW);
    expect(fresh.version).toBe(CURRENT_SAVE_VERSION);
    expect(fresh.coins).toBe(0);
    expect(fresh.pearls).toBe(0);
    expect(fresh.theme).toBe('day');
    expect(fresh.muted).toBe(false);
    expect(fresh.fish).toEqual([]);
    expect(fresh.decorations).toEqual([]);
    expect(fresh.lastSavedAt).toBe(NOW.toISOString());
  });
});

describe('validateSaveData', () => {
  it('accepts a valid save and strips unknown fields', () => {
    const result = validateSaveData({ ...validSave(), cheatExtra: true });
    expect(result).toEqual(validSave());
    expect(result).not.toHaveProperty('cheatExtra');
  });

  it('clamps happiness into the positive-only [0, 100] range', () => {
    const save = validSave({
      fish: [{ id: 'f', species: 'guppy', name: 'Pip', size: 1, happiness: 250 }],
    });
    expect(validateSaveData(save)?.fish[0]?.happiness).toBe(100);
  });

  it.each([
    ['null', null],
    ['a string', 'nope'],
    ['an array', []],
    ['missing version', { ...validSave(), version: undefined }],
    ['zero version', validSave({ version: 0 })],
    ['negative coins', validSave({ coins: -5 })],
    ['fractional pearls', validSave({ pearls: 1.5 })],
    ['NaN coins', validSave({ coins: Number.NaN })],
    ['bad theme', { ...validSave(), theme: 'sunset' }],
    ['non-boolean muted', { ...validSave(), muted: 'yes' }],
    ['fish not an array', { ...validSave(), fish: {} }],
    ['invalid lastSavedAt', validSave({ lastSavedAt: 'not-a-date' })],
    [
      'duplicate fish ids',
      validSave({
        fish: [
          { id: 'dup', species: 'guppy', name: 'A', size: 1, happiness: 10 },
          { id: 'dup', species: 'guppy', name: 'B', size: 1, happiness: 10 },
        ],
      }),
    ],
    [
      'empty fish id',
      validSave({ fish: [{ id: '', species: 'guppy', name: 'A', size: 1, happiness: 10 }] }),
    ],
    [
      'duplicate decoration ids',
      validSave({
        decorations: [
          { id: 'dup', type: 'rock', position: { x: 0, y: 0, z: 0 }, rotationY: 0, scale: 1 },
          { id: 'dup', type: 'rock', position: { x: 1, y: 0, z: 0 }, rotationY: 0, scale: 1 },
        ],
      }),
    ],
    [
      'non-finite decoration position',
      validSave({
        decorations: [
          {
            id: 'd',
            type: 'rock',
            position: { x: Number.POSITIVE_INFINITY, y: 0, z: 0 },
            rotationY: 0,
            scale: 1,
          },
        ],
      }),
    ],
    [
      'zero fish size',
      validSave({ fish: [{ id: 'f', species: 'guppy', name: 'A', size: 0, happiness: 10 }] }),
    ],
  ])('rejects %s', (_label, value) => {
    expect(validateSaveData(value)).toBeNull();
  });
});

describe('migrateSaveData', () => {
  it('passes a current-version save through validation', () => {
    expect(migrateSaveData(validSave())).toEqual(validSave());
  });

  it('rejects future-version saves instead of downgrading them', () => {
    expect(migrateSaveData(validSave({ version: CURRENT_SAVE_VERSION + 1 }))).toBeNull();
  });

  it('walks a registered migration chain step by step', () => {
    const v1 = { ...validSave({ version: 1 }), coins: 7 };
    const result = migrateSaveData(v1, {
      targetVersion: 3,
      migrations: {
        1: (save) => ({ ...(save as SaveData), version: 2 }),
        2: (save) => ({ ...(save as SaveData), version: 3, coins: 42 }),
      },
    });
    expect(result?.version).toBe(3);
    expect(result?.coins).toBe(42);
  });

  it('fails safe when a migration step is missing or throws', () => {
    const v1 = validSave({ version: 1 });
    expect(migrateSaveData(v1, { targetVersion: 2, migrations: {} })).toBeNull();
    expect(
      migrateSaveData(v1, {
        targetVersion: 2,
        migrations: {
          1: () => {
            throw new Error('boom');
          },
        },
      }),
    ).toBeNull();
  });
});

describe('parseSaveData (corrupt-save fallback)', () => {
  it('falls back to a fresh tank for null / invalid JSON / invalid saves', () => {
    for (const bad of [null, '{not json', '"just a string"', '{"version":1}', '{"version":999}']) {
      const parsed = parseSaveData(bad, NOW);
      expect(parsed).toEqual(createFreshSave(NOW));
    }
  });

  it('round-trips a serialised valid save', () => {
    const save = validSave();
    expect(parseSaveData(serializeSaveData(save, NOW), NOW)).toEqual({
      ...save,
      lastSavedAt: NOW.toISOString(),
    });
  });
});

describe('serializeSaveData', () => {
  it('stamps the current version and lastSavedAt', () => {
    const parsed = JSON.parse(serializeSaveData(validSave({ version: 999 }), NOW)) as SaveData;
    expect(parsed.version).toBe(CURRENT_SAVE_VERSION);
    expect(parsed.lastSavedAt).toBe(NOW.toISOString());
  });

  it('throws TypeError on an invalid save (programmer error)', () => {
    expect(() => serializeSaveData(validSave({ coins: -1 }), NOW)).toThrow(TypeError);
  });
});

describe('loadSaveData / saveToStorage', () => {
  function memoryStorage(initial: Record<string, string> = {}): SaveStorage & {
    data: Record<string, string>;
  } {
    const data = { ...initial };
    return {
      data,
      getItem: (key) => data[key] ?? null,
      setItem: (key, value) => {
        data[key] = value;
      },
    };
  }

  it('loads what saveToStorage wrote, under SAVE_STORAGE_KEY', () => {
    const storage = memoryStorage();
    expect(saveToStorage(storage, validSave(), NOW)).toBe(true);
    expect(storage.data[SAVE_STORAGE_KEY]).toBeTypeOf('string');
    expect(loadSaveData(storage, NOW).coins).toBe(120);
  });

  it('returns a fresh tank when storage throws or holds corrupt data', () => {
    const throwing: SaveStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => undefined,
    };
    expect(loadSaveData(throwing, NOW)).toEqual(createFreshSave(NOW));
    expect(loadSaveData(memoryStorage({ [SAVE_STORAGE_KEY]: 'garbage{' }), NOW)).toEqual(
      createFreshSave(NOW),
    );
  });

  it('reports write failure instead of throwing', () => {
    const full: SaveStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(saveToStorage(full, validSave(), NOW)).toBe(false);
    expect(saveToStorage(memoryStorage(), validSave({ coins: -1 }), NOW)).toBe(false);
  });
});

describe('generateSaveId', () => {
  it('generates unique non-empty ids', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateSaveId()));
    expect(ids.size).toBe(100);
    for (const id of ids) expect(id.length).toBeGreaterThan(0);
  });

  it('falls back when crypto.randomUUID is unavailable', () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const id = generateSaveId();
      expect(id.length).toBeGreaterThan(0);
      expect(generateSaveId()).not.toBe(id);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });
});
