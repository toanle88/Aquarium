import * as THREE from 'three';

import { TANK_FLOOR_Y, clampDeltaSeconds } from '@/core/index.ts';
import type { Entity } from '@/core/index.ts';
import { getDecorDef } from '@/data/decor-catalog.ts';
import { decorSwayAngle } from '@/systems/index.ts';
import type { DecorDef, DecorMeshStyle, SavedDecoration } from '@/types/index.ts';

interface DecorGeometrySet {
  rock: THREE.DodecahedronGeometry;
  sphere: THREE.SphereGeometry;
  cylinder: THREE.CylinderGeometry;
  cone: THREE.ConeGeometry;
  shadowCircle: THREE.CircleGeometry;
  references: number;
}

interface DecorMaterialSet {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  shadow: THREE.MeshBasicMaterial;
  shadowTexture: THREE.DataTexture;
  references: number;
}

export interface DecorMeshHandle {
  readonly object: THREE.Group;
  /** Pivot rotated by the sway each frame; plants only. */
  readonly swayPivot: THREE.Group | undefined;
  release(): void;
}

/** Structural `matchMedia('(prefers-reduced-motion: reduce)')` surface. */
export interface DecorReducedMotionQueryLike {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
}

export interface DecorEntityOptions {
  id?: string;
  /** Overall scale applied to the mesh. Non-positive/non-finite values
   *  fall back to `DecorDef.defaultScale` so a malformed saved scale
   *  can never break the tank. */
  scale?: number;
  /** Floor position; `y` is always pinned to `TANK_FLOOR_Y` (#73) so a
   *  saved decor can never float. Non-finite x/z fall back to 0. */
  position?: { x: number; y: number; z: number };
  /** Saved facing angle; non-finite falls back to 0. */
  rotationY?: number;
  /** Per-instance sway phase offset in radians (plants only). */
  swayPhaseRadians?: number;
  reducedMotionQuery?: DecorReducedMotionQueryLike;
  initialReducedMotion?: boolean;
}

const BLOB_SHADOW_TEXTURE_SIZE = 64;
/** Local y of the blob shadow: above the sand caustics plane (0.006). */
const BLOB_SHADOW_Y = 0.02;
/** Blob radius as a multiple of the item's collision radius. */
const BLOB_SHADOW_RADIUS_FACTOR = 1.3;
/** Deterministic grass blade layout: [x, z, tiltX, tiltZ, heightFraction]. */
const GRASS_BLADES: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 0.04, 0.02, 1],
  [0.16, 0.05, 0.1, -0.22, 0.82],
  [-0.15, 0.08, 0.14, 0.24, 0.9],
  [0.08, -0.15, -0.2, -0.08, 0.74],
  [-0.09, -0.12, -0.16, 0.14, 0.68],
  [0.02, 0.16, 0.22, 0.04, 0.78],
];
/** Stem leaf heights as fractions of the def height, sides alternating. */
const STEM_LEAF_FRACTIONS: readonly number[] = [0.28, 0.46, 0.64, 0.8, 0.93];

/**
 * Procedural radial-gradient blob-shadow texture as RGBA pixel data (no
 * DOM canvas or asset load, like the fish indicator textures): opaque
 * black in the centre fading to transparent at the edge.
 */
