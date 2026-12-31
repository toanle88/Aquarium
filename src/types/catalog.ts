// Static catalog definition shapes — the ONE obvious location for
// FishDef/DecorDef (issue #4). Catalog *entries* (the actual prices, earn
// rates, sizes) live in src/data/; these interfaces only describe their
// shape, so data/ may import the types/ foundation without a cycle
// (types/ itself imports nothing).
//
// A FishDef/DecorDef is a static definition. It is distinct from a live
// runtime fish/decoration entity (src/entities/, issue #7), which
// references its def by id and holds position/velocity/mesh state.

/** The 3 aquascaping layers from ROADMAP §3.3. */
export type DecorLayer = 'foreground' | 'midground' | 'background';

/** Static definition of one purchasable fish species. */
export interface FishDef {
  /** Stable catalog id; saved fish reference it as `species`. */
  id: string;
  /** Kid/parent-facing label shown in the shop (Phase 5). */
  displayName: string;
  /** Price in coins. Never a real-money price. */
  priceCoins: number;
  /** Positive-only pearl/coin generation this species contributes, per minute. */
  earnRatePerMinute: number;
  /** Default overall scale of the live fish mesh relative to 1. */
  defaultSize: number;
  /** Procedural mesh silhouette used by live fish entities. */
  meshStyle: FishMeshStyle;
  /** Base body colour for the procedural mesh. */
  bodyColor: number;
  /** Accent colour for the tail and fins. */
  accentColor: number;
  /** Autonomous movement tuning and conservative body bounds. */
  swim: FishSwimProfile;
  /** Optional kid-friendly fun fact for the shop/collection (Phase 5/6). */
  funFact?: string;
}

/** Procedural silhouettes available to the prototype fish catalog. */
export type FishMeshStyle = 'round' | 'slender';

/** Movement tuning and conservative half-extents for one fish silhouette. */
export interface FishSwimProfile {
  /** Maximum centre-of-mass speed in world units per second. */
  maxSpeed: number;
  /** Maximum facing turn rate in radians per second. */
  maxTurnRate: number;
  /** Half-extents of the rendered fish at scale 1, used for safe bounds. */
  bodyExtent: {
    x: number;
    y: number;
    z: number;
  };
}

/** Procedural silhouettes available to the decor catalog (#73). */
export type DecorMeshStyle = 'pebble' | 'rock' | 'driftwood' | 'grass' | 'stem';

/** Gentle current sway for plant decor, applied per instance (#73). */
export interface DecorSwayProfile {
  /** Peak sway angle in radians at scale 1 (normal motion). */
  amplitudeRadians: number;
  /** Base sway cadence in cycles per second (normal motion). */
  frequencyHz: number;
}

/** Static definition of one decoration item. */
export interface DecorDef {
  /** Stable catalog id; saved decorations reference it as `type`. */
  id: string;
  /** Kid/parent-facing label shown in decorate mode (Phase 4). */
  displayName: string;
  /** Price in coins. Never a real-money price. */
  priceCoins: number;
  /** Which of the 3 aquascaping layers this item belongs to. */
  layer: DecorLayer;
  /** Circular floor-collision radius around the item's base. */
  collisionRadius: number;
  /** Default overall scale when first placed. */
  defaultScale: number;
  /** Procedural mesh silhouette used by live decor entities. */
  meshStyle: DecorMeshStyle;
  /** Main colour for the procedural mesh. */
  primaryColor: number;
  /** Secondary colour (accents, moss, leaves) for the procedural mesh. */
  secondaryColor: number;
  /** Rendered height at scale 1, above the tank floor. */
  height: number;
  /** Swaying-plant profile; absent for static items (rocks, driftwood). */
  sway?: DecorSwayProfile;
}
