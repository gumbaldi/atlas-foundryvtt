import { describe, expect, it } from 'vitest';
import { LUCIDE_ICONS } from './lucide-icons';
import { DEFAULT_LUCIDE_ICON } from './module-settings';

const NAMES = [
  'Anchor',
  'Archive',
  'ArrowRightLeft',
  'Axe',
  'Backpack',
  'Biohazard',
  'Bird',
  'BookMarked',
  'BookOpen',
  'Bot',
  'Box',
  'Brain',
  'Briefcase',
  'Bug',
  'Building',
  'Building2',
  'Calendar',
  'CalendarCheck',
  'CalendarClock',
  'CalendarDays',
  'CalendarRange',
  'Cat',
  'CheckSquare',
  'CircuitBoard',
  'ClipboardList',
  'Clock',
  'Code',
  'Compass',
  'Cpu',
  'Crosshair',
  'Crown',
  'Database',
  'Dog',
  'DoorOpen',
  'Eye',
  'Feather',
  'FileText',
  'Fingerprint',
  'Fish',
  'Flag',
  'Flame',
  'Flower2',
  'Footprints',
  'Gem',
  'GitBranch',
  'Glasses',
  'Globe',
  'GraduationCap',
  'Hammer',
  'Heart',
  'History',
  'Home',
  'Hourglass',
  'Key',
  'Landmark',
  'Leaf',
  'Library',
  'Lightbulb',
  'Lock',
  'Map',
  'MapPin',
  'MessageSquare',
  'Moon',
  'Mountain',
  'Music',
  'Navigation',
  'Network',
  'Newspaper',
  'NotebookPen',
  'NotebookTabs',
  'Package',
  'Palette',
  'Pencil',
  'Rabbit',
  'Radio',
  'Route',
  'Satellite',
  'Scroll',
  'Search',
  'Shield',
  'ShieldAlert',
  'ShieldOff',
  'ShoppingBag',
  'Skull',
  'Snail',
  'Star',
  'StickyNote',
  'Sun',
  'Sword',
  'Swords',
  'Target',
  'Telescope',
  'Terminal',
  'TreeDeciduous',
  'TreePine',
  'Trophy',
  'Turtle',
  'User',
  'UserCheck',
  'Users',
  'Warehouse',
  'Watch',
  'Waves',
  'Waypoints',
  'Wifi',
  'Worm',
  'Wrench',
  'Zap',
];

describe('LUCIDE_ICONS', () => {
  it('lists the 108 names', () => {
    expect(NAMES).toHaveLength(108);
    expect(Object.keys(LUCIDE_ICONS)).toHaveLength(108);
  });

  it('maps every name to a non-empty icon node array', () => {
    for (const name of NAMES) {
      const icon = LUCIDE_ICONS[name];
      expect(Array.isArray(icon), name).toBe(true);
      expect(icon?.length, name).toBeGreaterThan(0);
    }
  });

  it('has no names beyond the list', () => {
    expect(Object.keys(LUCIDE_ICONS).sort()).toEqual([...NAMES].sort());
  });

  it('contains every default icon of the built-in module types', () => {
    for (const name of Object.values(DEFAULT_LUCIDE_ICON)) {
      expect(LUCIDE_ICONS[name], name).toBeDefined();
    }
  });
});