export function createBlobShadowTexture(): THREE.DataTexture {
  const size = BLOB_SHADOW_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  const centre = (size - 1) / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      const distance = Math.hypot(x - centre, y - centre) / centre;
      const alpha = Math.max(0, 1 - distance);
      data[offset + 3] = Math.round(alpha * alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createGeometrySet(): DecorGeometrySet {
  return {
    rock: new THREE.DodecahedronGeometry(1, 0),
    sphere: new THREE.SphereGeometry(1, 12, 8),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
    cone: new THREE.ConeGeometry(1, 1, 6),
    shadowCircle: new THREE.CircleGeometry(1, 24),
    references: 0,
  };
}

function disposeGeometrySet(geometry: DecorGeometrySet): void {
  geometry.rock.dispose();
  geometry.sphere.dispose();
  geometry.cylinder.dispose();
  geometry.cone.dispose();
  geometry.shadowCircle.dispose();
}

function createMaterialSet(definition: DecorDef): DecorMaterialSet {
  const shadowTexture = createBlobShadowTexture();
  return {
    primary: new THREE.MeshStandardMaterial({ color: definition.primaryColor, roughness: 0.85 }),
    secondary: new THREE.MeshStandardMaterial({
      color: definition.secondaryColor,
      roughness: 0.85,
    }),
    shadow: new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
    shadowTexture,
    references: 0,
  };
}

function disposeMaterialSet(material: DecorMaterialSet): void {
  material.primary.dispose();
  material.secondary.dispose();
  material.shadow.dispose();
  material.shadowTexture.dispose();
}

function materialKey(definition: DecorDef): string {
  return `${definition.primaryColor}:${definition.secondaryColor}`;
}

function addMesh(
  parent: THREE.Object3D,
  name: string,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number],
  rotation?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  if (rotation) {
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  }
  parent.add(mesh);
  return mesh;
}

/** Build the procedural body for one style inside `parent`. */
function buildDecorBody(
  definition: DecorDef,
  geometry: DecorGeometrySet,
  materials: DecorMaterialSet,
  parent: THREE.Group,
): void {
  const height = definition.height;
  switch (definition.meshStyle satisfies DecorMeshStyle) {
    case 'pebble': {
      addMesh(
        parent,
        'decor-pebble-0',
        geometry.sphere,
        materials.primary,
        [0, height * 0.52, 0],
        [0.66, height * 0.52, 0.54],
      );
      addMesh(
        parent,
        'decor-pebble-1',
        geometry.sphere,
        materials.secondary,
        [0.48, height * 0.32, 0.2],
        [0.42, height * 0.32, 0.36],
      );
      addMesh(
        parent,
        'decor-pebble-2',
        geometry.sphere,
        materials.primary,
        [-0.44, height * 0.26, -0.12],
        [0.32, height * 0.26, 0.28],
      );
      return;
    }
    case 'rock': {
      addMesh(
        parent,
        'decor-rock-0',
        geometry.rock,
        materials.primary,
        [0, height * 0.55, 0],
        [0.95, height * 0.62, 0.82],
      );
      addMesh(
        parent,
        'decor-rock-1',
        geometry.rock,
        materials.primary,
        [0.62, height * 0.3, 0.28],
        [0.5, height * 0.36, 0.44],
        [0.2, 0.7, 0.1],
      );
      // Moss cap in the secondary colour over the main rock.
      addMesh(
        parent,
        'decor-rock-moss',
        geometry.sphere,
        materials.secondary,
        [-0.12, height * 0.98, 0],
        [0.56, height * 0.16, 0.46],
      );
      return;
    }
    case 'driftwood': {
      addMesh(
        parent,
        'decor-driftwood-main',
        geometry.cylinder,
        materials.primary,
        // Centre at the 0.2 radius so the log rests on the floor
        // (slight embed, like the rocks) instead of floating.
        [0, 0.17, 0],
        [0.2, 1.9, 0.2],
        [0, 0, Math.PI / 2],
      );
      addMesh(
        parent,
        'decor-driftwood-branch',
        geometry.cylinder,
        materials.secondary,
        [0.42, height * 0.62, 0.1],
        [0.09, 0.85, 0.09],
        [0.15, 0, -0.75],
      );
      addMesh(
        parent,
        'decor-driftwood-knot',
        geometry.sphere,
        materials.secondary,
        [-0.72, 0.2, 0.06],
        [0.2, 0.2, 0.2],
      );
      return;
    }
    case 'grass': {
      for (const [index, [x, z, tiltX, tiltZ, fraction]] of GRASS_BLADES.entries()) {
        const bladeHeight = height * fraction;
        addMesh(
          parent,
          `decor-grass-blade-${index}`,
          geometry.cone,
          index % 2 === 0 ? materials.primary : materials.secondary,
          [x, bladeHeight / 2, z],
          [0.09, bladeHeight, 0.09],
          [tiltX, 0, tiltZ],
        );
      }
      return;
    }
    case 'stem': {
      addMesh(
        parent,
        'decor-stem-main',
        geometry.cylinder,
        materials.primary,
        [0, height / 2, 0],
        [0.06, height, 0.06],
      );
      for (const [index, fraction] of STEM_LEAF_FRACTIONS.entries()) {
        const side = index % 2 === 0 ? 1 : -1;
        addMesh(
          parent,
          `decor-stem-leaf-${index}`,
          geometry.cone,
          materials.secondary,
          [side * 0.2, height * fraction, 0],
          [0.13, 0.55, 0.13],
          [0, 0, side * -1.1],
        );
      }
      addMesh(
        parent,
        'decor-stem-bud',
        geometry.sphere,
        materials.secondary,
        [0, height, 0],
        [0.12, 0.16, 0.12],
      );
      return;
    }
  }
}

/**
 * Builds procedural decor meshes and owns their shared GPU resources.
 * Handles keep references until their owning DecorEntity is disposed,
 * so a shared geometry/material is released only after its final live
 * decor using it is gone (the `FishMeshFactory` precedent, #73).
 */
export class DecorMeshFactory {
  readonly #geometries = new Map<DecorMeshStyle, DecorGeometrySet>();
  readonly #materials = new Map<string, DecorMaterialSet>();

  create(definition: DecorDef, scale: number = definition.defaultScale): DecorMeshHandle {
    const geometry = this.#geometries.get(definition.meshStyle) ?? createGeometrySet();
    this.#geometries.set(definition.meshStyle, geometry);
    geometry.references += 1;

    const key = materialKey(definition);
    const materials = this.#materials.get(key) ?? createMaterialSet(definition);
    this.#materials.set(key, materials);
    materials.references += 1;

    const object = new THREE.Group();
    object.name = `decor-${definition.id}`;

    // Grounding: one cheap blob shadow under every item — no shadow
    // maps (docs/specs/tank-scene.md shadow policy), sized from the
    // item's collision radius at scale 1.
    const shadowRadius = definition.collisionRadius * BLOB_SHADOW_RADIUS_FACTOR;
    addMesh(
      object,
      'decor-blob-shadow',
      geometry.shadowCircle,
      materials.shadow,
      [0, BLOB_SHADOW_Y, 0],
      [shadowRadius, shadowRadius, shadowRadius],
      [-Math.PI / 2, 0, 0],
    );

    // Plants sway around a floor-level pivot; static items build
    // directly onto the object and expose no pivot.
    const swayPivot = definition.sway ? new THREE.Group() : undefined;
    if (swayPivot) {
      swayPivot.name = 'decor-sway-pivot';
      object.add(swayPivot);
    }
    buildDecorBody(definition, geometry, materials, swayPivot ?? object);

    object.scale.setScalar(scale);
    let released = false;
    return {
      object,
      swayPivot,
      release: (): void => {
        if (released) {
          return;
        }
        released = true;
        geometry.references -= 1;
        if (geometry.references === 0) {
          this.#geometries.delete(definition.meshStyle);
          disposeGeometrySet(geometry);
        }
        materials.references -= 1;
        if (materials.references === 0) {
          this.#materials.delete(key);
          disposeMaterialSet(materials);
        }
      },
    };
  }

  /** Release unused caches if a composition root abandons a factory. */
  dispose(): void {
    for (const geometry of this.#geometries.values()) {
      if (geometry.references === 0) {
        disposeGeometrySet(geometry);
      }
    }
    for (const materials of this.#materials.values()) {
      if (materials.references === 0) {
        disposeMaterialSet(materials);
      }
    }
  }
}

/** A live decoration instance backed by one static `DecorDef`. */
export class DecorEntity implements Entity {
  readonly object: THREE.Group;
  readonly definition: DecorDef;
  readonly id: string;
  /** Overall scale actually applied (saved scale, or the def default). */
  readonly scale: number;
  /** Per-instance sway phase offset in radians (plants only). */
  readonly swayPhaseRadians: number;
  #disposed = false;
  readonly #mesh: DecorMeshHandle;
  readonly #reducedMotionQuery: DecorReducedMotionQueryLike | undefined;
  #reducedMotion: boolean;
  #swayTimeSeconds = 0;
  #currentSwayAngle = 0;

  constructor(
    definition: DecorDef,
    factory: DecorMeshFactory = new DecorMeshFactory(),
    options: DecorEntityOptions = {},
  ) {
    this.definition = definition;
    this.id = options.id ?? definition.id;
    this.scale =
      options.scale !== undefined && Number.isFinite(options.scale) && options.scale > 0
        ? options.scale
        : definition.defaultScale;
    this.swayPhaseRadians = Number.isFinite(options.swayPhaseRadians)
      ? (options.swayPhaseRadians as number)
      : 0;
    this.#mesh = factory.create(definition, this.scale);
    this.object = this.#mesh.object;
    const position = options.position;
    this.object.position.set(
      position && Number.isFinite(position.x) ? position.x : 0,
      TANK_FLOOR_Y,
      position && Number.isFinite(position.z) ? position.z : 0,
    );
    this.object.rotation.y = Number.isFinite(options.rotationY)
      ? (options.rotationY as number)
      : 0;
    this.#reducedMotion =
      options.reducedMotionQuery?.matches ?? options.initialReducedMotion ?? false;
    this.#reducedMotionQuery = options.reducedMotionQuery;
    this.#reducedMotionQuery?.addEventListener('change', this.#handleReducedMotionChange);
  }

  readonly #handleReducedMotionChange = (event: { matches: boolean }): void => {
    this.#reducedMotion = event.matches;
  };

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get isReducedMotion(): boolean {
    return this.#reducedMotion;
  }

  /** True when this item sways (its def carries a sway profile). */
  get isSwaying(): boolean {
    return this.definition.sway !== undefined;
  }

  /** Sway angle applied by the latest `update()` (0 for static items). */
  get currentSwayAngle(): number {
    return this.#currentSwayAngle;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed) {
      return;
    }
    const pivot = this.#mesh.swayPivot;
    if (!pivot || !this.definition.sway) {
      return;
    }
    this.#swayTimeSeconds += clampDeltaSeconds(deltaSeconds);
    const angle = decorSwayAngle(
      this.#swayTimeSeconds,
      this.swayPhaseRadians,
      this.definition.sway,
      this.#reducedMotion,
    );
    this.#currentSwayAngle = angle;
    // Primary sway on Z, a smaller counter-sway on X so the motion does
    // not read as a flat side-to-side hinge. No allocations per frame.
    pivot.rotation.z = angle;
    pivot.rotation.x = angle * 0.35;
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
    this.#mesh.release();
    this.object.parent?.remove(this.object);
  }
}

