// Procedural sound event map + tap-spam voice gate (issue #60,
// Phase 3). Pure logic only: the note specs below describe the gentle
// synthesized sounds, and `SoundGate` decides whether a requested
// sound may start (muted / voice cap / per-event rate limit). The
// browser engine in `tank-audio.ts` interprets these specs with real
// Web Audio nodes — this module never touches `AudioContext`, the
// DOM, or any browser API, so Vitest covers it directly (repo rule:
// pure logic only; audibility itself is never unit-tested).
//
// The recorded event map (what triggers each sound in the game) is
// specified in docs/specs/audio.md; these note specs are its
// executable form. Keep volumes gentle: fixed peaks, no user data.

/** Sounds the game may request. The complete recorded event map. */
export type SoundEvent = 'feed-drop' | 'eat' | 'pearl-collect' | 'ui-tap';

/** Every sound event, in map order. */
export const SOUND_EVENTS: readonly SoundEvent[] = ['feed-drop', 'eat', 'pearl-collect', 'ui-tap'];

/** One oscillator note of a procedural sound. Frequencies are the
 *  start/end of a short pitch glide; `peakGain` is a fixed,
 *  kid-gentle amplitude in `[0, 1]` reached instantly then faded. */
export interface SoundNoteSpec {
  readonly waveform: 'sine' | 'triangle';
  readonly startHz: number;
  readonly endHz: number;
  /** Delay from the sound's start, in seconds (≥ 0). */
  readonly delaySeconds: number;
  /** Total note length in seconds (> 0). */
  readonly durationSeconds: number;
  /** Peak gain of this note's own envelope, in `(0, 1]`. */
  readonly peakGain: number;
}

/**
 * The recorded procedural sounds (no audio asset files, #60):
 * - `feed-drop`: a water plop — one sine sweeping down.
 * - `eat`: a happy two-note chime.
 * - `pearl-collect`: a soft pop — one short downward sine blip.
 * - `ui-tap`: a quiet triangle tick for HUD toggle clicks.
 */
export const SOUND_NOTE_SPECS: Readonly<Record<SoundEvent, readonly SoundNoteSpec[]>> = {
  'feed-drop': [
    {
      waveform: 'sine',
      startHz: 540,
      endHz: 160,
      delaySeconds: 0,
      durationSeconds: 0.18,
      peakGain: 0.35,
    },
  ],
  eat: [
    {
      waveform: 'sine',
      startHz: 880,
      endHz: 880,
      delaySeconds: 0,
      durationSeconds: 0.22,
      peakGain: 0.18,
    },
    {
      waveform: 'sine',
      startHz: 1318.5,
      endHz: 1318.5,
      delaySeconds: 0.09,
      durationSeconds: 0.26,
      peakGain: 0.16,
    },
  ],
  'pearl-collect': [
    {
      waveform: 'sine',
      startHz: 720,
      endHz: 320,
      delaySeconds: 0,
      durationSeconds: 0.12,
      peakGain: 0.28,
    },
  ],
  'ui-tap': [
    {
      waveform: 'triangle',
      startHz: 620,
      endHz: 520,
      delaySeconds: 0,
      durationSeconds: 0.06,
      peakGain: 0.12,
    },
  ],
};

/**
 * Minimum milliseconds between starts of the same sound. Rapid tap
 * spam is dropped, never queued, so feeding/pearl tapping fastest
 * finger cannot stack overlapping voices (issue #60 voice cap).
 */
export const SOUND_MIN_INTERVAL_MS: Readonly<Record<SoundEvent, number>> = {
  'feed-drop': 120,
  eat: 150,
  'pearl-collect': 120,
  'ui-tap': 80,
};

/** Hard cap on simultaneously sounding voices (one per `play()` call,
 *  however many notes it contains). Excess requests are dropped. */
export const MAX_CONCURRENT_SOUND_VOICES = 8;

/** Runtime guard for defensive callers (untyped event names). */
export function isSoundEvent(value: unknown): value is SoundEvent {
  return (
    value === 'feed-drop' || value === 'eat' || value === 'pearl-collect' || value === 'ui-tap'
  );
}

/**
 * Pure start gate for procedural sounds. One `tryStart` per requested
 * sound; the caller must pair each successful start with exactly one
 * `finish()` when that voice's last note ends (the engine does this
 * from the oscillators' `onended`). Muting blocks every new start
 * immediately — already-sounding voices are silenced by the engine's
 * master gain, so nothing dangles audibly. All methods are total and
 * never throw on odd inputs (zero-stress invariant).
 */
export class SoundGate {
  #muted: boolean;
  readonly #maxVoices: number;
  #activeVoices = 0;
  readonly #lastStartedAtMs: Partial<Record<SoundEvent, number>> = {};

  constructor(options: { muted?: boolean; maxVoices?: number } = {}) {
    this.#muted = options.muted ?? false;
    const maxVoices = options.maxVoices ?? MAX_CONCURRENT_SOUND_VOICES;
    this.#maxVoices =
      Number.isFinite(maxVoices) && maxVoices > 0
        ? Math.floor(maxVoices)
        : MAX_CONCURRENT_SOUND_VOICES;
  }

  get muted(): boolean {
    return this.#muted;
  }

  get activeVoiceCount(): number {
    return this.#activeVoices;
  }

  /** Apply the persisted mute flag. Never affects already-counted
   *  voices (their `finish()` calls still balance); it only gates
   *  new starts. */
  setMuted(muted: boolean): void {
    this.#muted = muted === true;
  }

  /**
   * Ask to start `event` at `nowMs` (a monotonic-ish clock the caller
   * supplies, e.g. `performance.now()`). Returns true — and counts
   * one active voice — only when unmuted, under the voice cap, and
   * past this event's minimum interval. Every rejection is a calm
   * drop: nothing is queued for later playback.
   */
  tryStart(event: SoundEvent, nowMs: number): boolean {
    if (this.#muted || !isSoundEvent(event)) {
      return false;
    }
    if (this.#activeVoices >= this.#maxVoices) {
      return false;
    }
    const now = Number.isFinite(nowMs) ? nowMs : 0;
    const lastStartedAtMs = this.#lastStartedAtMs[event];
    if (lastStartedAtMs !== undefined && now - lastStartedAtMs < SOUND_MIN_INTERVAL_MS[event]) {
      return false;
    }
    this.#lastStartedAtMs[event] = now;
    this.#activeVoices += 1;
    return true;
  }

  /** Balance one successful `tryStart` when its voice has ended.
   *  Extra calls are harmless (the count never goes below zero). */
  finish(): void {
    if (this.#activeVoices > 0) {
      this.#activeVoices -= 1;
    }
  }
}
