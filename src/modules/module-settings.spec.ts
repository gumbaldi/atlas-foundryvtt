import { describe, expect, it } from 'vitest';
import { MODULE_TYPES } from '../constants';
import {
  CUSTOM_MODULE_FA_ICON,
  activeModuleTypes,
  parseIconRef,
  parseModuleSettings,
  reconcileSelectedTypes,
  resolveModuleIcon,
  resolveModuleName,
  toLang,
} from './module-settings';

describe('parseModuleSettings', () => {
  it('returns null for non-objects', () => {
    expect(parseModuleSettings(null)).toBeNull();
    expect(parseModuleSettings('x')).toBeNull();
    expect(parseModuleSettings(5)).toBeNull();
  });

  it('parses an empty object into empty settings', () => {
    expect(parseModuleSettings({})).toEqual({ enabledTypes: null, types: {}, custom: {} });
  });

  it('returns null when a field has the wrong shape', () => {
    expect(parseModuleSettings({ enabledModuleTypes: 'x' })).toBeNull();
  });

  it('keeps only known module types', () => {
    const settings = parseModuleSettings({
      modules: [
        { type: 'quests', label: { de: 'Aufträge', en: 'Jobs' }, icon: 'Skull' },
        { type: 'appointments', label: { de: 'A', en: 'A' } },
      ],
    });
    expect(Object.keys(settings?.types ?? {})).toEqual(['quests']);
  });

  it('keeps custom modules by id', () => {
    const settings = parseModuleSettings({ customModules: [{ id: 'abc', label: 'Bestiary', icon: 'Bug' }] });
    expect(settings?.custom).toEqual({ abc: { label: 'Bestiary', icon: 'Bug' } });
  });

  it('sets enabledTypes to null when the list is empty or holds only unknown types', () => {
    expect(parseModuleSettings({ enabledModuleTypes: [] })?.enabledTypes).toBeNull();
    expect(parseModuleSettings({ enabledModuleTypes: ['custom', 'appointments'] })?.enabledTypes).toBeNull();
  });

  it('drops custom and unknown types from enabledTypes', () => {
    expect(parseModuleSettings({ enabledModuleTypes: ['quests', 'custom', 'appointments'] })?.enabledTypes).toEqual([
      'quests',
    ]);
  });
});

describe('activeModuleTypes', () => {
  it('returns known types in the fixed MODULE_TYPES order', () => {
    const settings = parseModuleSettings({ enabledModuleTypes: ['quests', 'characters', 'custom', 'appointments'] });
    expect(activeModuleTypes(settings)).toEqual(['characters', 'quests']);
  });

  it('returns all types when there is no information', () => {
    expect(activeModuleTypes(null)).toEqual([...MODULE_TYPES]);
    expect(activeModuleTypes(parseModuleSettings({}))).toEqual([...MODULE_TYPES]);
    expect(activeModuleTypes(parseModuleSettings({ enabledModuleTypes: [] }))).toEqual([...MODULE_TYPES]);
    expect(activeModuleTypes(parseModuleSettings({ enabledModuleTypes: 'x' }))).toEqual([...MODULE_TYPES]);
  });
});

describe('resolveModuleName', () => {
  const settings = parseModuleSettings({
    modules: [{ type: 'quests', label: { de: 'Aufträge', en: 'Jobs' } }],
  });

  it('picks the label of the chosen language', () => {
    expect(resolveModuleName(settings, 'quests', { lang: 'de', fallback: 'Quests' })).toBe('Aufträge');
    expect(resolveModuleName(settings, 'quests', { lang: 'en', fallback: 'Quests' })).toBe('Jobs');
  });

  it('falls back to the other language when the chosen one is empty', () => {
    const partial = parseModuleSettings({ modules: [{ type: 'quests', label: { de: '', en: 'Jobs' } }] });
    expect(resolveModuleName(partial, 'quests', { lang: 'de', fallback: 'Quests' })).toBe('Jobs');
  });

  it('falls back to the caller name for unknown types and missing settings', () => {
    expect(resolveModuleName(settings, 'items', { lang: 'en', fallback: 'Items' })).toBe('Items');
    expect(resolveModuleName(null, 'quests', { lang: 'en', fallback: 'Quests' })).toBe('Quests');
  });

  it('falls back to the caller name when both languages are empty', () => {
    const empty = parseModuleSettings({ modules: [{ type: 'quests', label: { de: '', en: '' } }] });
    expect(resolveModuleName(empty, 'quests', { lang: 'en', fallback: 'Quests' })).toBe('Quests');
  });

  describe('custom module', () => {
    const withCustom = parseModuleSettings({ customModules: [{ id: 'abc', label: 'Bestiary' }] });

    it('uses the label of a known custom module id', () => {
      expect(resolveModuleName(withCustom, 'custom', { lang: 'en', fallback: 'Custom', customModuleId: 'abc' })).toBe(
        'Bestiary',
      );
    });

    it('uses customLabel for an unknown id', () => {
      expect(
        resolveModuleName(withCustom, 'custom', {
          lang: 'en',
          fallback: 'Custom',
          customModuleId: 'zzz',
          customLabel: 'Hit label',
        }),
      ).toBe('Hit label');
    });

    it('uses the fallback for an unknown id without customLabel', () => {
      expect(resolveModuleName(withCustom, 'custom', { lang: 'en', fallback: 'Custom', customModuleId: 'zzz' })).toBe(
        'Custom',
      );
    });
  });
});