/** Outcome of mapping saved decorations to live entities. */
export interface CreateDecorEntitiesFromSaveResult {
  /** Live decor, in saved order, sharing one mesh factory. */
  decorations: DecorEntity[];
  /** `type` ids with no catalog entry, in saved order. Those records
   *  stay untouched in the store snapshot — skipping is spawn-only. */
  skippedTypes: string[];
}

/** Golden-angle step so consecutive saved plants sway out of lockstep. */
const SWAY_PHASE_STEP_RADIANS = 2.399963229728653;

/**
 * Map persisted `SavedDecoration` records to live `DecorEntity`
 * instances (#73), mirroring `createFishEntitiesFromSave`: `type`
 * resolves through `DECOR_DEFS`; `id`, floor position, `rotationY`,
 * and `scale` carry over (invalid scales fall back to the def default
 * and `y` is pinned to `TANK_FLOOR_Y` by the entity). An unknown type
 * is skipped — never a crash, never a dropped save.
 */
export function createDecorEntitiesFromSave(
  savedDecorations: readonly SavedDecoration[],
  reducedMotionQuery?: DecorReducedMotionQueryLike,
): CreateDecorEntitiesFromSaveResult {
  const factory = new DecorMeshFactory();
  const decorations: DecorEntity[] = [];
  const skippedTypes: string[] = [];
  for (const saved of savedDecorations) {
    const definition = getDecorDef(saved.type);
    if (!definition) {
      skippedTypes.push(saved.type);
      continue;
    }
    decorations.push(
      new DecorEntity(definition, factory, {
        id: saved.id,
        scale: saved.scale,
        position: saved.position,
        rotationY: saved.rotationY,
        swayPhaseRadians: decorations.length * SWAY_PHASE_STEP_RADIANS,
        reducedMotionQuery,
      }),
    );
  }
  return { decorations, skippedTypes };
}
