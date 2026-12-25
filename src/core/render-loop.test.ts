// Pure-logic tests for the render loop (issue #7): delta clamping,
// pixel-ratio cap, resize math, visibility pause/resume, and lifecycle
// disposal. RAF/clock/document are injected fakes — no DOM, no Three.js
// rendering (per ROADMAP: Vitest covers pure logic only).
import { describe, expect, it, vi } from 'vitest';

import type { Entity } from './entity.ts';
import {
  MAX_DELTA_SECONDS,
  MAX_PIXEL_RATIO,
  RenderLoop,
  applyResize,
  cappedPixelRatio,
  clampDeltaSeconds,
} from './render-loop.ts';
import type { VisibilityDocumentLike } from './render-loop.ts';
import { isWebGL2Available } from './webgl.ts';

class FakeScheduler {
  readonly pending = new Map<number, (timestampMs: number) => void>();
  #nextId = 1;

  readonly request = (callback: (timestampMs: number) => void): number => {
    const id = this.#nextId++;
    this.pending.set(id, callback);
    return id;
  };

  readonly cancel = (frameId: number): void => {
    this.pending.delete(frameId);
  };

  /** Run one frame's worth of callbacks (loop reschedules inside). */
  runFrame(timestampMs: number): void {
    const callbacks = [...this.pending.values()];
    this.pending.clear();
    for (const callback of callbacks) {
      callback(timestampMs);
    }
  }
}

class FakeVisibilityDocument implements VisibilityDocumentLike {
  hidden = false;
  readonly #listeners = new Set<() => void>();

  addEventListener(_type: 'visibilitychange', listener: () => void): void {
    this.#listeners.add(listener);
  }

  removeEventListener(_type: 'visibilitychange', listener: () => void): void {
    this.#listeners.delete(listener);
  }

  get listenerCount(): number {
    return this.#listeners.size;
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    for (const listener of this.#listeners) {
      listener();
    }
  }
}

class RecordingEntity implements Entity {
  readonly dts: number[] = [];
  disposeCount = 0;

  update(dt: number): void {
    this.dts.push(dt);
  }

  dispose(): void {
    this.disposeCount += 1;
  }
}

function makeLoop(scheduler = new FakeScheduler()) {
  const onFrame = vi.fn();
  const loop = new RenderLoop({
    onFrame,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
  });
  return { loop, onFrame, scheduler };
}

describe('clampDeltaSeconds', () => {
  it('passes normal deltas and clamps stalls to the max', () => {
    expect(clampDeltaSeconds(0.016)).toBe(0.016);
    expect(clampDeltaSeconds(1)).toBe(MAX_DELTA_SECONDS);
    expect(MAX_DELTA_SECONDS).toBe(0.05);
  });

  it('turns invalid deltas into 0', () => {
    for (const bad of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(clampDeltaSeconds(bad)).toBe(0);
    }
  });
});

describe('cappedPixelRatio', () => {
  it('caps at Math.min(devicePixelRatio, 2)', () => {
    expect(MAX_PIXEL_RATIO).toBe(2);
    expect(cappedPixelRatio(3)).toBe(2);
    expect(cappedPixelRatio(1.5)).toBe(1.5);
    expect(cappedPixelRatio(1)).toBe(1);
  });

  it('falls back to 1 for invalid ratios', () => {
    for (const bad of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(cappedPixelRatio(bad)).toBe(1);
    }
  });
});

describe('applyResize', () => {
  it('sets capped pixel ratio, size, and camera aspect', () => {
    const renderer = { setPixelRatio: vi.fn(), setSize: vi.fn() };
    const camera = { aspect: 0, updateProjectionMatrix: vi.fn() };
    applyResize(renderer, camera, 1000, 500, 3);
    expect(camera.aspect).toBe(2);
    expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(1);
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2);
    expect(renderer.setSize).toHaveBeenCalledWith(1000, 500, false);
  });

  it('never produces a NaN/Infinity aspect for degenerate sizes', () => {
    const renderer = { setPixelRatio: vi.fn(), setSize: vi.fn() };
    const camera = { aspect: 0, updateProjectionMatrix: vi.fn() };
    applyResize(renderer, camera, 0, 0, Number.NaN);
    expect(camera.aspect).toBe(1);
    expect(renderer.setSize).toHaveBeenCalledWith(1, 1, false);
  });
});

