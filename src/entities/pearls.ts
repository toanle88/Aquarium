import * as THREE from 'three';

import {
  SAFE_FLOOR_Y,
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_SURFACE_Y,
} from '@/core/constants.ts';
import type { Entity } from '@/core/index.ts';
import {
  HAPPY_TANK_BASE_MULTIPLIER,
  HAPPY_TANK_MAX_MULTIPLIER,
  PEARL_POOL_SIZE,
  PEARL_REDUCED_MOTION_RISE_SCALE,
  PEARL_RISE_SPEED,
  activatePearl,
  advancePearl,
  advancePearlGeneration,
  createPearlEconomyState,
  createPearlState,
  findPearlAtTap,
  releasePearl,
  totalEarnRatePerMinute,
} from '@/systems/index.ts';
import type { PearlEconomyState, PearlState } from '@/systems/index.ts';
import type { FishEntity, FishReducedMotionQueryLike } from './fish.ts';

const PEARL_VISUAL_RADIUS = 0.2;
/** Random spawn jitter around the generating fish, world units. */
const PEARL_SPAWN_OFFSET_XZ = 0.7;
const PEARL_SPAWN_OFFSET_Y = 0.3;

/** Minimal viewport rectangle surface used by the tap path. */
export interface PearlTapViewportRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface PearlPoolOptions {
  /** Live `prefers-reduced-motion` query; slows pearl rise when matched. */
  reducedMotionQuery?: FishReducedMotionQueryLike;
  /**
   * Called once per collected pearl (tap or auto-collect) with count 1.
   * The composition root wires this to `TankStore.addPearls(1)` (#57);
   * entities never import the concrete store (dependency rules).
   */
  onCollect?: (pearlCount: number) => void;
  /**
   * Live Happy Tank multiplier reader (#74), consulted once per frame
   * so placing/storing decorations changes generation immediately.
   * Absent → the ×1 baseline; a throwing or invalid (non-finite/
   * non-positive) reader also falls back to ×1 — a broken bonus
   * source can never stall generation or crash the loop.
   */
  getHappyTankMultiplier?: () => number;
  /** Random source for spawn pick/jitter; injected for deterministic tests. */
  random?: () => number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Fixed pool of collectible pearl bubbles (issue #57). One Entity owns
 * every pearl state and mesh (created once, shared geometry/material),
 * driven by the pure economy rules in `systems/economy.ts`. Spawned
 * near a contributing fish in the safe water volume; rise gently,
 * auto-collect after the recorded delay, or collect by tap
 * (`tryCollectAtTap` — checked before tap-to-feed in `main.ts`).
 * Sleeping fish still generate pearls: this pool never reads sleeping
 * state, because night is never a penalty.
 */
export class PearlPool implements Entity {
  readonly object = new THREE.Group();
  readonly #pearls: PearlState[] = [];
  readonly #meshes: THREE.Mesh[] = [];
  readonly #contributingFish: FishEntity[] = [];
  readonly #earnRatePerMinute: number;
  readonly #economy: PearlEconomyState = createPearlEconomyState();
  readonly #random: () => number;
  readonly #onCollect: ((pearlCount: number) => void) | undefined;
  readonly #getHappyTankMultiplier: (() => number) | undefined;
  readonly #reducedMotionQuery: FishReducedMotionQueryLike | undefined;
  #reducedMotion = false;
  readonly #geometry = new THREE.SphereGeometry(PEARL_VISUAL_RADIUS, 12, 10);
  readonly #material = new THREE.MeshStandardMaterial({
    color: 0xfff3e4,
    roughness: 0.25,
    metalness: 0.05,
    emissive: 0xffcfe3,
    emissiveIntensity: 0.35,
  });
  readonly #raycaster = new THREE.Raycaster();
  readonly #ndc = new THREE.Vector2();
  #disposed = false;

  constructor(fish: readonly FishEntity[] = [], options: PearlPoolOptions = {}) {
    this.object.name = 'pearl-pool';
    for (const fishEntity of fish) {
      if (fishEntity.definition.earnRatePerMinute > 0) {
        this.#contributingFish.push(fishEntity);
      }
    }
    this.#earnRatePerMinute = totalEarnRatePerMinute(
      fish.map((fishEntity) => fishEntity.definition),
    );
    this.#random = options.random ?? Math.random;
    this.#onCollect = options.onCollect;
    this.#getHappyTankMultiplier = options.getHappyTankMultiplier;
    this.#reducedMotionQuery = options.reducedMotionQuery;
    this.#reducedMotion = options.reducedMotionQuery?.matches ?? false;
    this.#reducedMotionQuery?.addEventListener('change', this.#handleReducedMotionChange);
    for (let index = 0; index < PEARL_POOL_SIZE; index += 1) {
      const mesh = new THREE.Mesh(this.#geometry, this.#material);
      mesh.name = `pearl-${index}`;
      mesh.visible = false;
      this.#pearls.push(createPearlState(index));
      this.#meshes.push(mesh);
      this.object.add(mesh);
    }
  }

