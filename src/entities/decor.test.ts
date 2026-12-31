import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { TANK_FLOOR_Y } from '@/core/index.ts';
import { DECOR_DEFS } from '@/data/decor-catalog.ts';
import { DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE } from '@/systems/index.ts';

import {
  DecorEntity,
  DecorMeshFactory,
  createBlobShadowTexture,
  createDecorEntitiesFromSave,
} from './decor.ts';
import type { DecorReducedMotionQueryLike } from './decor.ts';

class FakeReducedMotionQuery implements DecorReducedMotionQueryLike {
  matches = false;
  #listeners = new Set<(event: { matches: boolean }) => void>();

  addEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.#listeners.add(listener);
  }

  removeEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.#listeners.delete(listener);
  }

  setMatches(matches: boolean): void {
    this.matches = matches;
    for (const listener of this.#listeners) {
      listener({ matches });
    }
  }

  get listenerCount(): number {
    return this.#listeners.size;
  }
}

function decorDef(id: string) {
  const definition = DECOR_DEFS.find((candidate) => candidate.id === id);
  if (!definition) {
    throw new Error(`missing decor def ${id}`);
  }
  return definition;
}

/** Drive a decor through `count` render-loop-sized frames (dt = 0.05). */
function driveFrames(decor: DecorEntity, count: number): void {
  for (let index = 0; index < count; index += 1) {
    decor.update(0.05);
  }
}

function swayPivot(decor: DecorEntity): THREE.Group {
  return decor.object.getObjectByName('decor-sway-pivot') as THREE.Group;
}

describe('decor catalog', () => {
  it('has the initial five stable items covering all three layers', () => {
    expect(DECOR_DEFS.map((definition) => definition.id)).toEqual([
      'pebble-cluster',
      'moss-rock',
      'driftwood',
      'grass-tuft',
      'stem-plant',
    ]);
    const layers = new Set(DECOR_DEFS.map((definition) => definition.layer));
    expect(layers).toEqual(new Set(['foreground', 'midground', 'background']));
    expect(decorDef('pebble-cluster').layer).toBe('foreground');
    expect(decorDef('pebble-cluster').meshStyle).toBe('pebble');
    expect(decorDef('moss-rock').layer).toBe('midground');
    expect(decorDef('moss-rock').meshStyle).toBe('rock');
    expect(decorDef('driftwood').layer).toBe('midground');
    expect(decorDef('grass-tuft').layer).toBe('foreground');
    expect(decorDef('stem-plant').layer).toBe('background');
    expect(DECOR_DEFS.filter((definition) => definition.sway).map((d) => d.id)).toEqual([
      'grass-tuft',
      'stem-plant',
    ]);
    for (const definition of DECOR_DEFS) {
      expect(definition.priceCoins).toBeGreaterThan(0);
      expect(definition.collisionRadius).toBeGreaterThan(0);
      expect(definition.defaultScale).toBeGreaterThan(0);
      expect(definition.height).toBeGreaterThan(0);
    }
  });
});

