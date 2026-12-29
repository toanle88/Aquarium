// Gesture-only procedural audio engine (issue #60, Phase 3).
// Implements docs/standards/web-audio.md: the AudioContext is created
// lazily inside unlock() — which main.ts calls only from a real user
// gesture (pointerdown) — never on load and never on a timer. All
// sounds are short oscillator voices through one master gain; the
// persisted save `muted` flag lands on that gain immediately (and on
// the pure SoundGate, so no new voice starts while muted). The
// context suspends on tab-hide and is closed on dispose (pagehide).
// Every failure is fail-soft: missing Web Audio, a rejected resume,
// or a throwing node makes the request a calm no-op, never a crash
// (zero-stress invariant). Dependency rules: main.ts (composition
// root) is the only importer; entities never import audio.
import { SOUND_NOTE_SPECS, SoundGate, isSoundEvent } from './sound-events.ts';
import type { SoundEvent } from './sound-events.ts';

/** Minimal structural subset of the Web Audio surface used here, so
 *  tests can inject a fake context (audibility is never unit-tested;
 *  lifecycle/gating logic is). Real `AudioContext` is cast to this
 *  at the single factory site below. */
export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, startTime: number): void;
  linearRampToValueAtTime(value: number, endTime: number): void;
  exponentialRampToValueAtTime(value: number, endTime: number): void;
  setTargetAtTime(value: number, startTime: number, timeConstant: number): void;
  cancelScheduledValues(cancelTime: number): void;
}

export interface AudioDestinationLike {
  readonly __audioDestinationBrand?: never;
}

export interface GainNodeLike {
  readonly gain: AudioParamLike;
  connect(destination: GainNodeLike | AudioDestinationLike): void;
  disconnect(): void;
}

export interface OscillatorNodeLike {
  type: string;
  readonly frequency: AudioParamLike;
  onended: (() => void) | null;
  connect(destination: GainNodeLike): void;
  disconnect(): void;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: AudioDestinationLike;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorNodeLike;
  resume(): Promise<void>;
  suspend(): Promise<void>;
  close(): Promise<void>;
}

export interface TankAudioOptions {
  /** Initial persisted mute from the loaded save (`muted`, #56/#58). */
  muted?: boolean;
  /** AudioContext factory, called only from unlock() (first gesture).
   *  Return null when Web Audio is unavailable. Test injection point. */
  createContext?: () => AudioContextLike | null;
  /** Millisecond clock for the voice gate. Default: performance.now. */
  now?: () => number;
}

function defaultCreateContext(): AudioContextLike | null {
  if (typeof AudioContext === 'undefined') {
    return null;
  }
  return new AudioContext() as unknown as AudioContextLike;
}

function defaultNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** Tiny gain floor for exponential ramps (exponential ramps cannot
 *  target or start from exactly 0). */
const GAIN_EPSILON = 0.001;
/** Master-gain ramp time constant (seconds) so muting/unmuting never
 *  clicks: the value settles within a few hundredths of a second. */
const MASTER_RAMP_TIME_CONSTANT_SECONDS = 0.01;
/** Stop oscillators a hair after their envelope ends so `onended`
 *  always fires and the gate slot is returned. */
const NOTE_STOP_TAIL_SECONDS = 0.02;

/**
 * Plays the recorded procedural sounds (docs/specs/audio.md) and
 * nothing else. Construction allocates nothing browser-side: no
 * context, no nodes — `unlock()` on the first user gesture does that.
 * `play()` before unlock, while suspended, while muted, at the voice
 * cap, or after dispose is a silent no-op returning false.
 */
export class TankAudio {
  readonly #gate: SoundGate;
  readonly #createContext: () => AudioContextLike | null;
  readonly #now: () => number;
  readonly #activeOscillators = new Set<OscillatorNodeLike>();
  #context: AudioContextLike | null = null;
  #masterGain: GainNodeLike | null = null;
  #unlocked = false;
  #disposed = false;

