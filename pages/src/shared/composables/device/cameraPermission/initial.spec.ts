import { afterEach, describe, expect, it, vi } from 'vitest';

function installPermissionsStub({ state = 'prompt' } = {}) {
  const listeners = [];
  const result = {
    state,
    addEventListener: (_event, fn) => listeners.push(fn),
    removeEventListener: (_event, fn) => {
      const idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    },
    fire: () => listeners.forEach((fn) => fn()),
  };
  const query = vi.fn().mockResolvedValue(result);
  globalThis.navigator = {
    ...globalThis.navigator,
    permissions: { query },
    mediaDevices: globalThis.navigator?.mediaDevices,
  };
  return { result, query };
}

async function loadComposable() {
  vi.resetModules();
  const mod = await import('@shared/composables/device/services/useCameraPermission');
  // Let the side-effectful checkExistingPermission() microtask settle.
  await Promise.resolve();
  await Promise.resolve();
  return mod.useCameraPermission();
}

describe('useCameraPermission — initial permission check', () => {
  afterEach(() => {
    delete globalThis.navigator.permissions;
    delete globalThis.navigator.mediaDevices;
  });

  it('marks permission granted when Permissions API reports granted', async () => {
    installPermissionsStub({ state: 'granted' });

    const cam = await loadComposable();

    expect(cam.hasCameraPermission.value).toBe(true);
    expect(cam.permissionDenied.value).toBe(false);
  });

  it('marks permission denied when Permissions API reports denied', async () => {
    installPermissionsStub({ state: 'denied' });

    const cam = await loadComposable();

    expect(cam.hasCameraPermission.value).toBe(false);
    expect(cam.permissionDenied.value).toBe(true);
  });

  it('stays neutral when Permissions API reports prompt', async () => {
    installPermissionsStub({ state: 'prompt' });

    const cam = await loadComposable();

    expect(cam.hasCameraPermission.value).toBe(false);
    expect(cam.permissionDenied.value).toBe(false);
  });

  it('does not crash when Permissions API is unavailable', async () => {
    // No navigator.permissions at all
    globalThis.navigator = { ...globalThis.navigator };
    delete globalThis.navigator.permissions;

    const cam = await loadComposable();

    expect(cam.hasCameraPermission.value).toBe(false);
    expect(cam.permissionDenied.value).toBe(false);
  });

  it('reacts to permissionStatus change events', async () => {
    const { result } = installPermissionsStub({ state: 'prompt' });

    const cam = await loadComposable();
    expect(cam.hasCameraPermission.value).toBe(false);

    // Simulate the browser transitioning to granted.
    result.state = 'granted';
    result.fire();

    expect(cam.hasCameraPermission.value).toBe(true);
    expect(cam.permissionDenied.value).toBe(false);
  });

  it('reacts when permission transitions to denied', async () => {
    const { result } = installPermissionsStub({ state: 'prompt' });

    const cam = await loadComposable();

    result.state = 'denied';
    result.fire();

    expect(cam.permissionDenied.value).toBe(true);
    expect(cam.hasCameraPermission.value).toBe(false);
  });

  it('swallows errors thrown by navigator.permissions.query', async () => {
    const query = vi.fn().mockRejectedValue(new Error('no query for you'));
    globalThis.navigator = {
      ...globalThis.navigator,
      permissions: { query },
    };

    const cam = await loadComposable();

    expect(cam.isCheckingPermission.value).toBe(false);
    expect(cam.hasCameraPermission.value).toBe(false);
  });
});
