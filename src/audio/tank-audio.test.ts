import { describe, expect, it } from 'vitest';

import { TankAudio } from './tank-audio.ts';
import type {
  AudioContextLike,
  AudioDestinationLike,
  GainNodeLike,
  OscillatorNodeLike,
} from './tank-audio.ts';

/** Lifecycle/gating coverage with a fake AudioContext boundary: real
 *  audibility is verified manually (Phase 3 gate #61); what is pinned
 *  here is gesture-only creation, mute, suspend, and disposal. */

class FakeParam {
  value = 0;
  readonly setValueCalls: Array<[number, number]> = [];
  readonly targetCalls: Array<[number, number, number]> = [];

  setValueAtTime(value: number, startTime: number): void {
    this.value = value;
    this.setValueCalls.push([value, startTime]);
  }

  linearRampToValueAtTime(value: number, _endTime: number): void {
    this.value = value;
  }

  exponentialRampToValueAtTime(value: number, _endTime: number): void {
    if (value <= 0) {
      throw new Error('exponential ramp target must be positive');
    }
    this.value = value;
  }

  setTargetAtTime(value: number, startTime: number, timeConstant: number): void {
    this.value = value;
    this.targetCalls.push([value, startTime, timeConstant]);
  }

  cancelScheduledValues(_cancelTime: number): void {
    // Recording only; nothing scheduled in the fake.
  }
}

class FakeGain implements GainNodeLike {
  readonly gain = new FakeParam();
  connectedTo: unknown = null;
  disconnectCount = 0;

  connect(destination: GainNodeLike | AudioDestinationLike): void {
    this.connectedTo = destination;
  }

  disconnect(): void {
    this.disconnectCount += 1;
  }
}

class FakeOscillator implements OscillatorNodeLike {
  type = '';
  readonly frequency = new FakeParam();
  onended: (() => void) | null = null;
  startedAt: number | null = null;
  stopped = false;
  disconnectCount = 0;

  connect(_destination: GainNodeLike): void {
    // Recording only.
  }

  disconnect(): void {
    this.disconnectCount += 1;
  }

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(_when?: number): void {
    this.stopped = true;
  }

  fireEnded(): void {
    this.onended?.();
  }
}

class FakeAudioContext implements AudioContextLike {
  state = 'suspended';
  currentTime = 10;
  readonly destination: AudioDestinationLike = {};
  readonly gains: FakeGain[] = [];
  readonly oscillators: FakeOscillator[] = [];
  closed = false;

  createGain(): GainNodeLike {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }

  createOscillator(): OscillatorNodeLike {
    const oscillator = new FakeOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }

  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.state = 'closed';
    this.closed = true;
    return Promise.resolve();
  }
}

function setup(muted = false) {
  const context = new FakeAudioContext();
  let factoryCalls = 0;
  let nowMs = 0;
  const audio = new TankAudio({
    muted,
    createContext: () => {
      factoryCalls += 1;
      return context;
    },
    now: () => nowMs,
  });
  return {
    audio,
    context,
    factoryCalls: () => factoryCalls,
    advanceNow: (ms: number) => {
      nowMs += ms;
    },
  };
}

