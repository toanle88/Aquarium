import * as THREE from 'three';

/** Outcome of a finished asset load batch. */
export interface AssetLoadOutcome {
  /** URLs that failed to load, in the order they failed. */
  failedUrls: readonly string[];
}

export interface AssetLoadingHooks {
  /** Called once every queued item has finished (successfully or not). */
  onLoad?: (outcome: AssetLoadOutcome) => void;
  /** Called per failed item; the URL is also recorded in `failedUrls`. */
  onError?: (url: string) => void;
  onProgress?: (url: string, loadedItems: number, totalItems: number) => void;
}

export interface AssetLoading {
  /** Pass to Three.js loaders (e.g. `GLTFLoader`) so loads are tracked. */
  manager: THREE.LoadingManager;
  /** URLs that have failed so far, in the order they failed. Live array. */
  failedUrls: string[];
  /**
   * Resolves once all queued items finish. Never rejects and never hangs
   * on a failed item: the promise resolves with `failedUrls` populated so
   * the caller can swap in a placeholder and keep the game running
   * (zero-stress failure fallback, issue #9). Await it only after
   * queueing loads through `manager`; with nothing queued it stays pending.
   */
  settled: Promise<AssetLoadOutcome>;
  hasFailed: () => boolean;
}

/**
 * Create a `THREE.LoadingManager` with a failure fallback (issue #9).
 * The standard in `docs/standards/threejs.md` says all asset loads go
 * through this factory; budgets/naming live there, not in code.
 */
export function createAssetLoading(hooks: AssetLoadingHooks = {}): AssetLoading {
  const failedUrls: string[] = [];
  let resolveSettled: ((outcome: AssetLoadOutcome) => void) | undefined;
  const settled = new Promise<AssetLoadOutcome>((resolve) => {
    resolveSettled = resolve;
  });

  const manager = new THREE.LoadingManager();
  manager.onLoad = () => {
    const outcome: AssetLoadOutcome = { failedUrls: [...failedUrls] };
    // Resolve first: a throwing caller hook must never hang `settled`
    // (the failure-fallback guarantee is that this always settles).
    resolveSettled?.(outcome);
    hooks.onLoad?.(outcome);
  };
  manager.onError = (url) => {
    failedUrls.push(url);
    hooks.onError?.(url);
  };
  manager.onProgress = (url, loadedItems, totalItems) => {
    hooks.onProgress?.(url, loadedItems, totalItems);
  };

  return {
    manager,
    failedUrls,
    settled,
    hasFailed: () => failedUrls.length > 0,
  };
}