describe('decor mesh factory and entities', () => {
  it('builds two rocks sharing resources and releases only after the final dispose', () => {
    const factory = new DecorMeshFactory();
    const first = new DecorEntity(decorDef('moss-rock'), factory, {
      position: { x: -1, y: 3, z: 0 },
    });
    const second = new DecorEntity(decorDef('moss-rock'), factory, {
      position: { x: 1, y: 0, z: 0 },
    });
    const geometry = (first.object.getObjectByName('decor-rock-0') as THREE.Mesh).geometry;
    const material = (first.object.getObjectByName('decor-rock-0') as THREE.Mesh)
      .material as THREE.Material;
    expect((second.object.getObjectByName('decor-rock-0') as THREE.Mesh).geometry).toBe(geometry);
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    first.dispose();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();

    second.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
    second.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
  });

  it('grounds every item with a blob shadow and never floats', () => {
    for (const definition of DECOR_DEFS) {
      const decor = new DecorEntity(definition, new DecorMeshFactory(), {
        position: { x: 0.5, y: 5, z: -0.5 },
      });
      expect(decor.object.position.y).toBe(TANK_FLOOR_Y);
      const shadow = decor.object.getObjectByName('decor-blob-shadow') as THREE.Mesh;
      expect(shadow).toBeInstanceOf(THREE.Mesh);
      expect(shadow.geometry).toBeInstanceOf(THREE.CircleGeometry);
      expect(shadow.position.y).toBeGreaterThan(0);
      decor.dispose();
    }
  });

  it('rests the driftwood log on the floor instead of floating', () => {
    const decor = new DecorEntity(decorDef('driftwood'), new DecorMeshFactory());
    const log = decor.object.getObjectByName('decor-driftwood-main') as THREE.Mesh;
    // Unit cylinder radius 1 scaled to 0.2: bottom must touch the floor
    // (within a slight sand embed), never hover above it.
    expect(log.position.y - 0.2).toBeLessThanOrEqual(0.01);
    expect(log.position.y - 0.2).toBeGreaterThan(-0.1);
    decor.dispose();
  });

  it('falls back to defaultScale for invalid scales and applies valid ones', () => {
    const definition = decorDef('driftwood');
    for (const scale of [Number.NaN, 0, -1, Number.POSITIVE_INFINITY]) {
      const decor = new DecorEntity(definition, new DecorMeshFactory(), { scale });
      expect(decor.scale).toBe(definition.defaultScale);
      expect(decor.object.scale.x).toBe(definition.defaultScale);
      decor.dispose();
    }
    const scaled = new DecorEntity(definition, new DecorMeshFactory(), { scale: 1.5 });
    expect(scaled.scale).toBe(1.5);
    scaled.dispose();
  });

  it('sways plants on a floor pivot with a per-instance phase', () => {
    const definition = decorDef('stem-plant');
    const first = new DecorEntity(definition, new DecorMeshFactory(), { swayPhaseRadians: 0 });
    const second = new DecorEntity(definition, new DecorMeshFactory(), {
      swayPhaseRadians: Math.PI,
    });
    expect(first.isSwaying).toBe(true);
    driveFrames(first, 10);
    driveFrames(second, 10);
    expect(Math.abs(first.currentSwayAngle)).toBeGreaterThan(0.001);
    expect(second.currentSwayAngle).toBeCloseTo(-first.currentSwayAngle);
    expect(swayPivot(first).rotation.z).toBeCloseTo(first.currentSwayAngle);
    first.dispose();
    second.dispose();
  });

  it('never sways static items', () => {
    const decor = new DecorEntity(decorDef('pebble-cluster'), new DecorMeshFactory());
    expect(decor.isSwaying).toBe(false);
    expect(decor.object.getObjectByName('decor-sway-pivot')).toBeUndefined();
    driveFrames(decor, 20);
    expect(decor.currentSwayAngle).toBe(0);
    decor.dispose();
  });

  it('dampens sway under reduced motion and follows live query changes', () => {
    const definition = decorDef('grass-tuft');
    const query = new FakeReducedMotionQuery();
    const decor = new DecorEntity(definition, new DecorMeshFactory(), {
      reducedMotionQuery: query,
    });
    let maxNormal = 0;
    for (let index = 0; index < 60; index += 1) {
      decor.update(0.05);
      maxNormal = Math.max(maxNormal, Math.abs(decor.currentSwayAngle));
    }
    query.setMatches(true);
    let maxReduced = 0;
    for (let index = 0; index < 60; index += 1) {
      decor.update(0.05);
      maxReduced = Math.max(maxReduced, Math.abs(decor.currentSwayAngle));
    }
    expect(maxNormal).toBeGreaterThan(0.1);
    expect(maxReduced).toBeGreaterThan(0);
    expect(maxReduced).toBeLessThanOrEqual(
      (definition.sway?.amplitudeRadians ?? 0) * DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE +
        Number.EPSILON,
    );
    expect(query.listenerCount).toBe(1);
    decor.dispose();
    expect(query.listenerCount).toBe(0);
  });

  it('makes update a no-op after dispose', () => {
    const decor = new DecorEntity(decorDef('grass-tuft'), new DecorMeshFactory());
    driveFrames(decor, 5);
    const angle = decor.currentSwayAngle;
    decor.dispose();
    driveFrames(decor, 10);
    expect(decor.currentSwayAngle).toBe(angle);
    expect(decor.isDisposed).toBe(true);
  });

  it('creates a radial blob texture opaque at the centre and clear at the corners', () => {
    const texture = createBlobShadowTexture();
    const data = texture.image.data as Uint8Array;
    const size = texture.image.width;
    const centre = (Math.floor(size / 2) * size + Math.floor(size / 2)) * 4;
    expect(data[centre + 3]).toBeGreaterThan(200);
    expect(data[3]).toBe(0);
    texture.dispose();
  });
});

