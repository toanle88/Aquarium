/**
 * Allocation-free prototype sleeping-activity policy (issue #42).
 *
 * This is the fish-side half of the calm night/sleeping state: a single
 * activity factor scales steering speed and wag while a fish is asleep.
 * It is presentation only — sleeping is never a penalty (no sickness,
 * death, or lost progress, ROADMAP §3.2), and the state itself is driven
 * by the future Phase 3 Day/Night toggle, not persisted here.
 */

/**
 * Speed/wag multiplier while a fish is sleeping. Provisional playtest
 * tuning: slow enough to read as calm drifting, fast enough that the
 * fish still visibly swim; confirm at the Milestone 1 playtest.
 */
export const SLEEPING_ACTIVITY_SCALE = 0.4;

/**
 * Activity scale for a sleeping fish: `SLEEPING_ACTIVITY_SCALE` while
 * asleep, 1 while awake. A fish seeking a claimed pellet is never slowed
 * (`seekingFood`), so sleeping fish can always wake to feed (#40);
 * callers multiply this by the reduced-motion and hunger scales.
 */
export function fishSleepingActivityScale(sleeping: boolean, seekingFood = false): number {
  if (!sleeping || seekingFood) {
    return 1;
  }
  return SLEEPING_ACTIVITY_SCALE;
}