  readonly #handleReducedMotionChange = (event: { matches: boolean }): void => {
    this.#reducedMotion = event.matches;
  };

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get activePearlCount(): number {
    let count = 0;
    for (const pearl of this.#pearls) {
      if (pearl.active) {
        count += 1;
      }
    }
    return count;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed) {
      return;
    }
    const spawned = advancePearlGeneration(
      this.#economy,
      this.#earnRatePerMinute,
      this.liveHappyTankMultiplier(),
      deltaSeconds,
      this.activePearlCount,
    );
    for (let count = 0; count < spawned; count += 1) {
      this.spawnOne();
    }

    const riseSpeed =
      PEARL_RISE_SPEED * (this.#reducedMotion ? PEARL_REDUCED_MOTION_RISE_SCALE : 1);
    for (let index = 0; index < this.#pearls.length; index += 1) {
      const pearl = this.#pearls[index];
      if (!pearl.active) {
        continue;
      }
      if (advancePearl(pearl, deltaSeconds, riseSpeed)) {
        this.collectAt(index);
      } else {
        this.#meshes[index].position.set(pearl.x, pearl.y, pearl.z);
      }
    }
  }

  /**
   * Try to collect the pearl grazed by a tap ray. Returns true when a
   * pearl was collected (the caller must then drop no food — pearl taps
   * take priority over tap-to-feed); false on a miss, leaving feeding
   * and camera behaviour untouched. A drag never reaches here: taps
   * are `GestureArbiter`-classified upstream.
   */
  tryCollectAtTap(
    clientX: number,
    clientY: number,
    rect: PearlTapViewportRect,
    camera: THREE.Camera,
  ): boolean {
    if (
      this.#disposed ||
      !Number.isFinite(clientX) ||
      !Number.isFinite(clientY) ||
      !Number.isFinite(rect.left) ||
      !Number.isFinite(rect.top) ||
      !Number.isFinite(rect.width) ||
      !Number.isFinite(rect.height) ||
      rect.width <= 0 ||
      rect.height <= 0
    ) {
      return false;
    }
    this.#ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((clientY - rect.top) / rect.height) * 2,
    );
    this.#raycaster.setFromCamera(this.#ndc, camera);
    const index = findPearlAtTap(
      this.#pearls,
      this.#raycaster.ray.origin,
      this.#raycaster.ray.direction,
    );
    if (index < 0) {
      return false;
    }
    this.collectAt(index);
    return true;
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
    this.#geometry.dispose();
    this.#material.dispose();
    this.object.removeFromParent();
  }

  private spawnOne(): void {
    if (this.#contributingFish.length === 0) {
      return;
    }
    let slot = -1;
    for (let index = 0; index < this.#pearls.length; index += 1) {
      if (!this.#pearls[index].active) {
        slot = index;
        break;
      }
    }
    if (slot < 0) {
      return;
    }
    const fishIndex = Math.min(
      Math.floor(this.centeredUnit01() * this.#contributingFish.length),
      this.#contributingFish.length - 1,
    );
    const fish = this.#contributingFish[fishIndex];
    const state = fish.feedingState;
    const x = clamp(
      state.x + this.centeredUnit() * PEARL_SPAWN_OFFSET_XZ,
      -(SAFE_HALF_WIDTH - PEARL_VISUAL_RADIUS),
      SAFE_HALF_WIDTH - PEARL_VISUAL_RADIUS,
    );
    const y = clamp(
      state.y + this.centeredUnit() * PEARL_SPAWN_OFFSET_Y,
      SAFE_FLOOR_Y + PEARL_VISUAL_RADIUS,
      SAFE_SURFACE_Y - PEARL_VISUAL_RADIUS,
    );
    const z = clamp(
      state.z + this.centeredUnit() * PEARL_SPAWN_OFFSET_XZ,
      -(SAFE_HALF_DEPTH - PEARL_VISUAL_RADIUS),
      SAFE_HALF_DEPTH - PEARL_VISUAL_RADIUS,
    );
    activatePearl(this.#pearls[slot], x, y, z);
    const mesh = this.#meshes[slot];
    mesh.visible = true;
    mesh.position.set(x, y, z);
  }

  /**
   * The live Happy Tank multiplier for this frame (#74): the wired
   * getter's value clamped into the formula's ×1–×3 range when
   * usable, else the ×1 baseline — a miswired getter can neither
   * stall generation below baseline nor exceed the cap. Fractional
   * generation and the pool-full clamp downstream are unchanged.
   */
  private liveHappyTankMultiplier(): number {
    if (!this.#getHappyTankMultiplier) {
      return HAPPY_TANK_BASE_MULTIPLIER;
    }
    try {
      const multiplier = this.#getHappyTankMultiplier();
      return Number.isFinite(multiplier) && multiplier > 0
        ? Math.min(HAPPY_TANK_MAX_MULTIPLIER, Math.max(HAPPY_TANK_BASE_MULTIPLIER, multiplier))
        : HAPPY_TANK_BASE_MULTIPLIER;
    } catch {
      // A misbehaving multiplier source must never crash play
      // (zero-stress invariant); generation continues at ×1.
      return HAPPY_TANK_BASE_MULTIPLIER;
    }
  }

  private collectAt(index: number): void {
    releasePearl(this.#pearls[index]);
    this.#meshes[index].visible = false;
    try {
      this.#onCollect?.(1);
    } catch {
      // A misbehaving collector must never crash play (zero-stress
      // invariant); the pearl is already released exactly once.
    }
  }

  /** Random in [0, 1); invalid rolls fall back to the centre (0.5). */
  private centeredUnit01(): number {
    const roll = this.#random();
    return Number.isFinite(roll) ? clamp(roll, 0, 1) : 0.5;
  }

  /** Random in [-1, 1]; invalid rolls fall back to 0 (no jitter). */
  private centeredUnit(): number {
    const roll = this.#random();
    return Number.isFinite(roll) ? clamp(roll * 2 - 1, -1, 1) : 0;
  }
}
