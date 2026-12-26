// Structure tests for TankScene (#20): geometry placement vs the tank
// constants, backdrop gradients, speckle determinism, and leak-free
// disposal. Three.js objects are data holders only — no rendering.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { TANK_DEPTH, TANK_HEIGHT, TANK_WIDTH } from '../core/constants.ts';
import { TankScene, applyVerticalGradient, createSpeckledSandTexture } from './tank-scene.ts';

describe('TankScene', () => {
  it('sizes the glass box from the tank constants, centred in the tank', () => {
    const tank = new TankScene();
    const params = (tank.parts.glass.geometry as THREE.BoxGeometry).parameters;
    expect(params.width).toBe(TANK_WIDTH);
    expect(params.height).toBe(TANK_HEIGHT);
    expect(params.depth).toBe(TANK_DEPTH);
    expect(tank.parts.glass.position.y).toBe(TANK_HEIGHT / 2);
    const material = tank.parts.glass.material as THREE.MeshPhysicalMaterial;
    expect(material.transparent).toBe(true);
    tank.dispose();
  });

  it('puts the water surface at y = TANK_HEIGHT and sand top at y = 0', () => {
    const tank = new TankScene();
    expect(tank.parts.waterSurface.position.y).toBe(TANK_HEIGHT);
    const sandParams = (tank.parts.sand.geometry as THREE.BoxGeometry).parameters;
    // Top face = centre y + half height = the floor plane decorations use.
    expect(tank.parts.sand.position.y + (sandParams.height ?? 0) / 2).toBe(0);
    expect(sandParams.width).toBe(TANK_WIDTH);
    expect(sandParams.depth).toBe(TANK_DEPTH);
    tank.dispose();
  });

  it('starts the camera outside the glass, looking at the tank centre', () => {
    const tank = new TankScene();
    expect(tank.camera.position.z).toBeGreaterThan(TANK_DEPTH / 2);
    expect(tank.camera.position.x).toBeLessThan(TANK_WIDTH / 2);
    tank.dispose();
  });

  it('gives both backdrops vertex-colour gradients on BackSide volumes', () => {
    const tank = new TankScene();
    for (const mesh of [tank.parts.roomBackdrop, tank.parts.waterGradient]) {
      expect(mesh.geometry.getAttribute('color')).toBeDefined();
      const material = mesh.material as THREE.MeshBasicMaterial;
      expect(material.vertexColors).toBe(true);
      expect(material.side).toBe(THREE.BackSide);
    }
    tank.dispose();
  });

  it('adds warm day lights with no shadows', () => {
    const tank = new TankScene();
    expect(tank.lights).toBe(tank.lighting.group);
    expect(tank.lights.children).toContain(tank.lighting.ambient);
    expect(tank.lights.children).toContain(tank.lighting.key);
    expect(tank.lighting.ambient).toBeInstanceOf(THREE.AmbientLight);
    expect(tank.lighting.key).toBeInstanceOf(THREE.DirectionalLight);
    expect(tank.lighting.key.castShadow).toBe(false);
    expect(tank.lighting.mode).toBe('day');
    expect(tank.scene.children).toContain(tank.lights);
    tank.dispose();
  });

  it('dims via the exposed rig without rewiring (Phase 3 Night Lamp)', () => {
    const tank = new TankScene();
    const dayIntensity = tank.lighting.key.intensity;

    tank.lighting.setMode('night');
    expect(tank.lighting.key.intensity).toBeLessThan(dayIntensity);
    expect(tank.lighting.key.castShadow).toBe(false);
    expect(tank.scene.children).toContain(tank.lights);

    tank.lighting.setMode('day');
    expect(tank.lighting.key.intensity).toBe(dayIntensity);
    tank.dispose();
  });

  it('dispose() releases GPU resources, removes from scene, idempotent', () => {
    const tank = new TankScene();
    const geometryDispose = vi.spyOn(tank.parts.glass.geometry, 'dispose');
    const materialDispose = vi.spyOn(tank.parts.glass.material as THREE.Material, 'dispose');
    const sandTexture = (tank.parts.sand.material as THREE.MeshStandardMaterial)
      .map as THREE.DataTexture;
    const textureDispose = vi.spyOn(sandTexture, 'dispose');

    tank.dispose();
    tank.dispose(); // second call: no-op

    expect(tank.isDisposed).toBe(true);
    expect(tank.scene.children).toHaveLength(0);
    expect(geometryDispose).toHaveBeenCalled();
    expect(materialDispose).toHaveBeenCalledTimes(1);
    expect(textureDispose).toHaveBeenCalledTimes(1);
  });

  it('update() is a harmless no-op, including after dispose', () => {
    const tank = new TankScene();
    expect(() => tank.update()).not.toThrow();
    tank.dispose();
    expect(() => tank.update()).not.toThrow();
  });
});

describe('applyVerticalGradient', () => {
  it('colours bottom vertices with `bottom` and top with `top`', () => {
    const geometry = new THREE.BoxGeometry(1, 2, 1);
    const bottom = new THREE.Color(0x000000);
    const top = new THREE.Color(0xffffff);
    applyVerticalGradient(geometry, bottom, top, -1, 1);
    const colors = geometry.getAttribute('color');
    const at = (index: number): number[] => [
      colors.getX(index),
      colors.getY(index),
      colors.getZ(index),
    ];
    const position = geometry.getAttribute('position');
    let sawBottom = false;
    let sawTop = false;
    for (let i = 0; i < position.count; i += 1) {
      if (position.getY(i) === -1) {
        sawBottom = true;
        expect(at(i)).toEqual([0, 0, 0]);
      }
      if (position.getY(i) === 1) {
        sawTop = true;
        expect(at(i)).toEqual([1, 1, 1]);
      }
    }
    expect(sawBottom).toBe(true);
    expect(sawTop).toBe(true);
  });
});

describe('createSpeckledSandTexture', () => {
  it('is deterministic (seeded) and fully opaque RGBA', () => {
    const a = createSpeckledSandTexture();
    const b = createSpeckledSandTexture();
    const dataA = a.image.data as Uint8Array;
    const dataB = b.image.data as Uint8Array;
    expect(dataA).toEqual(dataB);
    expect(a.image.width).toBe(b.image.width);
    for (let i = 3; i < dataA.length; i += 4) {
      expect(dataA[i]).toBe(255);
    }
    a.dispose();
    b.dispose();
  });
});