  constructor(options: TankAudioOptions = {}) {
    this.#gate = new SoundGate({ muted: options.muted ?? false });
    this.#createContext = options.createContext ?? defaultCreateContext;
    this.#now = options.now ?? defaultNow;
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** True once a user gesture has created/resumed the context. */
  get isUnlocked(): boolean {
    return this.#unlocked;
  }

  /** Whether an AudioContext exists yet (false until first gesture). */
  get hasContext(): boolean {
    return this.#context !== null;
  }

  get muted(): boolean {
    return this.#gate.muted;
  }

  /**
   * The gesture entry point — call ONLY from a real user-gesture
   * handler (main.ts wires this to `pointerdown`). Creates the
   * context on first call (master gain preset from the persisted
   * muted flag) and resumes it whenever it is not running. Safe to
   * call on every gesture; failures leave play silent and retry on
   * the next gesture. Never throws.
   */
  async unlock(): Promise<void> {
    if (this.#disposed) {
      return;
    }
    try {
      if (this.#context === null) {
        const context = this.#createContext();
        if (context === null) {
          return;
        }
        const masterGain = context.createGain();
        masterGain.gain.value = this.#gate.muted ? 0 : 1;
        masterGain.connect(context.destination);
        this.#context = context;
        this.#masterGain = masterGain;
      }
      this.#unlocked = true;
      if (this.#context.state !== 'running') {
        await this.#context.resume();
      }
    } catch {
      // No Web Audio / blocked resume: stay silent, retry next gesture.
    }
  }

  /**
   * Apply a persisted `muted` change immediately: the gate stops new
   * voices and the master gain ramps to 0 so any sounding voice goes
   * inaudible at once (no dangling audible oscillators). Works before
   * the context exists too — the flag is preset on creation.
   */
  setMuted(muted: boolean): void {
    this.#gate.setMuted(muted);
    if (this.#disposed || this.#context === null || this.#masterGain === null) {
      return;
    }
    try {
      const nowSeconds = this.#context.currentTime;
      const param = this.#masterGain.gain;
      param.cancelScheduledValues(nowSeconds);
      param.setTargetAtTime(muted ? 0 : 1, nowSeconds, MASTER_RAMP_TIME_CONSTANT_SECONDS);
    } catch {
      // A throwing audio graph must never crash play.
    }
  }

  /**
   * Request one recorded sound. Returns true when a voice started.
   * Silent no-op (false) before unlock, while the context is not
   * running (e.g. tab hidden), while muted, at the voice cap, inside
   * the per-event rate limit, or after dispose.
   */
  play(event: SoundEvent): boolean {
    if (
      this.#disposed ||
      !this.#unlocked ||
      this.#context === null ||
      this.#masterGain === null ||
      this.#context.state !== 'running' ||
      !isSoundEvent(event)
    ) {
      return false;
    }
    if (!this.#gate.tryStart(event, this.#now())) {
      return false;
    }
    const context = this.#context;
    const masterGain = this.#masterGain;
    const notes = SOUND_NOTE_SPECS[event];
    let remainingNotes = notes.length;
    let voiceFinished = false;
    const finishVoice = (): void => {
      if (!voiceFinished) {
        voiceFinished = true;
        this.#gate.finish();
      }
    };
    if (remainingNotes === 0) {
      finishVoice();
      return true;
    }
    try {
      const voiceStartSeconds = context.currentTime;
      for (const note of notes) {
        const oscillator = context.createOscillator();
        const noteGain = context.createGain();
        oscillator.type = note.waveform;
        const noteStart = voiceStartSeconds + note.delaySeconds;
        const noteEnd = noteStart + note.durationSeconds;
        oscillator.frequency.setValueAtTime(note.startHz, noteStart);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(note.endHz, 1), noteEnd);
        noteGain.gain.setValueAtTime(GAIN_EPSILON, noteStart);
        noteGain.gain.linearRampToValueAtTime(
          note.peakGain,
          noteStart + Math.min(0.01, note.durationSeconds / 4),
        );
        noteGain.gain.exponentialRampToValueAtTime(GAIN_EPSILON, noteEnd);
        oscillator.connect(noteGain);
        noteGain.connect(masterGain);
        oscillator.onended = (): void => {
          this.#activeOscillators.delete(oscillator);
          try {
            oscillator.disconnect();
            noteGain.disconnect();
          } catch {
            // Already gone; balancing the gate is what matters.
          }
          remainingNotes -= 1;
          if (remainingNotes <= 0) {
            finishVoice();
          }
        };
        oscillator.start(noteStart);
        oscillator.stop(noteEnd + NOTE_STOP_TAIL_SECONDS);
        this.#activeOscillators.add(oscillator);
      }
      return true;
    } catch {
      // Roll back: stop anything created for this voice, free the slot.
      finishVoice();
      return false;
    }
  }

  /**
   * Suspend the context (tab-hide). Play stays silent while suspended
   * and nothing auto-resumes afterwards: the next user gesture's
   * `unlock()` is the only resume path (autoplay policy). Never throws.
   */
  async suspend(): Promise<void> {
    if (this.#disposed || this.#context === null || this.#context.state !== 'running') {
      return;
    }
    try {
      await this.#context.suspend();
    } catch {
      // Best effort; a failed suspend must never crash play.
    }
  }

  /**
   * Stop all voices, disconnect the master gain, and close the
   * context. Idempotent; safe before unlock (nothing exists to close).
   * Wired to `pagehide` in main.ts per the lifecycle rules (#7).
   */
  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    for (const oscillator of this.#activeOscillators) {
      try {
        oscillator.onended = null;
        oscillator.stop();
        oscillator.disconnect();
      } catch {
        // Best effort cleanup only.
      }
    }
    this.#activeOscillators.clear();
    if (this.#masterGain !== null) {
      try {
        this.#masterGain.disconnect();
      } catch {
        // Best effort cleanup only.
      }
      this.#masterGain = null;
    }
    const context = this.#context;
    this.#context = null;
    this.#unlocked = false;
    if (context !== null) {
      try {
        void context.close().catch(() => undefined);
      } catch {
        // Best effort cleanup only.
      }
    }
  }
}
