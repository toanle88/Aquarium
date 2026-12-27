/**
 * Allocation-free prototype hunger-cue policy (issue #41).
 *
 * This is in-memory only: hunger state lives on the fish entity, is
 * reset by eating, and is never persisted (persisting fed state is
 * Phase 3 save work). The cue is information, never a penalty — there is
 * no sickness, death, or lost progress attached to it (ROADMAP §3.2).
 */

import { clampDeltaSeconds } from '@/core/render-loop.ts';

/**
 * Seconds a prototype fish may go unfed before the hunger cue appears.
 * Provisional playtest tuning: long enough not to nag during short play,
 * short enough for a playtester to actually see the cue; confirm at the
 * Milestone 1 playtest.
 */
export const HUNGER_INTERVAL_SECONDS = 45;

/** Wander speed multiplier while the hunger cue is showing. */
export const HUNGER_SLOWED_SPEED_SCALE = 0.55;

const EPSILON = 1e-9;

/** Mutable numeric hunger state reused by the fish hot loop. */
export interface FishHungerState {
  /** Seconds since the fish last ate, clamped per frame like steering. */
  secondsSinceFed: number;
  /** True once `secondsSinceFed` reaches `HUNGER_INTERVAL_SECONDS`. */
  hasHungerCue: boolean;
}

/** A freshly spawned fish starts fed: no cue, full wander speed. */
export function createFishHungerState(): FishHungerState {
  return { secondsSinceFed: 0, hasHungerCue: false };
}

/**
 * Advance the unfed timer by one clamped frame step. Non-finite or
 * negative steps advance nothing (via `clampDeltaSeconds`), so tab-hide
 * and stall spikes cannot trigger the cue early.
 */
export function advanceFishHunger(state: FishHungerState, deltaSeconds: number): void {
  state.secondsSinceFed += clampDeltaSeconds(deltaSeconds);
  state.hasHungerCue = state.secondsSinceFed >= HUNGER_INTERVAL_SECONDS - EPSILON;
}

/** Eating resets the timer and clears the cue (positive-only event). */
export function resetFishHunger(state: FishHungerState): void {
  state.secondsSinceFed = 0;
  state.hasHungerCue = false;
}

/**
 * Wander speed scale for the hunger cue. A hungry fish still swims at
 * its normal speed toward a claimed pellet (`seekingFood`), so the cue
 * invites feeding instead of trapping the fish away from food. Callers
 * multiply this by the reduced-motion scale from `fish-wag.ts`.
 */
export function fishHungerSpeedScale(state: FishHungerState, seekingFood = false): number {
  if (seekingFood || !state.hasHungerCue) {
    return 1;
  }
  return HUNGER_SLOWED_SPEED_SCALE;
}