describe('TankAudio gesture-only lifecycle', () => {
  it('creates no AudioContext on construction and stays silent before unlock', () => {
    const { audio, context, factoryCalls } = setup();
    expect(factoryCalls()).toBe(0);
    expect(audio.hasContext).toBe(false);
    expect(audio.play('feed-drop')).toBe(false);
    expect(context.oscillators).toHaveLength(0);
  });

  it('creates the context (once) and resumes only on unlock()', async () => {
    const { audio, context, factoryCalls } = setup();
    await audio.unlock();
    expect(factoryCalls()).toBe(1);
    expect(audio.hasContext).toBe(true);
    expect(audio.isUnlocked).toBe(true);
    expect(context.state).toBe('running');
    // Master gain (first gain created) is up and routed to destination.
    expect(context.gains[0].gain.value).toBe(1);
    expect(context.gains[0].connectedTo).toBe(context.destination);
    await audio.unlock();
    expect(factoryCalls()).toBe(1);
  });

  it('plays procedural voices from the note specs after unlock', async () => {
    const { audio, context, advanceNow } = setup();
    await audio.unlock();
    expect(audio.play('feed-drop')).toBe(true);
    expect(context.oscillators).toHaveLength(1);
    expect(context.oscillators[0].type).toBe('sine');
    expect(context.oscillators[0].startedAt).not.toBeNull();
    // The two-note chime creates two oscillators for one play() call.
    advanceNow(1_000);
    expect(audio.play('eat')).toBe(true);
    expect(context.oscillators).toHaveLength(3);
  });

  it('frees the gate slot when the last note of a voice ends', async () => {
    const { audio, context, advanceNow } = setup();
    await audio.unlock();
    expect(audio.play('eat')).toBe(true);
    context.oscillators[0].fireEnded();
    advanceNow(1_000);
    // Second note still sounding: no slot freed yet is internal, but
    // ending it must leave the engine able to play again.
    context.oscillators[1].fireEnded();
    expect(audio.play('eat')).toBe(true);
  });

  it('is a calm no-op when Web Audio is unavailable or the factory throws', async () => {
    const missing = new TankAudio({ createContext: () => null });
    await expect(missing.unlock()).resolves.toBeUndefined();
    expect(missing.hasContext).toBe(false);
    expect(missing.play('ui-tap')).toBe(false);

    const throwing = new TankAudio({
      createContext: () => {
        throw new Error('no audio hardware');
      },
    });
    await expect(throwing.unlock()).resolves.toBeUndefined();
    expect(throwing.play('ui-tap')).toBe(false);
  });
});

describe('TankAudio persisted mute', () => {
  it('presets the master gain to 0 from the initial muted flag', async () => {
    const { audio, context } = setup(true);
    await audio.unlock();
    expect(context.gains[0].gain.value).toBe(0);
    expect(audio.play('pearl-collect')).toBe(false);
    expect(context.oscillators).toHaveLength(0);
  });

  it('applies mute/unmute immediately through the master gain', async () => {
    const { audio, context } = setup();
    await audio.unlock();
    const master = context.gains[0];
    audio.setMuted(true);
    expect(audio.muted).toBe(true);
    expect(master.gain.targetCalls.at(-1)?.[0]).toBe(0);
    expect(audio.play('ui-tap')).toBe(false);
    audio.setMuted(false);
    expect(master.gain.targetCalls.at(-1)?.[0]).toBe(1);
    expect(audio.play('ui-tap')).toBe(true);
  });

  it('records a mute applied before creation and honors it later', async () => {
    const { audio, context } = setup();
    audio.setMuted(true);
    await audio.unlock();
    expect(context.gains[0].gain.value).toBe(0);
    expect(audio.play('eat')).toBe(false);
  });
});

describe('TankAudio suspend and dispose', () => {
  it('suspends on tab-hide and resumes only via a later unlock()', async () => {
    const { audio, context } = setup();
    await audio.unlock();
    expect(audio.play('feed-drop')).toBe(true);
    await audio.suspend();
    expect(context.state).toBe('suspended');
    expect(audio.play('feed-drop')).toBe(false);
    await audio.unlock();
    expect(context.state).toBe('running');
    expect(audio.play('ui-tap')).toBe(true);
  });

  it('disposes voices and context idempotently, then stays silent', async () => {
    const { audio, context } = setup();
    await audio.unlock();
    expect(audio.play('eat')).toBe(true);
    const oscillators = [...context.oscillators];
    audio.dispose();
    expect(audio.isDisposed).toBe(true);
    expect(context.closed).toBe(true);
    for (const oscillator of oscillators) {
      expect(oscillator.stopped).toBe(true);
      expect(oscillator.onended).toBeNull();
    }
    expect(context.gains[0].disconnectCount).toBeGreaterThan(0);
    audio.dispose();
    expect(audio.play('eat')).toBe(false);
    await audio.unlock();
    expect(audio.hasContext).toBe(false);
  });

  it('disposes safely before any unlock (nothing to close)', () => {
    const { audio, factoryCalls } = setup();
    audio.dispose();
    expect(factoryCalls()).toBe(0);
    expect(audio.isDisposed).toBe(true);
  });
});
