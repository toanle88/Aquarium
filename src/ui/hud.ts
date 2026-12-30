// Minimal icon HUD (issue #58, Phase 3): DOM overlay over the canvas —
// coin/pearl counters, Happy Tank meter, Day/Night + Mute toggles, and
// the Feed/Shop/Decorate dock. Pure derivations live in `hud-model.ts`;
// this class only renders + reports clicks. Dependency direction
// (docs/ARCHITECTURE.md): ui/ imports types/ + its own model; game
// state arrives via setters fed from TankStore events in main.ts, and
// intents leave via callbacks — never entity internals. Kid-proof
// rules: docs/standards/dom-ui.md; behavior: docs/specs/hud.md.
import type { SaveData, TankTheme } from '../types/save.ts';

import {
  HAPPY_TANK_BASELINE_HEARTS,
  HAPPY_TANK_MAX_HEARTS,
  bedtimeMessageForTheme,
  feedGestureMode,
  formatHudCounter,
  happyTankHeartsForMultiplier,
  isMutedPressed,
  isNightThemePressed,
} from './hud-model.ts';
import type { HudFeedMode } from './hud-model.ts';

/** Inline SVG icons (static strings only — no user data is ever
 *  interpolated, so `innerHTML` assignment here is safe). All icons
 *  are decorative: `aria-hidden` + `focusable="false"`. */
const ICON_ATTRIBUTES = 'aria-hidden="true" focusable="false"';

const COIN_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="9" fill="#facc15" stroke="#a16207" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#a16207" stroke-width="2"/></svg>`;
const PEARL_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="9" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><circle cx="9" cy="9" r="2.5" fill="#ffffff"/></svg>`;
const HEART_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="22" height="22"><path d="M12 20.5C6.5 16.5 3 13.3 3 9.4 3 6.4 5.2 4.5 7.7 4.5c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4 2.5 0 4.7 1.9 4.7 4.9 0 3.9-3.5 7.1-9 11.1z" fill="currentColor"/></svg>`;
const SUN_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/></svg>`;
const MOON_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4 6.8 6.8 0 0 0 20 13.5z" fill="currentColor"/></svg>`;
const SOUND_ON_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>`;
const SOUND_OFF_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;
const FEED_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="8" cy="5.5" r="1.9"/><circle cx="12.5" cy="3.8" r="1.9"/><circle cx="17" cy="5.5" r="1.9"/><path d="M4 12h16c-.6 4.4-3.9 7.5-8 7.5S4.6 16.4 4 12z"/></svg>`;
const SHOP_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 9L12 4l3.5 5"/><path d="M4.5 9h15l-1.4 10a2 2 0 0 1-2 1.7H7.9a2 2 0 0 1-2-1.7z"/></svg>`;
const DECORATE_ICON = `<svg ${ICON_ATTRIBUTES} viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="12" cy="5.2" r="3"/><circle cx="18.2" cy="9.7" r="3"/><circle cx="15.8" cy="16.6" r="3"/><circle cx="8.2" cy="16.6" r="3"/><circle cx="5.8" cy="9.7" r="3"/><circle cx="12" cy="11.6" r="2.4" fill="#facc15"/></svg>`;

/** The slice of the save the HUD renders (counters + toggles). */
export type HudSaveView = Pick<SaveData, 'coins' | 'pearls' | 'theme' | 'muted'>;

/** Intents leaving the HUD. Feed carries the new gesture mode;
 *  Day/Night and Mute carry no value — the store is the single source
 *  of truth for theme/muted, and `main.ts` derives the next value. */
export interface TankHudCallbacks {
  onFeedModeChange?: (mode: HudFeedMode) => void;
  onToggleDayNight?: () => void;
  onToggleMute?: () => void;
}

export interface TankHudOptions {
  callbacks?: TankHudCallbacks;
  /** Starting Happy Tank multiplier (default ×1, the no-decor baseline). */
  happyTankMultiplier?: number;
}

function createIconSpan(className: string, iconSvg: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = className;
  span.innerHTML = iconSvg;
  return span;
}

