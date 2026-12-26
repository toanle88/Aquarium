// Gesture arbitration (issue #23, Phase 1): the tap-vs-drag rule that
// keeps OrbitControls from swallowing gameplay taps. A press that stays
// within TAP_MAX_DISTANCE_PX and TAP_MAX_DURATION_MS is a tap; drifting
// farther is a drag; holding longer without drifting is a long-press
// (`none`). Mode rule: `view` leaves OrbitControls enabled (drag orbits,
// a sub-threshold tap is still recognised on release); `interact`
// disables the controls so Phase 2 tap-to-feed and Phase 4 decor gestures
// reach gameplay listeners with zero camera movement. Limits recorded in
// docs/specs/tank-scene.md.

/** Max press-to-release drift (CSS px) that still counts as a tap.
 *  Inclusive. Sized for young children (sloppier than adult taps) yet
 *  well under the 48px minimum touch target, so a tap aimed at a
 *  button-sized target still counts. */
export const TAP_MAX_DISTANCE_PX = 16;

/** Max press duration (ms) that still counts as a tap. Inclusive.
 *  600ms allows a young child's slower press-and-release while still
 *  excluding deliberate holds. */
export const TAP_MAX_DURATION_MS = 600;

/** Outcome of one press: a tap, a camera/gameplay drag, or neither. */
export type PointerGestureKind = 'tap' | 'drag' | 'none';

/** Start/end samples of one press, for the pure classifier. */
export interface PointerGestureSample {
  readonly startX: number;
  readonly startY: number;
  readonly startTimeMs: number;
  readonly endX: number;
  readonly endY: number;
  readonly endTimeMs: number;
  /** Pointers active during the press; only exactly 1 can be a tap. */
  readonly pointerCount?: number;
  /** Override for TAP_MAX_DISTANCE_PX (invalid values fall back). */
  readonly maxDistancePx?: number;
  /** Override for TAP_MAX_DURATION_MS (invalid values fall back). */
  readonly maxDurationMs?: number;
}

function safeMaxDistancePx(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value : TAP_MAX_DISTANCE_PX;
}

function safeMaxDurationMs(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value : TAP_MAX_DURATION_MS;
}

function safePointerCount(value: number | undefined): number {
  return value === undefined ? 1 : value;
}

function safeGestureMode(value: GestureMode | undefined): GestureMode {
  return value === 'interact' ? 'interact' : 'view';
}

/**
 * Classify one press. Pure and allocation-free. Rules, in order:
 * multi-pointer, non-finite, or negative-duration samples are `none`;
 * drift beyond the distance threshold is a `drag` (however long it took);
 * duration beyond the time threshold without that drift is `none`
 * (a long-press, neither tap nor drag); anything within both inclusive
 * thresholds is a `tap`.
 */
export function classifyPointerGesture(sample: PointerGestureSample): PointerGestureKind {
  if (safePointerCount(sample.pointerCount) !== 1) {
    return 'none';
  }
  const { startX, startY, startTimeMs, endX, endY, endTimeMs } = sample;
  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(startY) ||
    !Number.isFinite(startTimeMs) ||
    !Number.isFinite(endX) ||
    !Number.isFinite(endY) ||
    !Number.isFinite(endTimeMs)
  ) {
    return 'none';
  }
  const durationMs = endTimeMs - startTimeMs;
  if (durationMs < 0) {
    return 'none';
  }
  const dx = endX - startX;
  const dy = endY - startY;
  const distancePx = Math.sqrt(dx * dx + dy * dy);
  if (distancePx > safeMaxDistancePx(sample.maxDistancePx)) {
    return 'drag';
  }
  if (durationMs > safeMaxDurationMs(sample.maxDurationMs)) {
    return 'none';
  }
  return 'tap';
}

/** True when the press is a tap under `classifyPointerGesture`. */
export function isTapGesture(sample: PointerGestureSample): boolean {
  return classifyPointerGesture(sample) === 'tap';
}

/**
 * Arbitration mode. `view`: OrbitControls enabled — the kid orbits/zooms
 * the tank and taps still register. `interact`: OrbitControls disabled —
 * feed/decor gestures belong to gameplay and the camera cannot move.
 */
export type GestureMode = 'view' | 'interact';

/** Structural slice of OrbitControls the arbiter drives. */
export interface GestureControlsLike {
  enabled: boolean;
}

/** A recognised tap, reported on pointer-up (release position). */
export interface GestureTapEvent {
  readonly clientX: number;
  readonly clientY: number;
  readonly durationMs: number;
  readonly distancePx: number;
  readonly pointerId: number;
  readonly pointerType: string;
}

export type GestureTapListener = (event: GestureTapEvent) => void;

export interface GestureArbiterOptions {
  /** Controls whose `enabled` follows the mode (e.g. camera rig controls). */
  controls?: GestureControlsLike;
  /** Initial mode; defaults to `view` (controls enabled). */
  mode?: GestureMode;
  /** Override for TAP_MAX_DISTANCE_PX (invalid values fall back). */
  tapMaxDistancePx?: number;
  /** Override for TAP_MAX_DURATION_MS (invalid values fall back). */
  tapMaxDurationMs?: number;
  /** Called on every recognised tap. Phase 2/4 subscribe here. */
  onTap?: GestureTapListener;
}

interface ActivePress {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startTimeMs: number;
  cancelled: boolean;
}

