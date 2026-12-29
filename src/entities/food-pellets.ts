import * as THREE from 'three';

import { SAFE_HALF_DEPTH, SAFE_HALF_WIDTH, TANK_FLOOR_Y, TANK_HEIGHT } from '@/core/constants.ts';
import { clampDeltaSeconds } from '@/core/render-loop.ts';
import type { Entity } from '@/core/index.ts';
import {
  FEED_PARTICLE_POOL_SIZE,
  FEED_PELLET_POOL_SIZE,
  FEED_PELLETS_PER_TAP,
  activateFeedingPellet,
  advanceFeedingPellet,
  claimFeedingPellet,
  completeFeedingEat,
  createFeedingPelletState,
  findNearestAvailablePellet,
  isWithinFeedingEatRadius,
  releaseFeedingPellet,
} from '@/systems/index.ts';
import type { FeedingPelletState } from '@/systems/index.ts';
import type { FishEntity } from './fish.ts';

const PELLET_RADIUS = 0.1;
const PARTICLE_RADIUS = 0.13;
const PARTICLE_LIFETIME_SECONDS = 0.8;
const PARTICLE_RISE_SPEED = 0.8;

export interface FoodPelletPoolOptions {
  /**
   * Called once per pellet a fish eats. The composition root wires
   * this to the audio layer's eat chime (#60); entities never import
   * audio or the concrete store (dependency rules).
   */
  onEat?: () => void;
}

interface CelebrationParticleState {
  active: boolean;
  ageSeconds: number;
  x: number;
  y: number;
  z: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Owns fixed pools for feed pellets and heart/star celebration particles.
 * The pool is an Entity so its update and disposal follow the render-loop
 * lifecycle; all arrays, meshes, geometries, and materials are created once.
 */
export class FoodPelletPool implements Entity {
  readonly object = new THREE.Group();
  readonly #pellets: FeedingPelletState[] = [];
  readonly #pelletMeshes: THREE.Mesh[] = [];
  readonly #particles: CelebrationParticleState[] = [];
  readonly #particleMeshes: THREE.Mesh[] = [];
  readonly #fish: FishEntity[] = [];
  readonly #onEat: (() => void) | undefined;
  readonly #pelletGeometry = new THREE.SphereGeometry(PELLET_RADIUS, 8, 6);
  readonly #pelletMaterial = new THREE.MeshStandardMaterial({ color: 0xf4c36a, roughness: 0.8 });
  readonly #particleGeometry = new THREE.IcosahedronGeometry(PARTICLE_RADIUS, 0);
  readonly #particleMaterial = new THREE.MeshStandardMaterial({ color: 0xff8fb1, roughness: 0.6 });
  #disposed = false;

