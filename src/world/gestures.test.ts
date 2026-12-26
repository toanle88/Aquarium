// Pure-logic tests for gesture arbitration (#23): tap/drag thresholds,
// the view/interact mode rule, cancellation, and lifecycle — on a fake
// DOM element and a structural controls fake. No rendering, no real
// OrbitControls input.
import { describe, expect, it, vi } from 'vitest';

import {
  GestureArbiter,
  TAP_MAX_DISTANCE_PX,
  TAP_MAX_DURATION_MS,
  classifyPointerGesture,
  isTapGesture,
} from './gestures.ts';
import type { GestureControlsLike, GestureTapEvent, PointerGestureSample } from './gestures.ts';

function sample(overrides: Partial<PointerGestureSample> = {}): PointerGestureSample {
  return {
    startX: 100,
    startY: 100,
    startTimeMs: 1_000,
    endX: 100,
    endY: 100,
    endTimeMs: 1_100,
    ...overrides,
  };
}

describe('tap thresholds', () => {
  it('records kid-sized inclusive thresholds', () => {
    expect(TAP_MAX_DISTANCE_PX).toBe(16);
    expect(TAP_MAX_DURATION_MS).toBe(600);
    // Well under the 48px minimum touch target.
    expect(TAP_MAX_DISTANCE_PX).toBeLessThan(48);
  });
});

describe('classifyPointerGesture', () => {
  it('a still, quick press is a tap', () => {
    expect(classifyPointerGesture(sample())).toBe('tap');
    expect(isTapGesture(sample())).toBe(true);
  });

  it('drift exactly at the distance threshold is a tap; one px beyond is a drag', () => {
    expect(classifyPointerGesture(sample({ endX: 100 + TAP_MAX_DISTANCE_PX }))).toBe('tap');
    expect(classifyPointerGesture(sample({ endX: 100 + TAP_MAX_DISTANCE_PX + 1 }))).toBe('drag');
    // Diagonal drift is measured euclidically (12-16-20 triangle > 16).
    expect(classifyPointerGesture(sample({ endX: 112, endY: 116 }))).toBe('drag');
    expect(classifyPointerGesture(sample({ endX: 108, endY: 108 }))).toBe('tap');
  });

  it('duration exactly at the threshold is a tap; beyond it is none (long-press)', () => {
    expect(classifyPointerGesture(sample({ endTimeMs: 1_000 + TAP_MAX_DURATION_MS }))).toBe('tap');
    expect(classifyPointerGesture(sample({ endTimeMs: 1_000 + TAP_MAX_DURATION_MS + 1 }))).toBe(
      'none',
    );
  });

  it('drift beyond the threshold is a drag however long it took', () => {
    expect(classifyPointerGesture(sample({ endX: 300, endTimeMs: 9_999 }))).toBe('drag');
  });

  it('multi-pointer and degenerate samples are never a tap', () => {
    expect(classifyPointerGesture(sample({ pointerCount: 2 }))).toBe('none');
    expect(classifyPointerGesture(sample({ pointerCount: 0 }))).toBe('none');
    expect(classifyPointerGesture(sample({ endX: Number.NaN }))).toBe('none');
    expect(classifyPointerGesture(sample({ startTimeMs: Number.POSITIVE_INFINITY }))).toBe('none');
    expect(classifyPointerGesture(sample({ endTimeMs: 999 }))).toBe('none');
  });

  it('custom thresholds apply, invalid ones fall back to the defaults', () => {
    expect(classifyPointerGesture(sample({ endX: 130, maxDistancePx: 40 }))).toBe('tap');
    expect(classifyPointerGesture(sample({ endX: 130 }))).toBe('drag');
    expect(classifyPointerGesture(sample({ endX: 117, maxDistancePx: Number.NaN }))).toBe('drag');
    expect(
      classifyPointerGesture(
        sample({ endTimeMs: 1_000 + TAP_MAX_DURATION_MS + 1, maxDurationMs: -5 }),
      ),
    ).toBe('none');
  });
});

// --- GestureArbiter (fake DOM element + structural controls fake) ---

type Listener = (event: PointerEvent) => void;

class FakeElement {
  readonly #listeners = new Map<string, Set<Listener>>();

