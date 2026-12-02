import { describe, expect, it } from 'vitest';
import { MODULE_TYPES } from '../constants';
import { getTypeStyle } from './type-style';

describe('getTypeStyle', () => {
  it.each([...MODULE_TYPES, 'custom'] as const)('has a colour for %s', (type) => {
    expect(getTypeStyle(type).color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('uses the neutral colour for custom modules', () => {
    expect(getTypeStyle('custom').color).toBe('#94a3b8');
  });

  it('gives the document kinds different colours', () => {
    const colors = new Set(MODULE_TYPES.map((type) => getTypeStyle(type).color));
    expect(colors.size).toBeGreaterThan(8);
  });
});
