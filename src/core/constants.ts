// Shared tank constants — the one obvious location every layer imports
// tank dimensions from (issue #4). Tunable/catalog values (prices, earn
// rates, species sizes) do NOT belong here; they live in src/data/.
//
// Coordinate frame (contract for world/, entities/, systems/):
// - Units are world units (metres in-fiction).
// - The tank floor is the plane y = TANK_FLOOR_Y (0); decorations are
//   raycast onto y = 0 so they never float (ROADMAP §3.3).
// - x/z are centred on 0: the tank spans x in [-TANK_WIDTH/2, +TANK_WIDTH/2]
//   and z in [-TANK_DEPTH/2, +TANK_DEPTH/2].
// - The water surface is at y = TANK_HEIGHT.

/** Inner width of the tank along x. */
export const TANK_WIDTH = 10;

/** Inner height of the tank: floor (y=0) to water surface. */
export const TANK_HEIGHT = 6;

/** Inner depth of the tank along z. */
export const TANK_DEPTH = 6;

/** Wall-avoidance margin: fish/decorations keep this far from the glass. */
export const SAFE_MARGIN = 0.6;

/** Y of the tank floor plane. Decorations sit on this plane. */
export const TANK_FLOOR_Y = 0;

// Derived safe bounds: the region inside the tank shrunk by SAFE_MARGIN on
// every side. Steering/wall-avoidance clamps positions to these; they must
// stay positive and inside the tank (see constants.test.ts).

export const SAFE_HALF_WIDTH = TANK_WIDTH / 2 - SAFE_MARGIN;
export const SAFE_HALF_DEPTH = TANK_DEPTH / 2 - SAFE_MARGIN;
export const SAFE_FLOOR_Y = TANK_FLOOR_Y + SAFE_MARGIN;
export const SAFE_SURFACE_Y = TANK_HEIGHT - SAFE_MARGIN;