describe('spawning decor from save', () => {
  const savedRock = {
    id: 'dec_01',
    type: 'moss-rock',
    position: { x: 1.5, y: 4, z: -2 },
    rotationY: 1.57,
    scale: 1.2,
  };

  it('spawns placed decor in saved order with floor-pinned positions', () => {
    const { decorations, skippedTypes } = createDecorEntitiesFromSave([savedRock]);
    expect(skippedTypes).toEqual([]);
    expect(decorations).toHaveLength(1);
    const decor = decorations[0];
    expect(decor.id).toBe('dec_01');
    expect(decor.definition.id).toBe('moss-rock');
    expect(decor.scale).toBe(1.2);
    expect(decor.object.position.x).toBe(1.5);
    expect(decor.object.position.y).toBe(TANK_FLOOR_Y);
    expect(decor.object.position.z).toBe(-2);
    expect(decor.object.rotation.y).toBeCloseTo(1.57);
    decor.dispose();
  });

  it('skips unknown types for spawning without touching the saved records', () => {
    const unknown = { ...savedRock, id: 'dec_02', type: 'castle' };
    const saved = [unknown, savedRock];
    const { decorations, skippedTypes } = createDecorEntitiesFromSave(saved);
    expect(skippedTypes).toEqual(['castle']);
    expect(decorations.map((decor) => decor.id)).toEqual(['dec_01']);
    expect(saved).toHaveLength(2);
    expect(saved[0].type).toBe('castle');
    for (const decor of decorations) {
      decor.dispose();
    }
  });

  it('falls back to defaultScale and the floor origin for invalid saved values', () => {
    const broken = {
      id: 'dec_03',
      type: 'stem-plant',
      position: { x: Number.NaN, y: 9, z: Number.POSITIVE_INFINITY },
      rotationY: Number.NaN,
      scale: -2,
    };
    const { decorations } = createDecorEntitiesFromSave([broken]);
    expect(decorations).toHaveLength(1);
    expect(decorations[0].scale).toBe(decorDef('stem-plant').defaultScale);
    expect(decorations[0].object.position.y).toBe(TANK_FLOOR_Y);
    expect(decorations[0].object.position.x).toBe(0);
    expect(decorations[0].object.position.z).toBe(0);
    expect(decorations[0].object.rotation.y).toBe(0);
    decorations[0].dispose();
  });

  it('gives saved plants distinct sway phases so they do not move in lockstep', () => {
    const first = { ...savedRock, id: 'dec_04', type: 'grass-tuft' };
    const second = { ...savedRock, id: 'dec_05', type: 'stem-plant' };
    const { decorations } = createDecorEntitiesFromSave([first, second]);
    expect(decorations).toHaveLength(2);
    driveFrames(decorations[0], 10);
    driveFrames(decorations[1], 10);
    expect(decorations[0].currentSwayAngle).not.toBeCloseTo(decorations[1].currentSwayAngle);
    for (const decor of decorations) {
      decor.dispose();
    }
  });
});