describe('parseIconRef', () => {
  it('parses a Lucide name', () => {
    expect(parseIconRef('Swords')).toEqual({ kind: 'lucide', name: 'Swords' });
  });

  it('parses game-icons references and ignores the hash', () => {
    expect(parseIconRef('game-icons:sword-brandish:abc123')).toEqual({ kind: 'game-icon', slug: 'sword-brandish' });
    expect(parseIconRef('game-icons:3d-glasses')).toEqual({ kind: 'game-icon', slug: '3d-glasses' });
  });

  it('rejects invalid references', () => {
    for (const raw of ['game-icons:', 'game-icons:../x', 'game-icons:A_B', '', undefined, 'fa-solid fa-x', 'swords']) {
      expect(parseIconRef(raw)).toBeNull();
    }
  });

  it('rejects null', () => {
    expect(parseIconRef(null)).toBeNull();
  });
});

describe('resolveModuleIcon', () => {
  const settings = parseModuleSettings({
    modules: [
      { type: 'characters', label: { de: 'a', en: 'a' }, icon: 'Swords' },
      { type: 'quests', label: { de: 'b', en: 'b' }, icon: 'Skull' },
      { type: 'items', label: { de: 'c', en: 'c' }, icon: 'not valid!' },
    ],
    customModules: [{ id: 'abc', label: 'Bestiary', icon: 'Bug' }],
  });

  it('uses the campaign icon and the default as fallback', () => {
    expect(resolveModuleIcon(settings, 'characters')).toEqual({
      ref: { kind: 'lucide', name: 'Swords' },
      fallback: { kind: 'lucide', name: 'Swords' },
    });
    expect(resolveModuleIcon(settings, 'quests')).toEqual({
      ref: { kind: 'lucide', name: 'Skull' },
      fallback: { kind: 'lucide', name: 'Target' },
    });
  });

  it('uses the fallback as ref when the icon string is invalid', () => {
    const choice = resolveModuleIcon(settings, 'items');
    expect(choice.ref).toEqual(choice.fallback);
    expect(choice.ref).toEqual({ kind: 'lucide', name: 'Package' });
  });

  it('uses the default icon for a type absent from the settings', () => {
    expect(resolveModuleIcon(settings, 'lore').ref).toEqual({ kind: 'lucide', name: 'BookOpen' });
    expect(resolveModuleIcon(null, 'lore').ref).toEqual({ kind: 'lucide', name: 'BookOpen' });
  });

  it('uses the custom module icon with the puzzle piece as fallback', () => {
    expect(resolveModuleIcon(settings, 'custom', 'abc')).toEqual({
      ref: { kind: 'lucide', name: 'Bug' },
      fallback: CUSTOM_MODULE_FA_ICON,
    });
  });

  it('uses the puzzle piece for custom without or with an unknown id', () => {
    expect(resolveModuleIcon(settings, 'custom')).toEqual({ ref: CUSTOM_MODULE_FA_ICON, fallback: CUSTOM_MODULE_FA_ICON });
    expect(resolveModuleIcon(settings, 'custom', 'zzz')).toEqual({
      ref: CUSTOM_MODULE_FA_ICON,
      fallback: CUSTOM_MODULE_FA_ICON,
    });
  });
});

describe('reconcileSelectedTypes', () => {
  it('drops selected types that are no longer active', () => {
    expect(reconcileSelectedTypes(new Set(['quests', 'lore']), ['quests', 'items'])).toEqual(new Set(['quests']));
  });

  it('keeps an empty selection empty', () => {
    expect(reconcileSelectedTypes(new Set(), ['quests']).size).toBe(0);
  });
});

describe('toLang', () => {
  it('maps de to de and everything else to en', () => {
    expect(toLang('de')).toBe('de');
    expect(toLang('en')).toBe('en');
    expect(toLang('fr')).toBe('en');
    expect(toLang('')).toBe('en');
  });
});
