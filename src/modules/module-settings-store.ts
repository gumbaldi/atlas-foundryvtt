import { request } from '../api/client';
import { authManager } from '../auth/auth-manager';
import { parseModuleSettings, type ModuleSettings } from './module-settings';

const CHANGED_HOOK = 'atlas-foundry.moduleSettingsChanged';
const STALE_AFTER_MS = 10 * 60_000;

let current: ModuleSettings | null = null;
let loadedAt = 0;

export function getModuleSettings(): ModuleSettings | null {
  return current;
}

/** Stores the module settings found in a `/foundry/me` payload; fires the hook only when they changed. */
export function applyModuleSettings(raw: unknown): void {
  const parsed = parseModuleSettings(raw);
  if (!parsed) return;
  const changed = JSON.stringify(parsed) !== JSON.stringify(current);
  current = parsed;
  loadedAt = Date.now();
  if (changed) Hooks.callAll(CHANGED_HOOK);
}

export function clearModuleSettings(): void {
  const had = current !== null;
  current = null;
  loadedAt = 0;
  if (had) Hooks.callAll(CHANGED_HOOK);
}

/** Fetches the settings again when they are older than ten minutes; a failure keeps the previous data. */
export async function refreshModuleSettingsIfStale(): Promise<void> {
  if (current !== null && Date.now() - loadedAt < STALE_AFTER_MS) return;
  const epoch = authManager.getSessionEpoch();
  try {
    const me = await request<unknown>('/foundry/me');
    if (authManager.getSessionEpoch() !== epoch) return;
    applyModuleSettings(me);
  } catch {
    // Keep what we have; the next poll tries again.
  }
}

export function registerModuleSettings(): void {
  Hooks.on('atlas-foundry.authChanged', (payload: { state: string; me: unknown }) => {
    if (payload.state === 'active' && payload.me) applyModuleSettings(payload.me);
  });
}