describe('RenderLoop frames', () => {
  it('updates entities with dt seconds: 0 first frame, then clamped', () => {
    const { loop, onFrame, scheduler } = makeLoop();
    const entity = new RecordingEntity();
    expect(loop.addEntity(entity)).toBe(true);
    loop.start();
    scheduler.runFrame(100);
    scheduler.runFrame(116); // +16ms
    scheduler.runFrame(1116); // +1000ms stall → clamped
    expect(entity.dts).toEqual([0, 0.016, MAX_DELTA_SECONDS]);
    expect(onFrame).toHaveBeenCalledTimes(3);
    loop.dispose();
  });

  it('stop() halts frames but keeps entities for a later start()', () => {
    const { loop, scheduler } = makeLoop();
    const entity = new RecordingEntity();
    loop.addEntity(entity);
    loop.start();
    scheduler.runFrame(0);
    loop.stop();
    expect(scheduler.pending.size).toBe(0);
    scheduler.runFrame(16);
    expect(entity.dts).toEqual([0]);
    loop.start();
    scheduler.runFrame(5000); // clock reset: dt restarts at 0, no spike
    expect(entity.dts).toEqual([0, 0]);
    loop.dispose();
  });

  it('removeEntity unregisters without disposing (caller owns it)', () => {
    const { loop, scheduler } = makeLoop();
    const entity = new RecordingEntity();
    loop.addEntity(entity);
    expect(loop.removeEntity(entity)).toBe(true);
    expect(loop.removeEntity(entity)).toBe(false);
    loop.start();
    scheduler.runFrame(0);
    loop.dispose();
    expect(entity.dts).toEqual([]);
    expect(entity.disposeCount).toBe(0);
  });
});

describe('RenderLoop pause on hidden tab', () => {
  it('pause() cancels the pending frame; resume() restarts with dt=0', () => {
    const { loop, scheduler } = makeLoop();
    const entity = new RecordingEntity();
    loop.addEntity(entity);
    loop.start();
    scheduler.runFrame(0);
    scheduler.runFrame(16);
    loop.pause();
    expect(loop.isPaused).toBe(true);
    expect(scheduler.pending.size).toBe(0);
    scheduler.runFrame(1000);
    expect(entity.dts).toEqual([0, 0.016]);
    loop.resume();
    scheduler.runFrame(10_000); // long hidden gap must not spike dt
    scheduler.runFrame(10_016);
    expect(entity.dts).toEqual([0, 0.016, 0, 0.016]);
    loop.dispose();
  });

  it('visibilitychange hidden pauses and visible resumes; dispose detaches', () => {
    const { loop, scheduler } = makeLoop();
    const entity = new RecordingEntity();
    const doc = new FakeVisibilityDocument();
    loop.addEntity(entity);
    loop.attachVisibility(doc);
    loop.start();
    scheduler.runFrame(0);
    doc.setHidden(true);
    expect(loop.isPaused).toBe(true);
    expect(scheduler.pending.size).toBe(0);
    scheduler.runFrame(50);
    expect(entity.dts).toEqual([0]);
    doc.setHidden(false);
    expect(loop.isPaused).toBe(false);
    scheduler.runFrame(5000);
    expect(entity.dts).toEqual([0, 0]);
    loop.dispose();
    expect(doc.listenerCount).toBe(0);
    doc.setHidden(true);
    expect(loop.isDisposed).toBe(true);
  });
});

describe('RenderLoop dispose', () => {
  it('disposes every entity exactly once and cancels RAF', () => {
    const { loop, scheduler } = makeLoop();
    const a = new RecordingEntity();
    const b = new RecordingEntity();
    loop.addEntity(a);
    loop.addEntity(b);
    loop.start();
    scheduler.runFrame(0);
    loop.dispose();
    loop.dispose(); // idempotent
    expect(a.disposeCount).toBe(1);
    expect(b.disposeCount).toBe(1);
    expect(scheduler.pending.size).toBe(0);
    expect(loop.entityCount).toBe(0);
    scheduler.runFrame(16);
    expect(a.dts).toEqual([0]); // no update after dispose
  });

  it('an entity added after dispose is disposed immediately, not leaked', () => {
    const { loop } = makeLoop();
    loop.dispose();
    const late = new RecordingEntity();
    expect(loop.addEntity(late)).toBe(false);
    expect(late.disposeCount).toBe(1);
  });

  it('start() after dispose() is a no-op', () => {
    const { loop, scheduler } = makeLoop();
    loop.dispose();
    loop.start();
    expect(loop.isRunning).toBe(false);
    expect(scheduler.pending.size).toBe(0);
  });
});

describe('isWebGL2Available', () => {
  it('is true only when a webgl2 context is created', () => {
    expect(isWebGL2Available(() => ({}))).toBe(true);
    expect(isWebGL2Available(() => null)).toBe(false);
  });

  it('never throws when context creation throws', () => {
    expect(
      isWebGL2Available(() => {
        throw new Error('no webgl');
      }),
    ).toBe(false);
  });

  it('asks specifically for webgl2 (current Three.js requirement)', () => {
    const seen: string[] = [];
    isWebGL2Available((type) => {
      seen.push(type);
      return {};
    });
    expect(seen).toEqual(['webgl2']);
  });
});
