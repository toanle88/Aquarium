import type { FishDef } from '@/types/index.ts';

// These are real catalog entries, not temporary entity constants. Prices and
// earn rates are provisional until the Phase 5 economy/shop pass; the stable
// ids are already safe for the Phase 3 starter-tank save data.
export const FISH_DEFS: readonly FishDef[] = [
  {
    id: 'clownfish',
    displayName: 'Clownfish',
    priceCoins: 50,
    earnRatePerMinute: 2,
    defaultSize: 1,
    meshStyle: 'round',
    bodyColor: 0xf47a45,
    accentColor: 0xf8e8d0,
    swim: {
      maxSpeed: 1.7,
      maxTurnRate: 2.4,
      bodyExtent: { x: 1.45, y: 0.72, z: 0.6 },
    },
    funFact: 'Clownfish can make a cosy home among sea anemones.',
  },
  {
    id: 'neon-tetra',
    displayName: 'Neon Tetra',
    priceCoins: 35,
    earnRatePerMinute: 1,
    defaultSize: 0.85,
    meshStyle: 'slender',
    bodyColor: 0x4ec7d8,
    accentColor: 0xf2d45c,
    swim: {
      maxSpeed: 1.5,
      maxTurnRate: 2.8,
      bodyExtent: { x: 1.6, y: 0.55, z: 0.45 },
    },
    funFact: 'Neon tetras like to sparkle and explore together.',
  },
];

/** The two species used by the code-spawned Phase 2 prototype tank. */
export const PROTOTYPE_FISH_DEFS: readonly FishDef[] = FISH_DEFS.filter(
  (definition) => definition.id === 'clownfish' || definition.id === 'neon-tetra',
);