/**
 * Attaches tap recognition + the mode rule to a canvas element. It only
 * observes pointer events — never `preventDefault`/`stopPropagation` —
 * so OrbitControls and future gameplay listeners on the same element
 * keep receiving every event. Not an `Entity`: there is no per-frame
 * work, only event-driven classification on release.
 */
export class GestureArbiter {
  readonly #element: HTMLElement;
  readonly #controls: GestureControlsLike | undefined;
  readonly #onTap: GestureTapListener | undefined;
  readonly #maxDistancePx: number;
  readonly #maxDurationMs: number;
  #mode: GestureMode;
  #disposed = false;
  #press: ActivePress | null = null;
  readonly #activePointers = new Set<number>();

  constructor(element: HTMLElement, options: GestureArbiterOptions = {}) {
    this.#element = element;
    this.#controls = options.controls;
    this.#onTap = options.onTap;
    this.#maxDistancePx = safeMaxDistancePx(options.tapMaxDistancePx);
    this.#maxDurationMs = safeMaxDurationMs(options.tapMaxDurationMs);
    this.#mode = safeGestureMode(options.mode);
    this.#applyModeToControls();
    element.addEventListener('pointerdown', this.#handlePointerDown);
    element.addEventListener('pointerup', this.#handlePointerUp);
    element.addEventListener('pointercancel', this.#handlePointerCancel);
  }

  get mode(): GestureMode {
    return this.#mode;
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** Distance threshold in effect (CSS px, inclusive). */
  get tapMaxDistancePx(): number {
    return this.#maxDistancePx;
  }

  /** Duration threshold in effect (ms, inclusive). */
  get tapMaxDurationMs(): number {
    return this.#maxDurationMs;
  }

  /**
   * Switch mode: cancels any in-progress press (a mode change mid-touch
   * must not emit a tap in the new mode) and applies the mode rule to the
   * controls (`view` enables, `interact` disables). No-op after dispose.
   */
  setMode(mode: GestureMode): void {
    if (this.#disposed) {
      return;
    }
    this.#mode = safeGestureMode(mode);
    this.#press = null;
    this.#applyModeToControls();
  }

  /**
   * Remove every listener this arbiter added. Idempotent. If the arbiter
   * had disabled the controls (`interact` mode), they are re-enabled so
   * disposing the arbiter never leaves the camera permanently dead.
   */
  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#element.removeEventListener('pointerdown', this.#handlePointerDown);
    this.#element.removeEventListener('pointerup', this.#handlePointerUp);
    this.#element.removeEventListener('pointercancel', this.#handlePointerCancel);
    this.#press = null;
    this.#activePointers.clear();
    if (this.#controls !== undefined && this.#mode === 'interact') {
      this.#controls.enabled = true;
    }
  }

  readonly #applyModeToControls = (): void => {
    if (this.#controls !== undefined) {
      this.#controls.enabled = this.#mode === 'view';
    }
  };

  readonly #handlePointerDown = (event: PointerEvent): void => {
    if (this.#disposed || !Number.isFinite(event.pointerId)) {
      return;
    }
    this.#activePointers.add(event.pointerId);
    if (this.#press !== null) {
      // A second pointer while a press is pending (pinch, second finger):
      // the pending tap is cancelled for good, even if this pointer lifts
      // first. OrbitControls still owns pinch in `view` mode.
      this.#press.cancelled = true;
      return;
    }
    if (this.#activePointers.size > 1) {
      // Another pointer is already down but started no press (e.g. a
      // right-button press): this pointer must not start one either.
      return;
    }
    // Primary button / touch contact / pen only: a right-click press is
    // never the start of a gameplay tap.
    if (event.button !== 0) {
      return;
    }
    if (
      !Number.isFinite(event.clientX) ||
      !Number.isFinite(event.clientY) ||
      !Number.isFinite(event.timeStamp)
    ) {
      return;
    }
    this.#press = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTimeMs: event.timeStamp,
      cancelled: false,
    };
  };

  readonly #handlePointerUp = (event: PointerEvent): void => {
    this.#activePointers.delete(event.pointerId);
    const press = this.#press;
    if (press === null || press.pointerId !== event.pointerId) {
      return;
    }
    this.#press = null;
    if (press.cancelled || this.#disposed) {
      return;
    }
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    const kind = classifyPointerGesture({
      startX: press.startX,
      startY: press.startY,
      startTimeMs: press.startTimeMs,
      endX: event.clientX,
      endY: event.clientY,
      endTimeMs: event.timeStamp,
      pointerCount: 1,
      maxDistancePx: this.#maxDistancePx,
      maxDurationMs: this.#maxDurationMs,
    });
    if (kind !== 'tap') {
      return;
    }
    const dx = event.clientX - press.startX;
    const dy = event.clientY - press.startY;
    this.#onTap?.({
      clientX: event.clientX,
      clientY: event.clientY,
      durationMs: event.timeStamp - press.startTimeMs,
      distancePx: Math.sqrt(dx * dx + dy * dy),
      pointerId: event.pointerId,
      pointerType: event.pointerType,
    });
  };

  readonly #handlePointerCancel = (event: PointerEvent): void => {
    this.#activePointers.delete(event.pointerId);
    if (this.#press !== null && this.#press.pointerId === event.pointerId) {
      this.#press = null;
    }
  };
}
