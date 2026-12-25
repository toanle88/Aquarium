import { describe, expect, it, vi } from 'vitest';

import { createAssetLoading } from './asset-loading.ts';

describe('createAssetLoading', () => {
  it('resolves settled with no failures when every item loads', async () => {
    const onLoad = vi.fn();
    const loading = createAssetLoading({ onLoad });

    loading.manager.itemStart('fish.glb');
    loading.manager.itemEnd('fish.glb');

    await expect(loading.settled).resolves.toEqual({ failedUrls: [] });
    expect(loading.hasFailed()).toBe(false);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onLoad).toHaveBeenCalledWith({ failedUrls: [] });
  });

  it('records failed URLs, calls onError, and still resolves (degraded)', async () => {
    const onError = vi.fn();
    const onLoad = vi.fn();
    const loading = createAssetLoading({ onError, onLoad });

    loading.manager.itemStart('missing.glb');
    loading.manager.itemError('missing.glb');
    loading.manager.itemEnd('missing.glb');

    await expect(loading.settled).resolves.toEqual({
      failedUrls: ['missing.glb'],
    });
    expect(loading.failedUrls).toEqual(['missing.glb']);
    expect(loading.hasFailed()).toBe(true);
    expect(onError).toHaveBeenCalledWith('missing.glb');
    expect(onLoad).toHaveBeenCalledWith({ failedUrls: ['missing.glb'] });
  });

  it('preserves failure order across multiple items', async () => {
    const loading = createAssetLoading();

    loading.manager.itemStart('a.glb');
    loading.manager.itemStart('b.glb');
    loading.manager.itemError('b.glb');
    loading.manager.itemEnd('b.glb');
    loading.manager.itemError('a.glb');
    loading.manager.itemEnd('a.glb');

    await expect(loading.settled).resolves.toEqual({
      failedUrls: ['b.glb', 'a.glb'],
    });
  });

  it('still settles when the onLoad hook throws', async () => {
    const loading = createAssetLoading({
      onLoad: () => {
        throw new Error('hook boom');
      },
    });

    loading.manager.itemStart('fish.glb');
    expect(() => loading.manager.itemEnd('fish.glb')).toThrow('hook boom');

    await expect(loading.settled).resolves.toEqual({ failedUrls: [] });
  });

  it('forwards progress (url, loadedItems, totalItems) to the hook', () => {
    const onProgress = vi.fn();
    const loading = createAssetLoading({ onProgress });

    loading.manager.itemStart('a.glb');
    loading.manager.itemStart('b.glb');
    loading.manager.itemEnd('a.glb');

    expect(onProgress).toHaveBeenCalledWith('a.glb', 1, 2);
  });
});
