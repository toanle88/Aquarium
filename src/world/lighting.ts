// Lighting rig (issue #21, Phase 1): the tank's warm top-down day
// lighting, built in `world/` and exposed so Phase 3 can dim it for the
// "Night Lamp" bedtime mode without a rewrite. `setMode` is the only
// switch Phase 3's toggle needs — intensities/colours stay data here.
//
// Shadow policy (decided up front, recorded in docs/specs/tank-scene.md):
// NO shadow maps. They are costly on a mid-range iPad (a second render
// pass + shadow-map memory) and the flat, friendly look does not need
// them. If fish/decorations later need grounding, prefer cheap blob
// shadows (a dark radial-gradient sprite under each object); revisit
// this policy only with measured 60 FPS evidence.

import * as THREE from 'three';

import { TANK_FLOOR_Y, TANK_HEIGHT } from '../core/constants.ts';

/** Day/night modes the rig can apply. Phase 3's toggle drives this. */
export type LightingMode = 'day' | 'night';

/** Colours/intensities for one mode. Data only — no behaviour. */
export interface LightingPreset {
  ambientColor: number;
  ambientIntensity: number;
  keyColor: number;
  keyIntensity: number;
}

/** Warm daylight: the values shipped with the tank scene in #20. */
export const DAY_LIGHTING_PRESET: LightingPreset = {
  ambientColor: 0xfff2df,
  ambientIntensity: 1.1,
  keyColor: 0xffe9c4,
  keyIntensity: 1.6,
};

/**
 * Dim bedtime light: cool and quiet, never dark enough to worry a child,
 * and never a punishment — a calm state Phase 3 pairs with slower fish.
 */
export const NIGHT_LIGHTING_PRESET: LightingPreset = {
  ambientColor: 0x8fa8d8,
  ambientIntensity: 0.35,
  keyColor: 0xaac4ff,
  keyIntensity: 0.45,
};

/** Every preset, by mode. Exported so Phase 3 can tune without editing code here. */
export const LIGHTING_PRESETS: Readonly<Record<LightingMode, LightingPreset>> = {
  day: DAY_LIGHTING_PRESET,
  night: NIGHT_LIGHTING_PRESET,
};

/**
 * The tank light rig: warm ambient fill + top-down warm directional key.
 * Both lights ship with `castShadow = false` per the shadow policy
 * above; nothing in the rig ever enables a shadow map.
 */
export class TankLightingRig {
  /** Group to add to the scene (compat with `TankScene.lights`). */
  readonly group = new THREE.Group();
  readonly ambient: THREE.AmbientLight;
  readonly key: THREE.DirectionalLight;
  #mode: LightingMode = 'day';

  constructor() {
    this.group.name = 'tank-lights';

    this.ambient = new THREE.AmbientLight(
      DAY_LIGHTING_PRESET.ambientColor,
      DAY_LIGHTING_PRESET.ambientIntensity,
    );

    this.key = new THREE.DirectionalLight(
      DAY_LIGHTING_PRESET.keyColor,
      DAY_LIGHTING_PRESET.keyIntensity,
    );
    // Top-down key: high above the water surface, slightly angled so
    // rounded forms shade softly (no shadow maps — see the policy).
    this.key.position.set(2, TANK_HEIGHT + 4, 3);
    this.key.castShadow = false;
    // Aim at the tank centre; a light's target must be in the scene
    // graph for its matrix to update.
    this.key.target.position.set(0, TANK_FLOOR_Y, 0);

    this.group.add(this.ambient, this.key, this.key.target);
  }

  /** The mode most recently applied (starts at `'day'`). */
  get mode(): LightingMode {
    return this.#mode;
  }

  /** Apply a named day/night preset. Instant, allocation-free, idempotent. */
  setMode(mode: LightingMode): void {
    this.#mode = mode;
    this.applyPreset(LIGHTING_PRESETS[mode]);
  }

  /** Apply arbitrary preset values (Phase 3 tuning, still shadow-free). */
  applyPreset(preset: LightingPreset): void {
    this.ambient.color.setHex(preset.ambientColor);
    this.ambient.intensity = preset.ambientIntensity;
    this.key.color.setHex(preset.keyColor);
    this.key.intensity = preset.keyIntensity;
    // The shadow policy holds for every preset, custom ones included.
    this.key.castShadow = false;
    this.ambient.castShadow = false;
  }
}
