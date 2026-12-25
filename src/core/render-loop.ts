// Render loop (issue #7): RAF-driven `update(dt)` for every registered
// Entity, with clamped delta time, resize handling, tab-hidden pause,
// and a no-allocation hot loop (temp state lives on the instance).
//
// Perf rules (binding on entities/systems, see docs/ARCHITECTURE.md):
// - No per-frame allocations in the hot loop: reuse temp Vector3/Color
//   etc. objects held on the instance instead of `new` per frame.
// - Pool frequent short-lived objects (particles, food pellets) instead
//   of creating/disposing them every spawn.

import type { Entity } from './entity.ts';

/** Max delta passed to entities: a 200ms stall steps simulation 50ms. */
export const MAX_DELTA_SECONDS = 0.05;

/** Pixel-ratio cap for iPad/tablet performance (`Math.min(dpr, 2)`). */
export const MAX_PIXEL_RATIO = 2;

/** Clamp a raw frame delta: non-finite/negative → 0, otherwise ≤ max. */
export function clampDeltaSeconds(rawDelta: number, maxDelta: number = MAX_DELTA_SECONDS): number {
  const cap = Number.isFinite(maxDelta) && maxDelta > 0 ? maxDelta : MAX_DELTA_SECONDS;
  if (!Number.isFinite(rawDelta) || rawDelta <= 0) {
    return 0;
  }
  return Math.min(rawDelta, cap);
}

/** `Math.min(devicePixelRatio, MAX_PIXEL_RATIO)`, safe for odd inputs. */
export function cappedPixelRatio(
  devicePixelRatio: number,
  maxPixelRatio: number = MAX_PIXEL_RATIO,
): number {
  const cap = Number.isFinite(maxPixelRatio) && maxPixelRatio > 0 ? maxPixelRatio : MAX_PIXEL_RATIO;
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) {
    return 1;
  }
  return Math.min(devicePixelRatio, cap);
}

/** Structural renderer surface `applyResize` needs (Three.js satisfies it). */
export interface ResizableRenderer {
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
}

/** Structural camera surface `applyResize` needs. */
export interface ResizableCamera {
  aspect: number;
  updateProjectionMatrix(): void;
}

/**
 * Apply a new viewport size: capped pixel ratio, renderer size, and
 * camera aspect. Non-positive/non-finite sizes fall back to 1px so the
 * aspect ratio can never become NaN/Infinity.
 */
export function applyResize(
  renderer: ResizableRenderer,
  camera: ResizableCamera,
  width: number,
  height: number,
  devicePixelRatio: number,
): void {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 1;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 1;
  camera.aspect = safeWidth / safeHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(cappedPixelRatio(devicePixelRatio));
  renderer.setSize(safeWidth, safeHeight, false);
}

/** Minimal document surface for tab-visibility pausing. */
export interface VisibilityDocumentLike {
  hidden: boolean;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
  removeEventListener(type: 'visibilitychange', listener: () => void): void;
}

export type FrameRequester = (callback: (timestampMs: number) => void) => number;
export type FrameCanceller = (frameId: number) => void;

export interface RenderLoopOptions {
  /** Called every running frame after entities update (e.g. render). */
  onFrame?: (dt: number) => void;
  /** Injectable RAF (tests). Default: `requestAnimationFrame`. */
  requestFrame?: FrameRequester;
  /** Injectable RAF cancel (tests). Default: `cancelAnimationFrame`. */
  cancelFrame?: FrameCanceller;
  /** Max delta in seconds. Default: `MAX_DELTA_SECONDS` (0.05). */
  maxDeltaSeconds?: number;
}

/**
 * Drives registered entities with clamped `dt` (seconds).
 *
 * Lifecycle: `start()` begins RAF; `pause()`/`resume()` (wired to
 * `visibilitychange` via `attachVisibility`) suspend without a delta
 * spike on resume; `stop()` halts RAF but keeps entities; `dispose()`
 * halts RAF, detaches listeners, and disposes every entity exactly
 * once. All lifecycle methods are idempotent.
 */
export class RenderLoop {
  readonly #entities = new Set<Entity>();
  readonly #onFrame: ((dt: number) => void) | undefined;
  readonly #requestFrame: FrameRequester;
  readonly #cancelFrame: FrameCanceller;
  readonly #maxDeltaSeconds: number;

  #running = false;
  #paused = false;
  #disposed = false;
  #frameId: number | null = null;
  #lastTimestampMs: number | null = null;
  #visibilityDocument: VisibilityDocumentLike | null = null;

