// DOM overlay (HUD, dock; shop/decor panels arrive in Phases 5/4):
// icon-first, >=48px targets, aria-labels — see docs/specs/hud.md and
// docs/standards/dom-ui.md. The TankHud talks to the game through
// TankStore events + callbacks wired in main.ts, never entity internals.
export { TankHud } from './hud.ts';
export type { HudSaveView, TankHudCallbacks, TankHudOptions } from './hud.ts';
export {
  HAPPY_TANK_BASELINE_HEARTS,
  HAPPY_TANK_MAX_HEARTS,
  feedGestureMode,
  formatHudCounter,
  happyTankHeartsForMultiplier,
  isMutedPressed,
  isNightThemePressed,
} from './hud-model.ts';
export type { HudFeedMode } from './hud-model.ts';
