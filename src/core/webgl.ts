// WebGL support detection (issue #7). Three.js r188+ requires WebGL2;
// browsers/devices without it get a friendly fallback message instead
// of a crash or a scary error (zero-stress for kids).

/** Friendly, calm message shown when WebGL2 is unavailable. */
export const WEBGL_FALLBACK_MESSAGE =
  'Oh no — this browser cannot show the 3D tank. Please try a newer browser or device, like a recent iPad, tablet, or computer.';

/**
 * Minimal context factory for testability: returns a WebGL context
 * (or null / throws when unavailable) for the given context type.
 */
export type WebGLContextFactory = (contextType: string) => unknown;

function defaultContextFactory(contextType: string): unknown {
  const canvas = document.createElement('canvas');
  return canvas.getContext(contextType);
}

/**
 * True only when a WebGL2 context can be created. WebGL1-only browsers
 * are reported as unsupported because current Three.js needs WebGL2.
 * Never throws: any failure (no canvas, creation throws) is `false`.
 */
export function isWebGL2Available(
  createContext: WebGLContextFactory = defaultContextFactory,
): boolean {
  try {
    return createContext('webgl2') !== null;
  } catch {
    return false;
  }
}
