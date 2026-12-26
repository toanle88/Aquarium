// Tank scene (issue #20, Phase 1): the glass tank itself — translucent
// box on a plinth, water surface at y = TANK_HEIGHT, speckled sand floor
// at y = 0, warm day lights, and two enclosing backdrops (warm room
// outside, teal water gradient inside). Scene/camera/lights composition
// lives here so `main.ts` only wires renderer + loop + world together.
//
// Out of scope here (later Phase 1 sub-issues): constrained kid-proof
// camera/framing (#22), bubbles and caustics (#24). The camera below is
// a plain outside-the-glass starting view; `OrbitControls` constraints
// arrive with #22. Lighting is the dimmable rig from #21 (`lighting.ts`):
// Phase 3's Night Lamp toggle calls `TankScene.lighting.setMode(...)`.

import * as THREE from 'three';

import { disposeObject3D } from '../core/entity.ts';
import type { Entity } from '../core/entity.ts';
import { TANK_DEPTH, TANK_HEIGHT, TANK_FLOOR_Y, TANK_WIDTH } from '../core/constants.ts';
import { TankAtmosphere } from './atmosphere.ts';
import type { AtmosphereReducedMotionQueryLike } from './atmosphere.ts';
import { TankLightingRig } from './lighting.ts';

/** Warm room colours for the outside backdrop (top → bottom). */
const ROOM_TOP = new THREE.Color(0xfff1d6);
const ROOM_BOTTOM = new THREE.Color(0xe8b07d);

/** Teal-blue colours for the inside water gradient (top → bottom). */
const WATER_TOP = new THREE.Color(0x8fd8dd);
const WATER_BOTTOM = new THREE.Color(0x0d6e80);

/** Room sphere radius; large enough that no edge shows at any azimuth. */
const ROOM_RADIUS = 60;

/** Sand speckle texture size (px, square). Generated, never an asset file. */
const SAND_TEXTURE_SIZE = 256;

/**
 * Colour every vertex of `geometry` by interpolating `bottom` → `top`
 * across [minY, maxY]. Pure geometry data work — no DOM, no rendering —
 * so it is unit-testable in Node like the rest of the structure checks.
 */