  addEventListener(type: string, listener: Listener): void {
    const listeners = this.#listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener);
    this.#listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.#listeners.get(type)?.delete(listener);
  }

  listenerCount(type: string): number {
    return this.#listeners.get(type)?.size ?? 0;
  }

  dispatch(type: string, event: Partial<PointerEvent>): void {
    const full = {
      pointerId: 1,
      pointerType: 'touch',
      button: 0,
      isPrimary: true,
      clientX: 100,
      clientY: 100,
      timeStamp: 1_000,
      ...event,
    } as PointerEvent;
    for (const listener of [...(this.#listeners.get(type) ?? [])]) {
      listener(full);
    }
  }
}

function press(element: FakeElement, overrides: Partial<PointerEvent> = {}): void {
  element.dispatch('pointerdown', overrides);
}

function release(element: FakeElement, overrides: Partial<PointerEvent> = {}): void {
  element.dispatch('pointerup', overrides);
}

function makeArbiter(options: ConstructorParameters<typeof GestureArbiter>[1] = {}) {
  const element = new FakeElement();
  const controls: GestureControlsLike = { enabled: true };
  const taps: GestureTapEvent[] = [];
  const arbiter = new GestureArbiter(element as unknown as HTMLElement, {
    controls,
    onTap: (event) => taps.push(event),
    ...options,
  });
  return { element, controls, taps, arbiter };
}

describe('GestureArbiter mode rule', () => {
  it('defaults to view mode with controls enabled', () => {
    const { controls, arbiter } = makeArbiter();
    expect(arbiter.mode).toBe('view');
    expect(controls.enabled).toBe(true);
    arbiter.dispose();
  });

  it('interact mode disables controls; view re-enables them', () => {
    const { controls, arbiter } = makeArbiter({ mode: 'interact' });
    expect(controls.enabled).toBe(false);
    arbiter.setMode('view');
    expect(controls.enabled).toBe(true);
    arbiter.setMode('interact');
    expect(controls.enabled).toBe(false);
    arbiter.dispose();
  });

  it('coerces an invalid mode from an untyped caller to view', () => {
    const { controls, arbiter } = makeArbiter({
      mode: 'bogus' as never,
    });
    expect(arbiter.mode).toBe('view');
    expect(controls.enabled).toBe(true);
    arbiter.setMode('bogus' as never);
    expect(arbiter.mode).toBe('view');
    arbiter.dispose();
  });

  it('works without a controls object (classification only)', () => {
    const element = new FakeElement();
    const taps: GestureTapEvent[] = [];
    const arbiter = new GestureArbiter(element as unknown as HTMLElement, {
      onTap: (event) => taps.push(event),
    });
    press(element);
    release(element, { timeStamp: 1_100 });
    expect(taps).toHaveLength(1);
    arbiter.dispose();
  });
});

describe('GestureArbiter tap recognition', () => {
  it('emits a tap with release position, duration and distance', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { clientX: 100, clientY: 100, timeStamp: 1_000 });
    release(element, { clientX: 104, clientY: 103, timeStamp: 1_250 });
    expect(taps).toEqual([
      expect.objectContaining({
        clientX: 104,
        clientY: 103,
        durationMs: 250,
        distancePx: 5,
        pointerId: 1,
        pointerType: 'touch',
      }),
    ]);
    arbiter.dispose();
  });

  it('a drag beyond the distance threshold emits no tap, in either mode', () => {
    for (const mode of ['view', 'interact'] as const) {
      const { element, taps, arbiter } = makeArbiter({ mode });
      press(element, { timeStamp: 1_000 });
      release(element, { clientX: 200, timeStamp: 1_100 });
      expect(taps).toHaveLength(0);
      arbiter.dispose();
    }
  });

  it('a long press emits no tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { timeStamp: 1_000 });
    release(element, { timeStamp: 1_000 + TAP_MAX_DURATION_MS + 1 });
    expect(taps).toHaveLength(0);
    arbiter.dispose();
  });

  it('taps are recognised in interact mode too (controls off, tap on)', () => {
    const { element, controls, taps, arbiter } = makeArbiter({ mode: 'interact' });
    expect(controls.enabled).toBe(false);
    press(element, { timeStamp: 1_000 });
    release(element, { timeStamp: 1_100 });
    expect(taps).toHaveLength(1);
    arbiter.dispose();
  });

