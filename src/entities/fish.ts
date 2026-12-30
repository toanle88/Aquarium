import * as THREE from 'three';

import { clampDeltaSeconds } from '@/core/render-loop.ts';
import { FISH_DEFS, PROTOTYPE_FISH_DEFS } from '@/data/fish-catalog.ts';
import {
  advanceFishHunger,
  createFishHungerState,
  createFishSteeringState,
  fishHungerSpeedScale,
  fishSleepingActivityScale,
  getFishMovementBounds,
  resetFishHunger,
  updateFishSteering,
  fishMotionSpeedScale,
  fishWagAngle,
} from '@/systems/index.ts';
import type { Entity } from '@/core/index.ts';
import type {
  FeedingFishState,
  FeedingPelletState,
  FishHungerState,
  FishMovementBounds,
  FishSteeringState,
} from '@/systems/index.ts';
import type { FishDef, FishMeshStyle, SavedFish } from '@/types/index.ts';

interface FishGeometrySet {
  body: THREE.SphereGeometry;
  tail: THREE.ConeGeometry;
  eye: THREE.SphereGeometry;
  pupil: THREE.SphereGeometry;
  references: number;
}

interface FishMaterialSet {
  body: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  eye: THREE.MeshStandardMaterial;
  pupil: THREE.MeshStandardMaterial;
  references: number;
}

export interface FishMeshHandle {
  readonly object: THREE.Group;
  readonly body: THREE.Mesh;
  readonly tail: THREE.Mesh;
  release(): void;
}

/** Structural `matchMedia('(prefers-reduced-motion: reduce)')` surface. */
export interface FishReducedMotionQueryLike {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
}

export interface FishEntityOptions {
  id?: string;
  /** Overall scale applied to the mesh and movement bounds. Defaults
   *  to `FishDef.defaultSize`; non-positive/non-finite values fall back
   *  to it so a malformed saved size can never break the tank. */
  size?: number;
  /** Player-facing name carried from the save record (nicknames are
   *  Phase 5 UI; the entity only preserves the value). */
  displayName?: string;
  reducedMotionQuery?: FishReducedMotionQueryLike;
  initialReducedMotion?: boolean;
}

export interface FishSpawnPosition {
  x: number;
  y: number;
  z: number;
}

const HUNGER_INDICATOR_TEXTURE_SIZE = 64;
/** Local height (fish units) of the indicator above the fish centre. */
const HUNGER_INDICATOR_HEIGHT = 1.15;
/** Gentle normal-motion bob; zero under `prefers-reduced-motion` (#39). */
const HUNGER_INDICATOR_BOB_AMPLITUDE = 0.07;
const HUNGER_INDICATOR_BOB_FREQUENCY_HZ = 0.6;

/** Local height (fish units) of the Zzz indicator above the fish centre. */
const SLEEP_INDICATOR_HEIGHT = 1.55;
/** Gentle normal-motion bob; zero under `prefers-reduced-motion` (#39). */
const SLEEP_INDICATOR_BOB_AMPLITUDE = 0.07;
const SLEEP_INDICATOR_BOB_FREQUENCY_HZ = 0.4;

/**
 * Procedural food-bubble texture as RGBA pixel data (no DOM canvas or
 * asset load, like the sand/caustics textures): a white thought bubble
 * holding one orange food pellet. Created once per fish at spawn.
 */