export function applyVerticalGradient(
  geometry: THREE.BufferGeometry,
  bottom: THREE.Color,
  top: THREE.Color,
  minY: number,
  maxY: number,
): void {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const span = maxY > minY ? maxY - minY : 1;
  const scratch = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const t = THREE.MathUtils.clamp((position.getY(i) - minY) / span, 0, 1);
    scratch.copy(bottom).lerp(top, t);
    colors[i * 3] = scratch.r;
    colors[i * 3 + 1] = scratch.g;
    colors[i * 3 + 2] = scratch.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Procedural speckled-sand texture as RGBA pixel data (seeded, so tests
 * can assert determinism). A `DataTexture` needs no DOM canvas and no
 * asset load, staying well inside the texture budgets in
 * `docs/standards/threejs.md` (256 × 256, generated at boot).
 */
export function createSpeckledSandTexture(): THREE.DataTexture {
  const size = SAND_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  // Deterministic LCG so the sand looks identical on every load/device.
  let seed = 0x2f6e2b1;
  const next = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < size * size; i += 1) {
    // Mostly warm sand; ~12% of pixels are darker/lighter speckles.
    const roll = next();
    let r = 232;
    let g = 205;
    let b = 150;
    if (roll < 0.06) {
      r = 196;
      g = 162;
      b = 112;
    } else if (roll < 0.12) {
      r = 246;
      g = 230;
      b = 190;
    } else {
      const jitter = Math.floor(next() * 10) - 5;
      r += jitter;
      g += jitter;
      b += jitter;
    }
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Named parts of the tank, exposed for wiring/tests (never rendered to DOM). */
export interface TankSceneParts {
  glass: THREE.Mesh;
  plinth: THREE.Mesh;
  waterSurface: THREE.Mesh;
  sand: THREE.Mesh;
  waterGradient: THREE.Mesh;
  roomBackdrop: THREE.Mesh;
}

export interface TankSceneOptions {
  reducedMotionQuery?: AtmosphereReducedMotionQueryLike;
  initialReducedMotion?: boolean;
}

/**
 * The static Phase 1 tank environment. Implements `Entity` (no-op
 * `update`: nothing animates until bubbles/caustics land in #24) so the
 * render loop owns its disposal exactly like fish/decor will.
 */
export class TankScene implements Entity {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  /** Tank group (glass, plinth, sand, water) added to `scene`. */
  readonly object = new THREE.Group();
  /** Dimmable day/night lighting rig (#21); Phase 3 drives `setMode`. */
  readonly lighting: TankLightingRig;
  /** The rig's group, added to `scene` (kept for #20 callers/tests). */
  readonly lights: THREE.Group;
  /** Pooled bubbles + sand caustics (#24), updated by this entity. */
  readonly atmosphere: TankAtmosphere;
  readonly parts: TankSceneParts;
  #disposed = false;

  constructor(options: TankSceneOptions = {}) {
    this.scene.background = ROOM_TOP.clone();

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, ROOM_RADIUS * 4);
    // Plain starting view from the front, safely outside the glass
    // (z = TANK_DEPTH/2 + 8). Framing/constraints are issue #22.
    this.camera.position.set(0, TANK_HEIGHT / 2 + 0.4, TANK_DEPTH / 2 + 8);
    this.camera.lookAt(0, TANK_HEIGHT / 2, 0);

    // --- Lighting rig (#21): warm top-down day key + ambient fill,
    // exposed as `lighting` so Phase 3 can dim to Night Lamp via
    // `setMode` without rewiring. No shadow maps (policy in lighting.ts).
    this.lighting = new TankLightingRig();
    this.lights = this.lighting.group;
    this.scene.add(this.lights);

    this.atmosphere = new TankAtmosphere(options);
    this.object.add(this.atmosphere.group);

    // --- Room backdrop: enclosing warm sphere, BackSide only ---
    // An enclosing volume has no edges to reveal at maximum azimuth.
    const roomGeometry = new THREE.SphereGeometry(ROOM_RADIUS, 32, 16);
    applyVerticalGradient(roomGeometry, ROOM_BOTTOM, ROOM_TOP, -ROOM_RADIUS, ROOM_RADIUS);
    const roomBackdrop = new THREE.Mesh(
      roomGeometry,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
    );
    roomBackdrop.name = 'room-backdrop';
    this.scene.add(roomBackdrop);

    // --- Sand floor: top surface exactly at y = TANK_FLOOR_Y (0) ---
    const sandTexture = createSpeckledSandTexture();
    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(TANK_WIDTH, 0.4, TANK_DEPTH),
      new THREE.MeshStandardMaterial({ map: sandTexture, roughness: 1 }),
    );
    sand.name = 'sand';
    sand.position.y = TANK_FLOOR_Y - 0.2;
    this.object.add(sand);

    // --- Inside water gradient: enclosing BackSide box ---
    // Front faces are culled, so through the glass you see the far inner
    // walls shaded teal (light at the surface, deep at the floor).
    const gradientGeometry = new THREE.BoxGeometry(
      TANK_WIDTH - 0.04,
      TANK_HEIGHT - 0.04,
      TANK_DEPTH - 0.04,
    );
    applyVerticalGradient(gradientGeometry, WATER_BOTTOM, WATER_TOP, 0, TANK_HEIGHT);
    const waterGradient = new THREE.Mesh(
      gradientGeometry,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
    );
    waterGradient.name = 'water-gradient';
    waterGradient.position.y = TANK_HEIGHT / 2;
    this.object.add(waterGradient);

    // --- Plinth / base trim under the tank (concept: wooden stand) ---
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(TANK_WIDTH + 0.8, 0.5, TANK_DEPTH + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.8 }),
    );
    plinth.name = 'plinth';
    plinth.position.y = TANK_FLOOR_Y - 0.25;
    this.object.add(plinth);
    const baseSlab = new THREE.Mesh(
      new THREE.BoxGeometry(TANK_WIDTH + 1.2, 0.18, TANK_DEPTH + 1.2),
      new THREE.MeshStandardMaterial({ color: 0x6e452a, roughness: 0.9 }),
    );
    baseSlab.name = 'plinth-base';
    baseSlab.position.y = TANK_FLOOR_Y - 0.59;
    this.object.add(baseSlab);

    // --- Water surface plane at y = TANK_HEIGHT (tank top, per roadmap) ---
    const waterSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(TANK_WIDTH, TANK_DEPTH),
      new THREE.MeshPhysicalMaterial({
        color: 0x9fdce8,
        transparent: true,
        opacity: 0.35,
        roughness: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    waterSurface.name = 'water-surface';
    waterSurface.rotation.x = -Math.PI / 2;
    waterSurface.position.y = TANK_HEIGHT;
    waterSurface.renderOrder = 1;
    this.object.add(waterSurface);

    // --- Glass box: translucent walls, sized from the tank constants ---
    // Plain transparent material (no transmission) keeps the iPad GPU
    // cost near zero; edges lines keep the box readable for kids.
    const glassGeometry = new THREE.BoxGeometry(TANK_WIDTH, TANK_HEIGHT, TANK_DEPTH);
    const glass = new THREE.Mesh(
      glassGeometry,
      new THREE.MeshPhysicalMaterial({
        color: 0xcfeef5,
        transparent: true,
        opacity: 0.13,
        roughness: 0.08,
        metalness: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    glass.name = 'tank-glass';
    glass.position.y = TANK_HEIGHT / 2;
    glass.renderOrder = 2;
    this.object.add(glass);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(glassGeometry),
      new THREE.LineBasicMaterial({ color: 0xeaf7fa, transparent: true, opacity: 0.8 }),
    );
    edges.name = 'tank-glass-edges';
    edges.position.y = TANK_HEIGHT / 2;
    this.object.add(edges);

    this.object.name = 'tank';
    this.scene.add(this.object);

    this.parts = { glass, plinth, waterSurface, sand, waterGradient, roomBackdrop };
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** Delegate pooled atmosphere animation while keeping one scene entity. */
  update(deltaSeconds = 0): void {
    if (!this.#disposed) {
      this.atmosphere.update(deltaSeconds);
    }
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.atmosphere.dispose();
    // Dispose while still attached: the helper traverses the subtree, so
    // detaching first would skip every GPU resource (caught by tests).
    // Releases every geometry/material/texture under the scene (glass,
    // sand DataTexture, gradients) via the shared helper.
    disposeObject3D(this.scene);
    this.object.parent?.remove(this.object);
    this.lights.parent?.remove(this.lights);
    this.parts.roomBackdrop.parent?.remove(this.parts.roomBackdrop);
    this.scene.clear();
  }
}
