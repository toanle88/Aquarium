import { describe, expect, it } from 'vitest';

import {
  FEED_EAT_RADIUS,
  activateFeedingPellet,
  advanceFeedingPellet,
  claimFeedingPellet,
  completeFeedingEat,
  createFeedingPelletState,
  findNearestAvailablePellet,
  isWithinFeedingEatRadius,
} from './fish-feeding.ts';

const fish = { id: 'fish-a', x: 0, y: 2, z: 0 };

describe('fish feeding rules', () => {
  it('sinks active pellets slowly and expires them at the safe floor', () => {
    const pellet = createFeedingPelletState(1);
    activateFeedingPellet(pellet, 0, 1.2, 0);

    expect(advanceFeedingPellet(pellet, 0.05)).toBe(false);
    expect(pellet.y).toBeCloseTo(1.179);
    let expired = false;
    for (let index = 0; index < 30; index += 1) {
      expired = advanceFeedingPellet(pellet, 0.05);
      if (expired) {
        break;
      }
    }
    expect(expired).toBe(true);
    expect(pellet.y).toBeCloseTo(0.6);
  });

  it('chooses the nearest available pellet and ignores claimed or inactive pellets', () => {
    const near = createFeedingPelletState(1);
    const far = createFeedingPelletState(2);
    const claimed = createFeedingPelletState(3);
    activateFeedingPellet(near, 0.5, 2, 0);
    activateFeedingPellet(far, 2, 2, 0);
    activateFeedingPellet(claimed, 0.1, 2, 0);
    claimed.claimedFishId = 'fish-b';

    expect(findNearestAvailablePellet(fish, [far, claimed, near])).toBe(2);
    expect(findNearestAvailablePellet({ ...fish, x: 20 }, [near])).toBe(-1);
  });

  it('allows one fish to claim a pellet, while repeated claims by that fish are idempotent', () => {
    const pellet = createFeedingPelletState(1);
    activateFeedingPellet(pellet, 0, 2, 0);

    expect(claimFeedingPellet(pellet, 'fish-a')).toBe(true);
    expect(claimFeedingPellet(pellet, 'fish-a')).toBe(true);
    expect(claimFeedingPellet(pellet, 'fish-b')).toBe(false);
    expect(pellet.claimedFishId).toBe('fish-a');
  });

  it('requires the claimant and eat radius before releasing a pellet', () => {
    const pellet = createFeedingPelletState(1);
    activateFeedingPellet(pellet, 0, 2, 0);
    claimFeedingPellet(pellet, fish.id);

    expect(isWithinFeedingEatRadius({ ...fish, x: FEED_EAT_RADIUS + 0.01 }, pellet)).toBe(false);
    expect(isWithinFeedingEatRadius(fish, pellet)).toBe(true);
    expect(completeFeedingEat(pellet, 'fish-b')).toBe(false);
    expect(completeFeedingEat(pellet, fish.id)).toBe(true);
    expect(pellet.active).toBe(false);
  });

  it('does not advance or claim inactive pellets', () => {
    const pellet = createFeedingPelletState(1);

    expect(advanceFeedingPellet(pellet, 0.05)).toBe(false);
    expect(claimFeedingPellet(pellet, fish.id)).toBe(false);
    expect(findNearestAvailablePellet(fish, [pellet])).toBe(-1);
  });
});
