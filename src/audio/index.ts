// Procedural Web Audio layer (issue #60, Phase 3). Only the
// composition root in main.ts imports this layer; entities/systems/
// world never import audio (see docs/ARCHITECTURE.md dependency
// rules). The pure event map/gate live in sound-events.ts; the
// browser engine is tank-audio.ts.
export {
  MAX_CONCURRENT_SOUND_VOICES,
  SOUND_EVENTS,
  SOUND_MIN_INTERVAL_MS,
  SOUND_NOTE_SPECS,
  SoundGate,
  isSoundEvent,
} from './sound-events.ts';
export type { SoundEvent, SoundNoteSpec } from './sound-events.ts';
export { TankAudio } from './tank-audio.ts';
export type {
  AudioContextLike,
  AudioDestinationLike,
  AudioParamLike,
  GainNodeLike,
  OscillatorNodeLike,
  TankAudioOptions,
} from './tank-audio.ts';