  // Bound once at construction: the hot loop itself allocates nothing.
  readonly #tick = (timestampMs: number): void => {
    this.#frameId = null;
    if (this.#disposed || !this.#running || this.#paused) {
      return;
    }
    const previous = this.#lastTimestampMs;
    this.#lastTimestampMs = timestampMs;
    const deltaSeconds =
      previous === null
        ? 0
        : clampDeltaSeconds((timestampMs - previous) / 1000, this.#maxDeltaSeconds);
    // Schedule the next frame first so pause()/dispose() from inside an
    // entity update cancels it cleanly instead of racing a stale frame.
    this.#schedule();
    for (const entity of this.#entities) {
      entity.update(deltaSeconds);
    }
    this.#onFrame?.(deltaSeconds);
  };

  readonly #handleVisibilityChange = (): void => {
    const doc = this.#visibilityDocument;
    if (!doc) {
      return;
    }
    if (doc.hidden) {
      this.pause();
    } else {
      this.resume();
    }
  };

  constructor(options: RenderLoopOptions = {}) {
    this.#onFrame = options.onFrame;
    this.#requestFrame = options.requestFrame ?? ((callback) => requestAnimationFrame(callback));
    this.#cancelFrame = options.cancelFrame ?? ((frameId) => cancelAnimationFrame(frameId));
    this.#maxDeltaSeconds =
      options.maxDeltaSeconds !== undefined &&
      Number.isFinite(options.maxDeltaSeconds) &&
      options.maxDeltaSeconds > 0
        ? options.maxDeltaSeconds
        : MAX_DELTA_SECONDS;
  }

  get isRunning(): boolean {
    return this.#running;
  }

  get isPaused(): boolean {
    return this.#paused;
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get entityCount(): number {
    return this.#entities.size;
  }

  /**
   * Register an entity. If the loop is already disposed the entity is
   * disposed immediately (never leaked) and `false` is returned.
   */
  addEntity(entity: Entity): boolean {
    if (this.#disposed) {
      entity.dispose();
      return false;
    }
    this.#entities.add(entity);
    return true;
  }

  /** Unregister without disposing — ownership stays with the caller. */
  removeEntity(entity: Entity): boolean {
    return this.#entities.delete(entity);
  }

  /**
   * Listen for `visibilitychange` on `doc`: hidden pauses, visible
   * resumes. Re-attaching detaches the previous document first;
   * `dispose()` always detaches.
   */
  attachVisibility(documentLike: VisibilityDocumentLike): void {
    if (this.#disposed) {
      return;
    }
    this.#detachVisibility();
    this.#visibilityDocument = documentLike;
    documentLike.addEventListener('visibilitychange', this.#handleVisibilityChange);
    if (documentLike.hidden) {
      this.pause();
    }
  }

  start(): void {
    if (this.#disposed || this.#running) {
      return;
    }
    this.#running = true;
    this.#lastTimestampMs = null;
    if (!this.#paused) {
      this.#schedule();
    }
  }

  stop(): void {
    this.#running = false;
    this.#cancelPending();
    this.#lastTimestampMs = null;
  }

  pause(): void {
    if (this.#disposed || this.#paused) {
      return;
    }
    this.#paused = true;
    this.#cancelPending();
    // Reset the clock so the first frame after resume has dt = 0
    // instead of the whole hidden duration (clamped anyway, but
    // entities should not lurch after a tab switch).
    this.#lastTimestampMs = null;
  }

  resume(): void {
    if (this.#disposed || !this.#paused) {
      return;
    }
    this.#paused = false;
    this.#lastTimestampMs = null;
    if (this.#running) {
      this.#schedule();
    }
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#running = false;
    this.#paused = false;
    this.#cancelPending();
    this.#detachVisibility();
    for (const entity of this.#entities) {
      entity.dispose();
    }
    this.#entities.clear();
  }

  #schedule(): void {
    if (this.#frameId !== null || this.#disposed || !this.#running || this.#paused) {
      return;
    }
    this.#frameId = this.#requestFrame(this.#tick);
  }

  #cancelPending(): void {
    if (this.#frameId === null) {
      return;
    }
    this.#cancelFrame(this.#frameId);
    this.#frameId = null;
  }

  #detachVisibility(): void {
    if (this.#visibilityDocument) {
      this.#visibilityDocument.removeEventListener(
        'visibilitychange',
        this.#handleVisibilityChange,
      );
      this.#visibilityDocument = null;
    }
  }
}