export function createFoodBubbleTexture(): THREE.DataTexture {
  const size = HUNGER_INDICATOR_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  const insideCircle = (x: number, y: number, cx: number, cy: number, radius: number): boolean =>
    (x - cx) * (x - cx) + (y - cy) * (y - cy) <= radius * radius;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      // Bubble body, a small trail toward the fish, then the pellet last
      // so it stays readable on top of the bubble fill.
      const inBubble =
        insideCircle(x, y, 33, 28, 24) ||
        insideCircle(x, y, 20, 52, 5) ||
        insideCircle(x, y, 27, 59, 3);
      if (!inBubble) {
        continue;
      }
      data[offset] = 255;
      data[offset + 1] = 255;
      data[offset + 2] = 255;
      data[offset + 3] = 238;
      if (insideCircle(x, y, 33, 31, 11)) {
        // Pellet colour matches the pooled feed pellets (0xf4c36a).
        data[offset] = 244;
        data[offset + 1] = 195;
        data[offset + 2] = 106;
        data[offset + 3] = 255;
      }
      if (insideCircle(x, y, 29, 27, 3)) {
        data[offset] = 255;
        data[offset + 1] = 232;
        data[offset + 2] = 180;
        data[offset + 3] = 255;
      }
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural "Zzz" texture as RGBA pixel data (no DOM canvas or asset
 * load, like the food-bubble texture): three Z glyphs growing diagonally
 * upward, drawn with bar/diagonal fills so the letters read at sprite
 * size. Created once per fish at spawn.
 */
export function createSleepZzzTexture(): THREE.DataTexture {
  const size = HUNGER_INDICATOR_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  const drawRect = (x0: number, y0: number, width: number, height: number): void => {
    for (let y = y0; y < y0 + height; y += 1) {
      for (let x = x0; x < x0 + width; x += 1) {
        const offset = (y * size + x) * 4;
        data[offset] = 214;
        data[offset + 1] = 228;
        data[offset + 2] = 255;
        data[offset + 3] = 255;
      }
    }
  };
  const drawZ = (
    x0: number,
    y0: number,
    width: number,
    height: number,
    thickness: number,
  ): void => {
    drawRect(x0, y0 + height - thickness, width, thickness);
    drawRect(x0, y0, width, thickness);
    for (let step = 0; step <= height - thickness; step += 1) {
      const x = x0 + width - 1 - Math.round((step / Math.max(height - thickness, 1)) * (width - 1));
      drawRect(x, y0 + step, thickness, thickness);
    }
  };
  drawZ(8, 10, 10, 10, 2);
  drawZ(24, 24, 14, 14, 3);
  drawZ(40, 38, 18, 18, 3);
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createGeometrySet(): FishGeometrySet {
  return {
    body: new THREE.SphereGeometry(1, 16, 10),
    tail: new THREE.ConeGeometry(0.48, 1, 8),
    eye: new THREE.SphereGeometry(0.24, 12, 8),
    pupil: new THREE.SphereGeometry(0.11, 10, 6),
    references: 0,
  };
}

function disposeGeometrySet(geometry: FishGeometrySet): void {
  geometry.body.dispose();
  geometry.tail.dispose();
  geometry.eye.dispose();
  geometry.pupil.dispose();
}

function createMaterialSet(definition: FishDef): FishMaterialSet {
  return {
    body: new THREE.MeshStandardMaterial({ color: definition.bodyColor, roughness: 0.75 }),
    accent: new THREE.MeshStandardMaterial({ color: definition.accentColor, roughness: 0.7 }),
    eye: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
    pupil: new THREE.MeshStandardMaterial({ color: 0x172b35, roughness: 0.35 }),
    references: 0,
  };
}

function disposeMaterialSet(material: FishMaterialSet): void {
  material.body.dispose();
  material.accent.dispose();
  material.eye.dispose();
  material.pupil.dispose();
}

function materialKey(definition: FishDef): string {
  return `${definition.bodyColor}:${definition.accentColor}`;
}

/**
 * Builds procedural fish meshes and owns their shared GPU resources. Handles
 * keep references until their owning FishEntity is disposed, so a shared
 * geometry/material is released only after its final live fish is gone.
 */
export class FishMeshFactory {
  readonly #geometries = new Map<FishMeshStyle, FishGeometrySet>();
  readonly #materials = new Map<string, FishMaterialSet>();

  create(definition: FishDef, scale: number = definition.defaultSize): FishMeshHandle {
    const geometry = this.#geometries.get(definition.meshStyle) ?? createGeometrySet();
    this.#geometries.set(definition.meshStyle, geometry);
    geometry.references += 1;

    const key = materialKey(definition);
    const materials = this.#materials.get(key) ?? createMaterialSet(definition);
    this.#materials.set(key, materials);
    materials.references += 1;

    const object = new THREE.Group();
    object.name = `fish-${definition.id}`;

    const body = new THREE.Mesh(geometry.body, materials.body);
    body.name = 'fish-body';
    if (definition.meshStyle === 'round') {
      body.scale.set(0.95, 0.7, 0.58);
    } else {
      body.scale.set(1.2, 0.52, 0.42);
    }
    object.add(body);

    const tail = new THREE.Mesh(geometry.tail, materials.accent);
    tail.name = 'fish-tail';
    tail.rotation.z = -Math.PI / 2;
    tail.position.x = definition.meshStyle === 'round' ? -0.88 : -1.08;
    object.add(tail);

    const eyePositions = [
      new THREE.Vector3(0.42, 0.25, 0.36),
      new THREE.Vector3(0.42, 0.25, -0.36),
    ];
    for (const [index, position] of eyePositions.entries()) {
      const eye = new THREE.Mesh(geometry.eye, materials.eye);
      eye.name = `fish-eye-${index}`;
      eye.position.copy(position);
      object.add(eye);

      const pupil = new THREE.Mesh(geometry.pupil, materials.pupil);
      pupil.name = `fish-pupil-${index}`;
      pupil.position.set(position.x + 0.18, position.y + 0.01, position.z);
      object.add(pupil);
    }

    object.scale.setScalar(scale);
    let released = false;
    return {
      object,
      body,
      tail,
      release: (): void => {
        if (released) {
          return;
        }
        released = true;
        geometry.references -= 1;
        if (geometry.references === 0) {
          this.#geometries.delete(definition.meshStyle);
          disposeGeometrySet(geometry);
        }
        materials.references -= 1;
        if (materials.references === 0) {
          this.#materials.delete(key);
          disposeMaterialSet(materials);
        }
      },
    };
  }

  /** Release unused caches if a composition root abandons a factory. */
  dispose(): void {
    for (const geometry of this.#geometries.values()) {
      if (geometry.references === 0) {
        disposeGeometrySet(geometry);
      }
    }
    for (const materials of this.#materials.values()) {
      if (materials.references === 0) {
        disposeMaterialSet(materials);
      }
    }
  }
}

/** A live fish instance backed by one static `FishDef`. */
export class FishEntity implements Entity {
  readonly object: THREE.Group;
  readonly definition: FishDef;
  readonly id: string;
  /** Display name carried from the save (or the def default). */
  readonly displayName: string;
  /** Overall scale actually applied (saved size, or the def default). */
  readonly size: number;
  #disposed = false;
  readonly #mesh: FishMeshHandle;
  readonly #bounds: FishMovementBounds;
  readonly #steeringState: FishSteeringState;
  readonly #random: () => number;
  readonly #reducedMotionQuery: FishReducedMotionQueryLike | undefined;
  #reducedMotion: boolean;
  #wagTimeSeconds = 0;
  readonly #heading = new THREE.Vector3();
  readonly #forward = new THREE.Vector3(1, 0, 0);
  readonly #targetQuaternion = new THREE.Quaternion();
  readonly #feedingState: FeedingFishState;
  #feedingPellet: FeedingPelletState | null = null;
  #sleeping = false;
  #fedCount = 0;
  readonly #hungerState: FishHungerState = createFishHungerState();
  readonly #hungerIndicatorTexture: THREE.DataTexture;
  readonly #hungerIndicatorMaterial: THREE.SpriteMaterial;
  readonly #hungerIndicator: THREE.Sprite;
  readonly #sleepIndicatorTexture: THREE.DataTexture;
  readonly #sleepIndicatorMaterial: THREE.SpriteMaterial;
  readonly #sleepIndicator: THREE.Sprite;
  readonly #indicatorOffset = new THREE.Vector3();
  readonly #inverseHeading = new THREE.Quaternion();

  constructor(
    definition: FishDef,
    factory: FishMeshFactory = new FishMeshFactory(),
    spawnPosition: FishSpawnPosition = { x: 0, y: 2, z: 0 },
    random: () => number = Math.random,
    options: FishEntityOptions = {},
  ) {
    this.definition = definition;
    this.id = options.id ?? definition.id;
    this.size =
      options.size !== undefined && Number.isFinite(options.size) && options.size > 0
        ? options.size
        : definition.defaultSize;
    this.displayName = options.displayName ?? definition.displayName;
    this.#mesh = factory.create(definition, this.size);
    this.object = this.#mesh.object;
    this.object.position.set(spawnPosition.x, spawnPosition.y, spawnPosition.z);
    this.#bounds = getFishMovementBounds({
      x: definition.swim.bodyExtent.x * this.size,
      y: definition.swim.bodyExtent.y * this.size,
      z: definition.swim.bodyExtent.z * this.size,
    });
    this.#random = random;
    this.#feedingState = {
      id: this.id,
      x: spawnPosition.x,
      y: spawnPosition.y,
      z: spawnPosition.z,
    };
    this.#reducedMotion =
      options.reducedMotionQuery?.matches ?? options.initialReducedMotion ?? false;
    this.#reducedMotionQuery = options.reducedMotionQuery;
    this.#steeringState = createFishSteeringState(
      this.object.position.x,
      this.object.position.y,
      this.object.position.z,
      this.#bounds,
      this.#random,
    );
    this.#reducedMotionQuery?.addEventListener('change', this.#handleReducedMotionChange);
    // One pooled indicator per fish: built once here, shown/hidden by the
    // hunger state, and disposed with the fish. It is in-world only —
    // entities never render DOM UI.
    this.#hungerIndicatorTexture = createFoodBubbleTexture();
    this.#hungerIndicatorMaterial = new THREE.SpriteMaterial({
      map: this.#hungerIndicatorTexture,
      transparent: true,
      depthWrite: false,
    });
    this.#hungerIndicator = new THREE.Sprite(this.#hungerIndicatorMaterial);
    this.#hungerIndicator.name = 'fish-hunger-indicator';
    this.#hungerIndicator.scale.set(0.85, 0.85, 1);
    this.#hungerIndicator.position.set(0, HUNGER_INDICATOR_HEIGHT, 0);
    this.#hungerIndicator.visible = false;
    this.object.add(this.#hungerIndicator);
    // One pooled Zzz indicator per fish, stacked above the hunger cue:
    // built once here, shown/hidden by the sleeping state (#42), and
    // disposed with the fish. In-world only — never DOM UI.
    this.#sleepIndicatorTexture = createSleepZzzTexture();
    this.#sleepIndicatorMaterial = new THREE.SpriteMaterial({
      map: this.#sleepIndicatorTexture,
      transparent: true,
      depthWrite: false,
    });
    this.#sleepIndicator = new THREE.Sprite(this.#sleepIndicatorMaterial);
    this.#sleepIndicator.name = 'fish-sleep-indicator';
    this.#sleepIndicator.scale.set(0.95, 0.95, 1);
    this.#sleepIndicator.position.set(0, SLEEP_INDICATOR_HEIGHT, 0);
    this.#sleepIndicator.visible = false;
    this.object.add(this.#sleepIndicator);
  }

  readonly #handleReducedMotionChange = (event: { matches: boolean }): void => {
    this.#reducedMotion = event.matches;
  };

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get isReducedMotion(): boolean {
    return this.#reducedMotion;
  }

  get feedingState(): FeedingFishState {
    return this.#feedingState;
  }

  get feedingPellet(): FeedingPelletState | null {
    return this.#feedingPellet;
  }

  get isSleeping(): boolean {
    return this.#sleeping;
  }

  get hasHungerCue(): boolean {
    return this.#hungerState.hasHungerCue;
  }

  /** Seconds since this fish last ate (in-memory prototype timer, #41). */
  get hungerSecondsSinceFed(): number {
    return this.#hungerState.secondsSinceFed;
  }

  get fedCount(): number {
    return this.#fedCount;
  }

  /**
   * Put a fish to sleep (calm drifting + Zzz, #42) or wake it, restoring
   * normal activity factors. The Day/Night toggle drives this from the
   * persisted theme (#59); sleeping is never a penalty.
   */
  setSleeping(sleeping: boolean): void {
    if (!this.#disposed) {
      this.#sleeping = sleeping;
      this.#sleepIndicator.visible = sleeping;
    }
  }

  /** Assign one exclusively claimed pellet and wake the fish for feeding. */
  setFeedingPellet(pellet: FeedingPelletState | null): void {
    if (this.#disposed) {
      return;
    }
    this.#feedingPellet = pellet;
    if (pellet !== null) {
      this.#sleeping = false;
      this.#sleepIndicator.visible = false;
    }
  }

  /** Complete a positive feeding event and clear the active target. */
  completeFeeding(): void {
    if (this.#disposed) {
      return;
    }
    this.#feedingPellet = null;
    this.#sleeping = false;
    this.#sleepIndicator.visible = false;
    resetFishHunger(this.#hungerState);
    this.#hungerIndicator.visible = false;
    this.#fedCount += 1;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed) {
      return;
    }

    const step = clampDeltaSeconds(deltaSeconds);
    advanceFishHunger(this.#hungerState, step);
    const seekingFood = this.#feedingPellet?.active ?? false;
    const sleepScale = fishSleepingActivityScale(this.#sleeping, seekingFood);
    updateFishSteering(
      this.#steeringState,
      step,
      this.#bounds,
      this.definition.swim,
      undefined,
      this.#random,
      fishMotionSpeedScale(this.#reducedMotion) *
        fishHungerSpeedScale(this.#hungerState, seekingFood) *
        sleepScale,
      this.#feedingPellet?.active ? this.#feedingPellet : undefined,
    );
    this.object.position.set(this.#steeringState.x, this.#steeringState.y, this.#steeringState.z);
    this.#feedingState.x = this.#steeringState.x;
    this.#feedingState.y = this.#steeringState.y;
    this.#feedingState.z = this.#steeringState.z;

    const speedSquared =
      this.#steeringState.velocityX * this.#steeringState.velocityX +
      this.#steeringState.velocityY * this.#steeringState.velocityY +
      this.#steeringState.velocityZ * this.#steeringState.velocityZ;
    if (speedSquared > 0.000001) {
      this.#heading.set(
        this.#steeringState.velocityX,
        this.#steeringState.velocityY,
        this.#steeringState.velocityZ,
      );
      this.#heading.normalize();
      this.#targetQuaternion.setFromUnitVectors(this.#forward, this.#heading);
      this.object.quaternion.rotateTowards(
        this.#targetQuaternion,
        this.definition.swim.maxTurnRate * clampDeltaSeconds(deltaSeconds),
      );
    }

    this.#wagTimeSeconds += step;
    const speed = Math.sqrt(speedSquared);
    const wag = fishWagAngle(
      this.#wagTimeSeconds,
      speed,
      this.definition.swim.maxSpeed,
      this.#reducedMotion,
      sleepScale,
    );
    this.#mesh.tail.rotation.y = wag;
    this.#mesh.body.rotation.y = wag * 0.14;

    this.#updateHungerIndicator();
    this.#updateSleepIndicator();
  }

  /**
   * Keep the pooled food-bubble sprite above the fish in world space:
   * the local offset counter-rotates the fish heading each frame, and
   * the gentle bob is removed under reduced motion (#39 policy).
   */
  readonly #updateHungerIndicator = (): void => {
    this.#hungerIndicator.visible = this.#hungerState.hasHungerCue;
    if (!this.#hungerIndicator.visible) {
      return;
    }
    const bob = this.#reducedMotion
      ? 0
      : Math.sin(this.#wagTimeSeconds * HUNGER_INDICATOR_BOB_FREQUENCY_HZ * Math.PI * 2) *
        HUNGER_INDICATOR_BOB_AMPLITUDE;
    this.#indicatorOffset.set(0, HUNGER_INDICATOR_HEIGHT + bob, 0);
    this.#inverseHeading.copy(this.object.quaternion).invert();
    this.#indicatorOffset.applyQuaternion(this.#inverseHeading);
    this.#hungerIndicator.position.copy(this.#indicatorOffset);
  };

  /**
   * Keep the pooled Zzz sprite above the fish in world space, stacked
   * above the hunger cue; the gentle bob is removed under reduced
   * motion (#39 policy) while the indicator still shows statically.
   */
  readonly #updateSleepIndicator = (): void => {
    this.#sleepIndicator.visible = this.#sleeping;
    if (!this.#sleepIndicator.visible) {
      return;
    }
    const bob = this.#reducedMotion
      ? 0
      : Math.sin(this.#wagTimeSeconds * SLEEP_INDICATOR_BOB_FREQUENCY_HZ * Math.PI * 2) *
        SLEEP_INDICATOR_BOB_AMPLITUDE;
    this.#indicatorOffset.set(0, SLEEP_INDICATOR_HEIGHT + bob, 0);
    this.#inverseHeading.copy(this.object.quaternion).invert();
    this.#indicatorOffset.applyQuaternion(this.#inverseHeading);
    this.#sleepIndicator.position.copy(this.#indicatorOffset);
  };

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
    this.#hungerIndicator.removeFromParent();
    this.#hungerIndicatorMaterial.dispose();
    this.#hungerIndicatorTexture.dispose();
    this.#sleepIndicator.removeFromParent();
    this.#sleepIndicatorMaterial.dispose();
    this.#sleepIndicatorTexture.dispose();
    this.#mesh.release();
    this.object.parent?.remove(this.object);
  }
}

/** Build the two code-spawned prototype fish required by issue #37. */
export function createPrototypeFish(reducedMotionQuery?: FishReducedMotionQueryLike): FishEntity[] {
  if (PROTOTYPE_FISH_DEFS.length !== 2) {
    throw new Error('The prototype tank requires exactly two fish definitions.');
  }
  const factory = new FishMeshFactory();
  const spawnPositions: readonly FishSpawnPosition[] = [
    { x: -2, y: 2.6, z: 0.5 },
    { x: 2, y: 3.5, z: -0.5 },
  ];
  return PROTOTYPE_FISH_DEFS.map(
    (definition, index) =>
      new FishEntity(definition, factory, spawnPositions[index], Math.random, {
        reducedMotionQuery,
      }),
  );
}

export const PROTOTYPE_FISH_COUNT = 2;

/**
 * Deterministic spawn slots for save-loaded fish (issue #56). The
 * first two mirror the Phase 2 prototype spawns; further fish cycle
 * through the remaining slots so a larger saved tank still spreads
 * out instead of stacking every fish on one point. `SavedFish`
 * carries no position, so respawning at a slot on every load is the
 * recorded v1 behaviour — persisting positions would need a v2
 * migration (see docs/specs/fish-behavior.md).
 */
const SAVED_FISH_SPAWN_SLOTS: readonly FishSpawnPosition[] = [
  { x: -2, y: 2.6, z: 0.5 },
  { x: 2, y: 3.5, z: -0.5 },
  { x: -1, y: 3.8, z: -0.5 },
  { x: 1.5, y: 2.2, z: 0.8 },
];

/** Spawn slot for the `index`-th spawned fish (wraps; negatives wrap too). */
export function getSavedFishSpawnPosition(index: number): FishSpawnPosition {
  const count = SAVED_FISH_SPAWN_SLOTS.length;
  const normalized = ((Math.floor(index) % count) + count) % count;
  const slot = SAVED_FISH_SPAWN_SLOTS[normalized] ?? SAVED_FISH_SPAWN_SLOTS[0];
  return { ...slot };
}

/** Outcome of mapping saved fish to live entities. */
export interface CreateFishEntitiesFromSaveResult {
  /** Live fish, in saved order, sharing one mesh factory. */
  fish: FishEntity[];
  /** Species ids with no catalog entry, in saved order. Those records
   *  stay untouched in the store snapshot — skipping is spawn-only. */
  skippedSpecies: string[];
}

/**
 * Map persisted `SavedFish` records to live `FishEntity` instances
 * (issue #56): species resolves through `FISH_DEFS`; `id`, `name`, and
 * `size` carry over (invalid sizes fall back to the def default, empty
 * names to the def display name). `happiness` has no entity state in
 * Phase 3 and stays in the save only. An unknown species is skipped —
 * never a crash, never a dropped save. Fresh spawns start fed, so the
 * hunger cue is reset on every load by construction.
 */
export function createFishEntitiesFromSave(
  savedFish: readonly SavedFish[],
  reducedMotionQuery?: FishReducedMotionQueryLike,
): CreateFishEntitiesFromSaveResult {
  const factory = new FishMeshFactory();
  const fish: FishEntity[] = [];
  const skippedSpecies: string[] = [];
  for (const saved of savedFish) {
    const definition = FISH_DEFS.find((candidate) => candidate.id === saved.species);
    if (!definition) {
      skippedSpecies.push(saved.species);
      continue;
    }
    fish.push(
      new FishEntity(definition, factory, getSavedFishSpawnPosition(fish.length), Math.random, {
        id: saved.id,
        size: saved.size,
        displayName: saved.name.length > 0 ? saved.name : definition.displayName,
        reducedMotionQuery,
      }),
    );
  }
  return { fish, skippedSpecies };
}
