// Structure tests for the lighting rig (#21): warm top-down day preset,
// day/night switching for Phase 3's toggle, and the no-shadow policy.
// Three.js objects are data holders only — nothing renders.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { TANK_HEIGHT, TANK_WIDTH } from '../core/constants.ts';
import {
  DAY_LIGHTING_PRESET,
  LIGHTING_PRESETS,
  NIGHT_LIGHTING_PRESET,
  TankLightingRig,
} from './lighting.ts';

describe('TankLightingRig', () => {
  it('builds a warm top-down day rig inside the tank bounds', () => {
    const rig = new TankLightingRig();

    expect(rig.mode).toBe('day');
    expect(rig.group.name).toBe('tank-lights');
    expect(rig.group.children).toContain(rig.ambient);
    expect(rig.group.children).toContain(rig.key);
    expect(rig.group.children).toContain(rig.key.target);

    // Day values match what #20 shipped.
    expect(rig.ambient).toBeInstanceOf(THREE.AmbientLight);
    expect(rig.ambient.color.getHex()).toBe(DAY_LIGHTING_PRESET.ambientColor);
    expect(rig.ambient.intensity).toBe(DAY_LIGHTING_PRESET.ambientIntensity);
    expect(rig.key.color.getHex()).toBe(DAY_LIGHTING_PRESET.keyColor);
    expect(rig.key.intensity).toBe(DAY_LIGHTING_PRESET.keyIntensity);

    // Top-down: above the water surface, aimed at the tank centre.
    expect(rig.key.position.y).toBeGreaterThan(TANK_HEIGHT);
    expect(Math.abs(rig.key.position.x)).toBeLessThan(TANK_WIDTH / 2);
    expect(rig.key.target.position.y).toBe(0);
  });

  it('enforces the no-shadow policy on every light', () => {
    const rig = new TankLightingRig();

    expect(rig.key.castShadow).toBe(false);
    expect(rig.ambient.castShadow).toBe(false);

    // Even a custom preset cannot smuggle shadow maps back in.
    rig.applyPreset({ ...NIGHT_LIGHTING_PRESET });
    expect(rig.key.castShadow).toBe(false);
    expect(rig.ambient.castShadow).toBe(false);
  });

  it('dims to the night preset and restores day, for the Phase 3 toggle', () => {
    const rig = new TankLightingRig();

    rig.setMode('night');
    expect(rig.mode).toBe('night');
    expect(rig.ambient.color.getHex()).toBe(NIGHT_LIGHTING_PRESET.ambientColor);
    expect(rig.ambient.intensity).toBe(NIGHT_LIGHTING_PRESET.ambientIntensity);
    expect(rig.key.color.getHex()).toBe(NIGHT_LIGHTING_PRESET.keyColor);
    expect(rig.key.intensity).toBe(NIGHT_LIGHTING_PRESET.keyIntensity);
    expect(rig.key.intensity).toBeLessThan(DAY_LIGHTING_PRESET.keyIntensity);
    expect(rig.key.castShadow).toBe(false);

    rig.setMode('day');
    expect(rig.mode).toBe('day');
    expect(rig.key.intensity).toBe(DAY_LIGHTING_PRESET.keyIntensity);
    expect(rig.ambient.color.getHex()).toBe(DAY_LIGHTING_PRESET.ambientColor);
  });

  it('publishes both presets under their modes', () => {
    expect(LIGHTING_PRESETS.day).toBe(DAY_LIGHTING_PRESET);
    expect(LIGHTING_PRESETS.night).toBe(NIGHT_LIGHTING_PRESET);
  });
});