  constructor(fish: readonly FishEntity[] = [], options: FoodPelletPoolOptions = {}) {
    this.#onEat = options.onEat;
    this.object.name = 'food-pellet-pool';
    for (const fishEntity of fish) {
      this.#fish.push(fishEntity);
    }
    for (let index = 0; index < FEED_PELLET_POOL_SIZE; index += 1) {
      const pellet = createFeedingPelletState(index);
      const mesh = new THREE.Mesh(this.#pelletGeometry, this.#pelletMaterial);
      mesh.name = `food-pellet-${index}`;
      mesh.visible = false;
      this.#pellets.push(pellet);
      this.#pelletMeshes.push(mesh);
      this.object.add(mesh);
    }
    for (let index = 0; index < FEED_PARTICLE_POOL_SIZE; index += 1) {
      const particle = { active: false, ageSeconds: 0, x: 0, y: 0, z: 0 };
      const mesh = new THREE.Mesh(this.#particleGeometry, this.#particleMaterial);
      mesh.name = `feed-heart-${index}`;
      mesh.visible = false;
      this.#particles.push(particle);
      this.#particleMeshes.push(mesh);
      this.object.add(mesh);
    }
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get activePelletCount(): number {
    let count = 0;
    for (const pellet of this.#pellets) {
      if (pellet.active) {
        count += 1;
      }
    }
    return count;
  }

  /** Drop up to three pellets; a full pool calmly drops fewer or none. */
  drop(x: number, y: number, z: number): number {
    if (this.#disposed) {
      return 0;
    }
    const spawnX = clamp(x, -SAFE_HALF_WIDTH, SAFE_HALF_WIDTH);
    const spawnY = clamp(y, TANK_FLOOR_Y, TANK_HEIGHT);
    const spawnZ = clamp(z, -SAFE_HALF_DEPTH, SAFE_HALF_DEPTH);
    let dropped = 0;
    for (
      let index = 0;
      index < this.#pellets.length && dropped < FEED_PELLETS_PER_TAP;
      index += 1
    ) {
      const pellet = this.#pellets[index];
      if (pellet.active) {
        continue;
      }
      const lateralOffset = (dropped - 1) * 0.16;
      activateFeedingPellet(
        pellet,
        clamp(spawnX + lateralOffset, -SAFE_HALF_WIDTH, SAFE_HALF_WIDTH),
        spawnY,
        spawnZ,
      );
      this.#pelletMeshes[index].visible = true;
      this.#pelletMeshes[index].position.set(pellet.x, pellet.y, pellet.z);
      dropped += 1;
    }
    return dropped;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed) {
      return;
    }
    for (let index = 0; index < this.#pellets.length; index += 1) {
      const pellet = this.#pellets[index];
      if (!pellet.active) {
        continue;
      }
      const claimedFishId = pellet.claimedFishId;
      if (advanceFeedingPellet(pellet, deltaSeconds)) {
        this.clearFishTarget(claimedFishId, pellet);
        releaseFeedingPellet(pellet);
        this.#pelletMeshes[index].visible = false;
      } else {
        this.#pelletMeshes[index].position.set(pellet.x, pellet.y, pellet.z);
      }
    }

    for (const fish of this.#fish) {
      const currentPellet = fish.feedingPellet;
      if (currentPellet !== null && currentPellet.active) {
        if (isWithinFeedingEatRadius(fish.feedingState, currentPellet)) {
          if (completeFeedingEat(currentPellet, fish.id)) {
            fish.completeFeeding();
            this.emitCelebration(fish.feedingState.x, fish.feedingState.y, fish.feedingState.z);
            this.hidePellet(currentPellet);
            try {
              this.#onEat?.();
            } catch {
              // A misbehaving listener must never crash play
              // (zero-stress invariant); the eat is already recorded.
            }
          }
        }
        continue;
      }
      if (currentPellet !== null) {
        fish.setFeedingPellet(null);
      }
      const pelletIndex = findNearestAvailablePellet(fish.feedingState, this.#pellets);
      if (pelletIndex < 0) {
        continue;
      }
      const pellet = this.#pellets[pelletIndex];
      if (claimFeedingPellet(pellet, fish.id)) {
        fish.setFeedingPellet(pellet);
      }
    }

    const step = clampDeltaSeconds(deltaSeconds);
    for (let index = 0; index < this.#particles.length; index += 1) {
      const particle = this.#particles[index];
      if (!particle.active) {
        continue;
      }
      particle.ageSeconds += step;
      particle.y += PARTICLE_RISE_SPEED * step;
      const mesh = this.#particleMeshes[index];
      mesh.position.set(particle.x, particle.y, particle.z);
      const remaining = 1 - particle.ageSeconds / PARTICLE_LIFETIME_SECONDS;
      mesh.scale.setScalar(Math.max(remaining, 0.01));
      if (particle.ageSeconds >= PARTICLE_LIFETIME_SECONDS) {
        particle.active = false;
        mesh.visible = false;
      }
    }
  }

  private clearFishTarget(fishId: string | null, pellet: FeedingPelletState): void {
    if (fishId === null) {
      return;
    }
    for (const fish of this.#fish) {
      if (fish.id === fishId && fish.feedingPellet === pellet) {
        fish.setFeedingPellet(null);
        return;
      }
    }
  }

  private hidePellet(pellet: FeedingPelletState): void {
    for (let index = 0; index < this.#pellets.length; index += 1) {
      if (this.#pellets[index] === pellet) {
        this.#pelletMeshes[index].visible = false;
        return;
      }
    }
  }

  private emitCelebration(x: number, y: number, z: number): void {
    for (let index = 0; index < this.#particles.length; index += 1) {
      const particle = this.#particles[index];
      if (particle.active) {
        continue;
      }
      particle.active = true;
      particle.ageSeconds = 0;
      particle.x = x;
      particle.y = y;
      particle.z = z;
      const mesh = this.#particleMeshes[index];
      mesh.visible = true;
      mesh.scale.setScalar(1);
      mesh.position.set(x, y, z);
      return;
    }
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    for (const fish of this.#fish) {
      fish.setFeedingPellet(null);
    }
    this.#pelletGeometry.dispose();
    this.#pelletMaterial.dispose();
    this.#particleGeometry.dispose();
    this.#particleMaterial.dispose();
    this.object.removeFromParent();
  }
}