  it('custom thresholds from options are honoured', () => {
    const { element, taps, arbiter } = makeArbiter({ tapMaxDistancePx: 40 });
    expect(arbiter.tapMaxDistancePx).toBe(40);
    press(element, { timeStamp: 1_000 });
    release(element, { clientX: 130, timeStamp: 1_100 });
    expect(taps).toHaveLength(1);
    arbiter.dispose();
  });
});

describe('GestureArbiter cancellation', () => {
  it('a second pointer cancels the pending tap, even if it lifts first', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { pointerId: 1, timeStamp: 1_000 });
    press(element, { pointerId: 2, isPrimary: false, timeStamp: 1_050 });
    release(element, { pointerId: 2, timeStamp: 1_080 });
    release(element, { pointerId: 1, timeStamp: 1_100 });
    expect(taps).toHaveLength(0);
    arbiter.dispose();
  });

  it('pointercancel cancels the pending tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { timeStamp: 1_000 });
    element.dispatch('pointercancel', { timeStamp: 1_050 });
    release(element, { timeStamp: 1_100 });
    expect(taps).toHaveLength(0);
    arbiter.dispose();
  });

  it('switching mode mid-press cancels the pending tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { timeStamp: 1_000 });
    arbiter.setMode('interact');
    release(element, { timeStamp: 1_100 });
    expect(taps).toHaveLength(0);
    // A fresh press in the new mode still taps.
    press(element, { timeStamp: 2_000 });
    release(element, { timeStamp: 2_100 });
    expect(taps).toHaveLength(1);
    arbiter.dispose();
  });

  it('a non-primary-button press never starts a tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { pointerType: 'mouse', button: 2, timeStamp: 1_000 });
    release(element, { pointerType: 'mouse', button: 2, timeStamp: 1_100 });
    expect(taps).toHaveLength(0);
    arbiter.dispose();
  });

  it('a second pointer after a no-press first pointer starts no tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { pointerId: 1, pointerType: 'mouse', button: 2, timeStamp: 1_000 });
    press(element, { pointerId: 2, isPrimary: false, timeStamp: 1_050 });
    release(element, { pointerId: 2, timeStamp: 1_100 });
    release(element, { pointerId: 1, pointerType: 'mouse', button: 2, timeStamp: 1_150 });
    expect(taps).toHaveLength(0);
    arbiter.dispose();
  });

  it('releasing a different pointer does not complete the tap', () => {
    const { element, taps, arbiter } = makeArbiter();
    press(element, { pointerId: 1, timeStamp: 1_000 });
    release(element, { pointerId: 99, timeStamp: 1_050 });
    expect(taps).toHaveLength(0);
    release(element, { pointerId: 1, timeStamp: 1_100 });
    expect(taps).toHaveLength(1);
    arbiter.dispose();
  });
});

describe('GestureArbiter lifecycle', () => {
  it('dispose removes all listeners, is idempotent, and restores controls', () => {
    const { element, controls, taps, arbiter } = makeArbiter({ mode: 'interact' });
    expect(controls.enabled).toBe(false);
    const removeSpy = vi.spyOn(element, 'removeEventListener');
    arbiter.dispose();
    arbiter.dispose();
    expect(arbiter.isDisposed).toBe(true);
    expect(controls.enabled).toBe(true);
    expect(element.listenerCount('pointerdown')).toBe(0);
    expect(element.listenerCount('pointerup')).toBe(0);
    expect(element.listenerCount('pointercancel')).toBe(0);
    expect(removeSpy).toHaveBeenCalledTimes(3);
    // Dispatching after dispose reaches no listener and emits nothing.
    press(element, { timeStamp: 1_000 });
    release(element, { timeStamp: 1_100 });
    expect(taps).toHaveLength(0);
  });

  it('setMode after dispose is a no-op for the controls', () => {
    const { controls, arbiter } = makeArbiter();
    arbiter.dispose();
    arbiter.setMode('interact');
    expect(arbiter.mode).toBe('view');
    expect(controls.enabled).toBe(true);
  });
});