function createTextSpan(className: string, text: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

/**
 * The Phase 3 HUD overlay. Appends one `pointer-events: none` root to
 * the given parent (controls re-enable pointer events individually),
 * renders from setters, and reports clicks through callbacks. The Feed
 * toggle state is owned here (no save field exists for it); theme/
 * muted rendering is store-driven via `updateFromSave`/`setTheme`/
 * `setMuted`, and the gentle bedtime message (#59) follows the theme:
 * shown at night (`aria-live="polite"`), cleared + hidden by day.
 * Event-driven only — no per-frame work. `dispose()` removes every
 * listener and the root element; idempotent.
 */
export class TankHud {
  readonly #root: HTMLDivElement;
  readonly #callbacks: TankHudCallbacks;
  readonly #coinCounter: HTMLSpanElement;
  readonly #pearlCounter: HTMLSpanElement;
  readonly #meter: HTMLDivElement;
  readonly #hearts: HTMLSpanElement[] = [];
  readonly #bedtimeRow: HTMLDivElement;
  readonly #bedtimeMessage: HTMLParagraphElement;
  readonly #dayNightButton: HTMLButtonElement;
  readonly #dayNightIcon: HTMLSpanElement;
  readonly #muteButton: HTMLButtonElement;
  readonly #muteIcon: HTMLSpanElement;
  readonly #feedButton: HTMLButtonElement;
  #feedActive = false;
  #disposed = false;

  constructor(parent: HTMLElement, options: TankHudOptions = {}) {
    this.#callbacks = options.callbacks ?? {};

    this.#root = document.createElement('div');
    this.#root.className = 'hud';

    // Top row: counters (left), Happy Tank meter (centre), toggles (right).
    const topRow = document.createElement('div');
    topRow.className = 'hud-top';

    const counters = document.createElement('div');
    counters.className = 'hud-top-group';
    this.#coinCounter = this.#createCounterPill(counters, 'Coins', COIN_ICON);
    this.#pearlCounter = this.#createCounterPill(counters, 'Pearls', PEARL_ICON);

    this.#meter = document.createElement('div');
    this.#meter.className = 'hud-meter';
    this.#meter.setAttribute('role', 'meter');
    this.#meter.setAttribute('aria-label', 'Happy Tank');
    this.#meter.setAttribute('aria-valuemin', '0');
    this.#meter.setAttribute('aria-valuemax', String(HAPPY_TANK_MAX_HEARTS));
    this.#meter.setAttribute('aria-valuenow', String(HAPPY_TANK_BASELINE_HEARTS));
    this.#meter.append(createTextSpan('hud-meter-label', 'Happy Tank'));
    for (let index = 0; index < HAPPY_TANK_MAX_HEARTS; index += 1) {
      const heart = createIconSpan('hud-heart', HEART_ICON);
      this.#hearts.push(heart);
      this.#meter.append(heart);
    }

    const toggles = document.createElement('div');
    toggles.className = 'hud-top-group';

    this.#dayNightIcon = createIconSpan('hud-icon', SUN_ICON);
    this.#dayNightButton = this.#createIconButton('Day and night mode', this.#dayNightIcon);
    this.#dayNightButton.addEventListener('click', this.#handleDayNightClick);

    this.#muteIcon = createIconSpan('hud-icon', SOUND_ON_ICON);
    this.#muteButton = this.#createIconButton('Mute sound', this.#muteIcon);
    this.#muteButton.addEventListener('click', this.#handleMuteClick);

    toggles.append(this.#dayNightButton, this.#muteButton);
    topRow.append(counters, this.#meter, toggles);

    // Bedtime message (#59): a polite live region under the top row,
    // shown only in the night theme. Non-interactive text (the root
    // is pointer-events: none and it never opts back in).
    this.#bedtimeRow = document.createElement('div');
    this.#bedtimeRow.className = 'hud-bedtime-row';
    this.#bedtimeRow.hidden = true;
    this.#bedtimeMessage = document.createElement('p');
    this.#bedtimeMessage.className = 'hud-bedtime';
    this.#bedtimeMessage.setAttribute('aria-live', 'polite');
    this.#bedtimeMessage.setAttribute('aria-atomic', 'true');
    this.#bedtimeMessage.hidden = true;
    this.#bedtimeRow.append(this.#bedtimeMessage);

    // Bottom dock: Feed (working toggle), Shop + Decorate placeholders.
    const dock = document.createElement('nav');
    dock.className = 'hud-dock';
    dock.setAttribute('aria-label', 'Tank actions');

    this.#feedButton = this.#createDockButton('Feed the fish', FEED_ICON, 'Feed', false);
    this.#feedButton.addEventListener('click', this.#handleFeedClick);

    const shopButton = this.#createDockButton('Shop (coming soon)', SHOP_ICON, 'Shop', true);
    const decorateButton = this.#createDockButton(
      'Decorate (coming soon)',
      DECORATE_ICON,
      'Decorate',
      true,
    );
    dock.append(this.#feedButton, shopButton, decorateButton);

    this.#root.append(topRow, this.#bedtimeRow, dock);
    parent.append(this.#root);

    // Calm defaults so the HUD is never blank before the first
    // store-driven update (main.ts calls updateFromSave immediately).
    this.setCounters(0, 0);
    this.setTheme('day');
    this.setMuted(false);
    this.setHappyTankMultiplier(options.happyTankMultiplier ?? 1);
    this.#renderFeedToggle();
  }

  /** Whether Feed mode is active (camera locked off, taps feed). */
  get feedActive(): boolean {
    return this.#feedActive;
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** Render counters + toggle pressed states from a save snapshot. */
  updateFromSave(save: HudSaveView): void {
    if (this.#disposed) {
      return;
    }
    this.setCounters(save.coins, save.pearls);
    this.setTheme(save.theme);
    this.setMuted(save.muted);
  }

  /** Render the coin/pearl counters (plain text; never `aria-live`). */
  setCounters(coins: number, pearls: number): void {
    if (this.#disposed) {
      return;
    }
    this.#coinCounter.textContent = formatHudCounter(coins);
    this.#pearlCounter.textContent = formatHudCounter(pearls);
  }

  /**
   * Render the Day/Night toggle (`aria-pressed` = night active) and
   * the bedtime message (#59): visible with the gentle copy at night,
   * cleared and hidden again on return to day.
   */
  setTheme(theme: TankTheme): void {
    if (this.#disposed) {
      return;
    }
    const night = isNightThemePressed(theme);
    this.#dayNightButton.setAttribute('aria-pressed', String(night));
    this.#dayNightIcon.innerHTML = night ? MOON_ICON : SUN_ICON;
    const message = bedtimeMessageForTheme(theme);
    if (message === null) {
      this.#bedtimeMessage.textContent = '';
      this.#bedtimeMessage.hidden = true;
      this.#bedtimeRow.hidden = true;
    } else {
      // Unhide before setting text so the polite live region announces it.
      this.#bedtimeRow.hidden = false;
      this.#bedtimeMessage.hidden = false;
      this.#bedtimeMessage.textContent = message;
    }
  }

  /** Render the Mute toggle (`aria-pressed` = muted). */
  setMuted(muted: boolean): void {
    if (this.#disposed) {
      return;
    }
    const isMuted = isMutedPressed(muted);
    this.#muteButton.setAttribute('aria-pressed', String(isMuted));
    this.#muteIcon.innerHTML = isMuted ? SOUND_OFF_ICON : SOUND_ON_ICON;
  }

  /**
   * Sync the Feed toggle programmatically (no callback fired). Clicks
   * own the state during play; this exists for callers/tests that need
   * to force the visual state (e.g. mirroring a mode set elsewhere).
   */
  setFeedActive(active: boolean): void {
    if (this.#disposed) {
      return;
    }
    this.#feedActive = active === true;
    this.#renderFeedToggle();
  }

  /** Render the Happy Tank meter for a multiplier (×1 → one heart). */
  setHappyTankMultiplier(multiplier: number): void {
    if (this.#disposed) {
      return;
    }
    const filled = happyTankHeartsForMultiplier(multiplier);
    this.#meter.setAttribute('aria-valuenow', String(filled));
    for (let index = 0; index < this.#hearts.length; index += 1) {
      this.#hearts[index].classList.toggle('hud-heart-filled', index < filled);
    }
  }

  /** Remove every listener and the overlay root. Idempotent. */
  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#feedButton.removeEventListener('click', this.#handleFeedClick);
    this.#dayNightButton.removeEventListener('click', this.#handleDayNightClick);
    this.#muteButton.removeEventListener('click', this.#handleMuteClick);
    this.#root.remove();
  }

  #createCounterPill(parent: HTMLElement, label: string, iconSvg: string): HTMLSpanElement {
    const pill = document.createElement('span');
    pill.className = 'hud-pill';
    pill.append(createTextSpan('hud-sr-only', label));
    pill.append(createIconSpan('hud-icon', iconSvg));
    const counter = createTextSpan('hud-counter', '0');
    pill.append(counter);
    parent.append(pill);
    return counter;
  }

  #createIconButton(label: string, icon: HTMLSpanElement): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-icon-btn';
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', 'false');
    button.append(icon);
    return button;
  }

  #createDockButton(
    label: string,
    iconSvg: string,
    visibleLabel: string,
    placeholder: boolean,
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-dock-btn';
    button.setAttribute('aria-label', label);
    if (placeholder) {
      // Disabled placeholders (Shop/Decorate until Phases 5/4): native
      // `disabled` keeps them out of tab order — no dead focusable
      // actions (issue #58).
      button.disabled = true;
      button.setAttribute('aria-disabled', 'true');
    } else {
      button.setAttribute('aria-pressed', 'false');
    }
    button.append(createIconSpan('hud-icon', iconSvg));
    button.append(createTextSpan('hud-dock-label', visibleLabel));
    return button;
  }

  #renderFeedToggle(): void {
    this.#feedButton.setAttribute('aria-pressed', String(this.#feedActive));
  }

  readonly #handleFeedClick = (): void => {
    if (this.#disposed) {
      return;
    }
    this.#feedActive = !this.#feedActive;
    this.#renderFeedToggle();
    try {
      this.#callbacks.onFeedModeChange?.(feedGestureMode(this.#feedActive));
    } catch {
      // A misbehaving callback must never crash play (zero-stress).
    }
  };

  readonly #handleDayNightClick = (): void => {
    if (this.#disposed) {
      return;
    }
    try {
      this.#callbacks.onToggleDayNight?.();
    } catch {
      // A misbehaving callback must never crash play (zero-stress).
    }
  };

  readonly #handleMuteClick = (): void => {
    if (this.#disposed) {
      return;
    }
    try {
      this.#callbacks.onToggleMute?.();
    } catch {
      // A misbehaving callback must never crash play (zero-stress).
    }
  };
}
