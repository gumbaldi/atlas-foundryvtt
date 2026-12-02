import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const callAll = vi.fn();
const on = vi.fn();
vi.stubGlobal('Hooks', { callAll, on });

const getSessionEpoch = vi.fn(() => 1);
vi.mock('../auth/auth-manager', () => ({ authManager: { getSessionEpoch } }));
const request = vi.fn();
vi.mock('../api/client', () => ({ request }));

const { applyModuleSettings, clearModuleSettings, getModuleSettings, refreshModuleSettingsIfStale, registerModuleSettings } =
  await import('./module-settings-store');

const HOOK = 'atlas-foundry.moduleSettingsChanged';
const PAYLOAD = { enabledModuleTypes: ['quests'], modules: [{ type: 'quests', label: { de: 'A', en: 'B' } }] };
const OTHER = { enabledModuleTypes: ['quests'], modules: [{ type: 'quests', label: { de: 'C', en: 'D' } }] };
const STALE_MS = 10 * 60_000 + 1;

describe('module settings store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearModuleSettings();
    callAll.mockClear();
    on.mockClear();
    request.mockReset();
    getSessionEpoch.mockReset();
    getSessionEpoch.mockReturnValue(1);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores parsed settings and fires the hook once', () => {
    applyModuleSettings(PAYLOAD);

    expect(getModuleSettings()).toEqual({
      enabledTypes: ['quests'],
      types: { quests: { label: { de: 'A', en: 'B' } } },
      custom: {},
    });
    expect(callAll).toHaveBeenCalledOnce();
    expect(callAll).toHaveBeenCalledWith(HOOK);
  });

  it('does not fire the hook again for an identical payload', () => {
    applyModuleSettings(PAYLOAD);
    applyModuleSettings(PAYLOAD);

    expect(callAll).toHaveBeenCalledOnce();
  });

  it('ignores garbage on an empty store', () => {
    applyModuleSettings('garbage');

    expect(getModuleSettings()).toBeNull();
    expect(callAll).not.toHaveBeenCalled();
  });

  it('clears the store, fires once, and stays silent on an empty store', () => {
    applyModuleSettings(PAYLOAD);
    callAll.mockClear();

    clearModuleSettings();
    expect(getModuleSettings()).toBeNull();
    expect(callAll).toHaveBeenCalledOnce();

    clearModuleSettings();
    expect(callAll).toHaveBeenCalledOnce();
  });

  it('does not request while fresh and requests /foundry/me once when stale', async () => {
    applyModuleSettings(PAYLOAD);
    request.mockResolvedValue(OTHER);

    await refreshModuleSettingsIfStale();
    expect(request).not.toHaveBeenCalled();

    vi.advanceTimersByTime(STALE_MS);
    await refreshModuleSettingsIfStale();

    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith('/foundry/me');
    expect(getModuleSettings()?.types.quests?.label).toEqual({ de: 'C', en: 'D' });
  });

  it('requests on an empty store', async () => {
    request.mockResolvedValue(PAYLOAD);

    await refreshModuleSettingsIfStale();

    expect(request).toHaveBeenCalledOnce();
    expect(getModuleSettings()).not.toBeNull();
  });

  it('keeps the previous settings when the request fails', async () => {
    applyModuleSettings(PAYLOAD);
    callAll.mockClear();
    vi.advanceTimersByTime(STALE_MS);
    request.mockRejectedValue(new Error('offline'));

    await expect(refreshModuleSettingsIfStale()).resolves.toBeUndefined();

    expect(getModuleSettings()?.types.quests?.label).toEqual({ de: 'A', en: 'B' });
    expect(callAll).not.toHaveBeenCalled();
  });

  it('drops a result that started under an older session epoch', async () => {
    applyModuleSettings(PAYLOAD);
    callAll.mockClear();
    vi.advanceTimersByTime(STALE_MS);
    getSessionEpoch.mockReturnValueOnce(1).mockReturnValueOnce(2);
    request.mockResolvedValue(OTHER);

    await refreshModuleSettingsIfStale();

    expect(getModuleSettings()?.types.quests?.label).toEqual({ de: 'A', en: 'B' });
    expect(callAll).not.toHaveBeenCalled();
  });

  describe('authChanged subscription', () => {
    function authChangedHandler(): (payload: { state: string; me: unknown }) => void {
      registerModuleSettings();
      const call = on.mock.calls.find(([name]) => name === 'atlas-foundry.authChanged');
      expect(call).toBeDefined();
      return call![1];
    }

    it('applies the me payload of an active session', () => {
      authChangedHandler()({ state: 'active', me: PAYLOAD });

      expect(getModuleSettings()).not.toBeNull();
    });

    it('applies nothing without me or when signed out', () => {
      const handler = authChangedHandler();
      handler({ state: 'active', me: null });
      handler({ state: 'loggedOut', me: null });
      handler({ state: 'loggedOut', me: PAYLOAD });

      expect(getModuleSettings()).toBeNull();
      expect(callAll).not.toHaveBeenCalled();
    });
  });
});
