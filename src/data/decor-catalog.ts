import type { DecorDef } from '@/types/index.ts';

// Static decoration catalog entries (Phase 4, #73). These are real
// catalog entries, not temporary entity constants: the stable ids are
// already referenced by the Phase 4 starter inventory (#72) and by
// saved decorations. Prices are provisional until the Phase 5 shop
// pass (like the fish prices) and are not charged in Phase 4. Meshes
// are procedural primitives built from these fields — no .glb assets.
export const DECOR_DEFS: readonly DecorDef[] = [
  {
    id: 'pebble-cluster',
    displayName: 'Pebble Cluster',
    priceCoins: 25,
    layer: 'foreground',
    collisionRadius: 0.6,
    defaultScale: 1,
    meshStyle: 'pebble',
    primaryColor: 0x8f9aa8,
    secondaryColor: 0x74808f,
    height: 0.5,
  },
  {
    id: 'moss-rock',
    displayName: 'Moss Rock',
    priceCoins: 60,
    layer: 'midground',
    collisionRadius: 0.9,
    defaultScale: 1,
    meshStyle: 'rock',
    primaryColor: 0x7c8a94,
    secondaryColor: 0x5da85f,
    height: 1,
  },
  {
    id: 'driftwood',
    displayName: 'Driftwood',
    priceCoins: 80,
    layer: 'midground',
    collisionRadius: 1,
    defaultScale: 1,
    meshStyle: 'driftwood',
    primaryColor: 0x9c6f45,
    secondaryColor: 0x7a5330,
    height: 0.75,
  },
  {
    id: 'grass-tuft',
    displayName: 'Grass Tuft',
    priceCoins: 30,
    layer: 'foreground',
    collisionRadius: 0.42,
    defaultScale: 1,
    meshStyle: 'grass',
    primaryColor: 0x3f9e57,
    secondaryColor: 0x79c96f,
    height: 0.85,
    sway: { amplitudeRadians: 0.13, frequencyHz: 0.55 },
  },
  {
    id: 'stem-plant',
    displayName: 'Stem Plant',
    priceCoins: 45,
    layer: 'background',
    collisionRadius: 0.45,
    defaultScale: 1,
    meshStyle: 'stem',
    primaryColor: 0x2f8f66,
    secondaryColor: 0x63b57e,
    height: 2.3,
    sway: { amplitudeRadians: 0.09, frequencyHz: 0.4 },
  },
];

/** Look up one catalog entry by its stable id (saved `type`). */
export function getDecorDef(id: string): DecorDef | undefined {
  return DECOR_DEFS.find((definition) => definition.id === id);
}
