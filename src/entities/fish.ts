import * as THREE from 'three';

import { clampDeltaSeconds } from '@/core/render-loop.ts';
import { PROTOTYPE_FISH_DEFS } from '@/data/fish-catalog.ts';
import {
  createFishSteeringState,
  getFishMovementBounds,
  updateFishSteering,
  fishMotionSpeedScale,
  fishWagAngle,
} from '@/systems/index.ts';
import type { Entity } from '@/core/index.ts';
import type {
  FeedingFishState,
  FeedingPelletState,
  FishMovementBounds,
  FishSteeringState,
} from '@/systems/index.ts';
import type { FishDef, FishMeshStyle } from '@/types/index.ts';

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
  reducedMotionQuery?: FishReducedMotionQueryLike;
  initialReducedMotion?: boolean;
}

export interface FishSpawnPosition {
  x: number;
  y: number;
  z: number;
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

  create(definition: FishDef): FishMeshHandle {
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

    object.scale.setScalar(definition.defaultSize);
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
  #hungerCue = false;
  #fedCount = 0;

  constructor(
    definition: FishDef,
    factory: FishMeshFactory = new FishMeshFactory(),
    spawnPosition: FishSpawnPosition = { x: 0, y: 2, z: 0 },
    random: () => number = Math.random,
    options: FishEntityOptions = {},
  ) {
    this.definition = definition;
    this.id = options.id ?? definition.id;
    this.#mesh = factory.create(definition);
    this.object = this.#mesh.object;
    this.object.position.set(spawnPosition.x, spawnPosition.y, spawnPosition.z);
    this.#bounds = getFishMovementBounds({
      x: definition.swim.bodyExtent.x * definition.defaultSize,
      y: definition.swim.bodyExtent.y * definition.defaultSize,
      z: definition.swim.bodyExtent.z * definition.defaultSize,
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
    return this.#hungerCue;
  }

  get fedCount(): number {
    return this.#fedCount;
  }

  /** Future night-mode wiring can put a fish to sleep without a penalty. */
  setSleeping(sleeping: boolean): void {
    if (!this.#disposed) {
      this.#sleeping = sleeping;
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
    }
  }

  /** Complete a positive feeding event and clear the active target. */
  completeFeeding(): void {
    if (this.#disposed) {
      return;
    }
    this.#feedingPellet = null;
    this.#sleeping = false;
    this.#hungerCue = false;
    this.#fedCount += 1;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed) {
      return;
    }

    const step = clampDeltaSeconds(deltaSeconds);
    updateFishSteering(
      this.#steeringState,
      step,
      this.#bounds,
      this.definition.swim,
      undefined,
      this.#random,
      fishMotionSpeedScale(this.#reducedMotion),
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
    );
    this.#mesh.tail.rotation.y = wag;
    this.#mesh.body.rotation.y = wag * 0.14;
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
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
