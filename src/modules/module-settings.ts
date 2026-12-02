import { AtlasModuleSettingsSchema } from '../atlas-types';
import { MODULE_TYPES, type ModuleType } from '../constants';

/**
 * Pure rules for the campaign's module names, icons and active modules.
 * No Foundry globals in here, so everything is unit-testable in plain Node.
 */

export type Lang = 'de' | 'en';

/** Foundry language `de` selects German, anything else English. */
export function toLang(foundryLang: string): Lang {
  return foundryLang === 'de' ? 'de' : 'en';
}

export type IconRef =
  | { kind: 'lucide'; name: string }
  | { kind: 'game-icon'; slug: string }
  | { kind: 'fa'; className: string };

export interface ModuleIconChoice {
  ref: IconRef;
  fallback: IconRef;
}

/** Atlas default Lucide icon per built-in module type. */
export const DEFAULT_LUCIDE_ICON: Record<ModuleType, string> = {
  characters: 'Swords',
  locations: 'MapPin',
  creatures: 'Bug',
  items: 'Package',
  lore: 'BookOpen',
  notes: 'StickyNote',
  quests: 'Target',
  organizations: 'Users',
  cultures: 'Globe',
  'session-logs': 'ClipboardList',
  chronicles: 'GitBranch',
  calendars: 'Calendar',
  deadlines: 'Hourglass',
};

export const CUSTOM_MODULE_FA_ICON: IconRef = { kind: 'fa', className: 'fa-solid fa-puzzle-piece' };

export interface ModuleSettings {
  /** `null` means "no information": every built-in type is active. */
  enabledTypes: ModuleType[] | null;
  types: Partial<Record<ModuleType, { label: { de: string; en: string }; icon?: string }>>;
  custom: Record<string, { label: string; icon?: string }>;
}

function isModuleType(type: string): type is ModuleType {
  return (MODULE_TYPES as readonly string[]).includes(type);
}

export function parseModuleSettings(raw: unknown): ModuleSettings | null {
  const parsed = AtlasModuleSettingsSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { enabledModuleTypes, modules, customModules } = parsed.data;

  const types: ModuleSettings['types'] = {};
  for (const entry of modules ?? []) {
    if (isModuleType(entry.type)) {
      types[entry.type] =
        entry.icon === undefined ? { label: entry.label } : { label: entry.label, icon: entry.icon };
    }
  }

  const custom: ModuleSettings['custom'] = {};
  for (const entry of customModules ?? []) {
    custom[entry.id] = entry.icon === undefined ? { label: entry.label } : { label: entry.label, icon: entry.icon };
  }

  const known = MODULE_TYPES.filter((type) => enabledModuleTypes?.includes(type));
  return { enabledTypes: known.length > 0 ? known : null, types, custom };
}

export function activeModuleTypes(settings: ModuleSettings | null): ModuleType[] {
  const enabled = settings?.enabledTypes;
  if (!enabled || enabled.length === 0) return [...MODULE_TYPES];
  return MODULE_TYPES.filter((type) => enabled.includes(type));
}

export function resolveModuleName(
  settings: ModuleSettings | null,
  moduleType: string,
  opts: { lang: Lang; fallback: string; customModuleId?: string; customLabel?: string | null },
): string {
  const { lang, fallback, customModuleId, customLabel } = opts;
  if (moduleType === 'custom') {
    const known = customModuleId ? settings?.custom[customModuleId]?.label : undefined;
    if (known) return known;
    return customLabel || fallback;
  }
  if (!isModuleType(moduleType)) return fallback;
  const label = settings?.types[moduleType]?.label;
  if (!label) return fallback;
  const other: Lang = lang === 'de' ? 'en' : 'de';
  return label[lang] || label[other] || fallback;
}

const GAME_ICON_PREFIX = 'game-icons:';
const GAME_ICON_SLUG = /^[a-z0-9][a-z0-9-]*$/;
const LUCIDE_NAME = /^[A-Z][A-Za-z0-9]*$/;

/** Never returns the `fa` kind; anything outside the grammar is "no choice" (`null`). */
export function parseIconRef(raw: string | null | undefined): IconRef | null {
  if (!raw) return null;
  if (raw.startsWith(GAME_ICON_PREFIX)) {
    const slug = raw.slice(GAME_ICON_PREFIX.length).split(':')[0] ?? '';
    return GAME_ICON_SLUG.test(slug) ? { kind: 'game-icon', slug } : null;
  }
  return LUCIDE_NAME.test(raw) ? { kind: 'lucide', name: raw } : null;
}

export function resolveModuleIcon(
  settings: ModuleSettings | null,
  moduleType: string,
  customModuleId?: string,
): ModuleIconChoice {
  if (moduleType === 'custom') {
    const chosen = parseIconRef(customModuleId ? settings?.custom[customModuleId]?.icon : undefined);
    return { ref: chosen ?? CUSTOM_MODULE_FA_ICON, fallback: CUSTOM_MODULE_FA_ICON };
  }
  if (!isModuleType(moduleType)) return { ref: CUSTOM_MODULE_FA_ICON, fallback: CUSTOM_MODULE_FA_ICON };
  const fallback: IconRef = { kind: 'lucide', name: DEFAULT_LUCIDE_ICON[moduleType] };
  const chosen = parseIconRef(settings?.types[moduleType]?.icon);
  return { ref: chosen ?? fallback, fallback };
}

/** Drops selected types that are no longer active. */
export function reconcileSelectedTypes(
  selected: ReadonlySet<ModuleType>,
  active: readonly ModuleType[],
): Set<ModuleType> {
  return new Set([...selected].filter((type) => active.includes(type)));
}
