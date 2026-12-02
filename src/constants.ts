export const MODULE_ID = 'atlas-foundry';
export const SOCKET_EVENT = `module.${MODULE_ID}`;

export const MODULE_TYPES = [
  'characters',
  'locations',
  'creatures',
  'items',
  'lore',
  'notes',
  'quests',
  'organizations',
  'cultures',
  'session-logs',
  'chronicles',
  'calendars',
  'deadlines',
] as const;

export type ModuleType = (typeof MODULE_TYPES)[number];
