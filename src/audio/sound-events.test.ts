import { describe, expect, it } from 'vitest';

import {
  MAX_CONCURRENT_SOUND_VOICES,
  SOUND_EVENTS,
  SOUND_MIN_INTERVAL_MS,
  SOUND_NOTE_SPECS,
  SoundGate,
  isSoundEvent,
} from './sound-events.ts';
import type { SoundEvent } from './sound-events.ts';

describe('sound event map', () => {
  it('maps exactly the four recorded events', () => {
    expect([...SOUND_EVENTS].sort()).toEqual(['eat', 'feed-drop', 'pearl-collect', 'ui-tap']);
    for (const event of SOUND_EVENTS) {
      expect(isSoundEvent(event)).toBe(true);
      expect(SOUND_NOTE_SPECS[event].length).toBeGreaterThan(0);
      expect(SOUND_MIN_INTERVAL_MS[event]).toBeGreaterThan(0);
    }
  });

  it('gives every note gentle, valid procedural parameters', () => {
    for (const event of SOUND_EVENTS) {
      for (const note of SOUND_NOTE_SPECS[event]) {
        expect(note.waveform === 'sine' || note.waveform === 'triangle').toBe(true);
        expect(note.startHz).toBeGreaterThan(0);
        expect(note.endHz).toBeGreaterThan(0);
        expect(note.delaySeconds).toBeGreaterThanOrEqual(0);
        expect(note.durationSeconds).toBeGreaterThan(0);
        // Fixed kid-gentle peaks: never full volume.
        expect(note.peakGain).toBeGreaterThan(0);
        expect(note.peakGain).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('records the plop, chime, pop, and tap shapes from the spec', () => {
    const plop = SOUND_NOTE_SPECS['feed-drop'][0];
    expect(plop.endHz).toBeLessThan(plop.startHz);
    expect(SOUND_NOTE_SPECS.eat).toHaveLength(2);
    expect(SOUND_NOTE_SPECS.eat[1].delaySeconds).toBeGreaterThan(0);
    const pop = SOUND_NOTE_SPECS['pearl-collect'][0];
    expect(pop.durationSeconds).toBeLessThan(plop.durationSeconds);
    expect(SOUND_NOTE_SPECS['ui-tap'][0].peakGain).toBeLessThan(pop.peakGain);
  });

  it('recognizes only the recorded event names at runtime', () => {
    expect(isSoundEvent('eat')).toBe(true);
    expect(isSoundEvent('music')).toBe(false);
    expect(isSoundEvent(undefined)).toBe(false);
    expect(isSoundEvent(42)).toBe(false);
  });
});

describe('SoundGate', () => {
  it('starts unmuted sounds and balances finish()', () => {
    const gate = new SoundGate();
    expect(gate.muted).toBe(false);
    expect(gate.tryStart('eat', 1_000)).toBe(true);
    expect(gate.activeVoiceCount).toBe(1);
    gate.finish();
    expect(gate.activeVoiceCount).toBe(0);
    // Extra finishes never drive the count negative.
    gate.finish();
    expect(gate.activeVoiceCount).toBe(0);
  });

  it('blocks every start while initially muted, then unblocks', () => {
    const gate = new SoundGate({ muted: true });
    expect(gate.tryStart('ui-tap', 0)).toBe(false);
    expect(gate.activeVoiceCount).toBe(0);
    gate.setMuted(false);
    expect(gate.tryStart('ui-tap', 0)).toBe(true);
  });

  it('blocks new starts the moment mute is applied', () => {
    const gate = new SoundGate();
    expect(gate.tryStart('feed-drop', 0)).toBe(true);
    gate.setMuted(true);
    expect(gate.tryStart('pearl-collect', 10_000)).toBe(false);
    gate.setMuted(false);
    expect(gate.tryStart('pearl-collect', 10_000)).toBe(true);
  });

  it('caps concurrent voices against tap spam and frees slots on finish', () => {
    const gate = new SoundGate();
    const events: SoundEvent[] = ['feed-drop', 'eat', 'pearl-collect', 'ui-tap'];
    let now = 0;
    for (let index = 0; index < MAX_CONCURRENT_SOUND_VOICES; index += 1) {
      now += 1_000;
      expect(gate.tryStart(events[index % events.length], now)).toBe(true);
    }
    expect(gate.activeVoiceCount).toBe(MAX_CONCURRENT_SOUND_VOICES);
    // At cap: dropped, not queued.
    expect(gate.tryStart('eat', now + 10_000)).toBe(false);
    gate.finish();
    expect(gate.tryStart('eat', now + 10_000)).toBe(true);
  });

  it('rate-limits each event independently', () => {
    const gate = new SoundGate();
    expect(gate.tryStart('feed-drop', 1_000)).toBe(true);
    gate.finish();
    // Inside the feed-drop interval: dropped; other events unaffected.
    expect(gate.tryStart('feed-drop', 1_000 + SOUND_MIN_INTERVAL_MS['feed-drop'] - 1)).toBe(false);
    expect(gate.tryStart('ui-tap', 1_001)).toBe(true);
    gate.finish();
    expect(gate.tryStart('feed-drop', 1_000 + SOUND_MIN_INTERVAL_MS['feed-drop'])).toBe(true);
  });

  it('calmly rejects unknown events and non-finite clocks', () => {
    const gate = new SoundGate();
    expect(gate.tryStart('music' as SoundEvent, 0)).toBe(false);
    // A non-finite clock reads as 0 rather than throwing.
    expect(gate.tryStart('eat', Number.NaN)).toBe(true);
    expect(gate.activeVoiceCount).toBe(1);
  });

  it('honors a custom voice cap and falls back on an invalid one', () => {
    const capped = new SoundGate({ maxVoices: 1 });
    expect(capped.tryStart('eat', 0)).toBe(true);
    expect(capped.tryStart('ui-tap', 1_000)).toBe(false);
    const fallback = new SoundGate({ maxVoices: 0 });
    for (let index = 0; index < MAX_CONCURRENT_SOUND_VOICES; index += 1) {
      expect(fallback.tryStart(index % 2 === 0 ? 'eat' : 'ui-tap', index * 1_000)).toBe(true);
    }
  });
});
