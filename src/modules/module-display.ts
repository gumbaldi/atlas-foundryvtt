import { t } from '../i18n';
import type { ModuleType } from '../constants';
import { moduleIconElement as renderIconElement, moduleIconHtml as renderIconHtml } from './module-icon';
import { activeModuleTypes, resolveModuleIcon, resolveModuleName, toLang } from './module-settings';
import { getModuleSettings } from './module-settings-store';

/**
 * Glue between the campaign's module settings and the screens: every surface asks
 * here for the name, icon and active list of a module. The decisions themselves live
 * in the pure rules (`module-settings.ts`) and the renderer (`module-icon.ts`).
 */

function builtInName(moduleType: string): string {
  const key = moduleType === 'custom' ? 'ATLASFOUNDRY.Search.CustomModule' : `ATLASFOUNDRY.ModuleTypes.${moduleType}`;
  const text = t(key);
  // An unknown module type has no language key; localize hands the key back.
  return text === key ? moduleType : text;
}

export function moduleName(moduleType: string, opts: { customModuleId?: string; customLabel?: string | null } = {}): string {
  return resolveModuleName(getModuleSettings(), moduleType, {
    lang: toLang(game.i18n.lang),
    fallback: builtInName(moduleType),
    ...opts,
  });
}

export function moduleIconHtml(moduleType: string, customModuleId?: string): string {
  return renderIconHtml(resolveModuleIcon(getModuleSettings(), moduleType, customModuleId));
}

export function moduleIconElement(moduleType: string, customModuleId?: string): HTMLElement {
  return renderIconElement(resolveModuleIcon(getModuleSettings(), moduleType, customModuleId));
}

export function activeTypes(): ModuleType[] {
  return activeModuleTypes(getModuleSettings());
}
