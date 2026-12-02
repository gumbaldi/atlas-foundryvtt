import { describe, expect, it } from 'vitest';
import { moduleIconHtml, type IconEnv } from './module-icon';
import type { ModuleIconChoice } from './module-settings';

const env = (gameIconsActive: boolean): IconEnv => ({ gameIconsActive, route: (path) => path });

const target: ModuleIconChoice = {
  ref: { kind: 'lucide', name: 'Target' },
  fallback: { kind: 'lucide', name: 'Target' },
};

describe('moduleIconHtml', () => {
  it('draws a Lucide icon as inline svg', () => {
    const html = moduleIconHtml(
      { ref: { kind: 'lucide', name: 'Swords' }, fallback: { kind: 'lucide', name: 'Target' } },
      env(false),
    );
    expect(html).toContain('<svg');
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('stroke="currentColor"');
    expect(html).toContain('class="atlas-foundry-module-icon"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/ (width|height)=/);
  });

  it('draws the fallback for an unknown Lucide name', () => {
    const html = moduleIconHtml(
      { ref: { kind: 'lucide', name: 'NoSuchIcon' }, fallback: { kind: 'lucide', name: 'Target' } },
      env(false),
    );
    expect(html).toBe(moduleIconHtml(target, env(false)));
  });

  it('draws a game icon as a masked span when game-icons-net is active', () => {
    const html = moduleIconHtml(
      { ref: { kind: 'game-icon', slug: 'sword-brandish' }, fallback: { kind: 'lucide', name: 'Target' } },
      env(true),
    );
    expect(html).toContain('<span class="atlas-foundry-module-icon atlas-foundry-module-icon-mask"');
    expect(html).toContain(
      "--atlas-module-icon-url:url('modules/game-icons-net/blacktransparent/sword-brandish.svg')",
    );
  });

  it('draws the fallback for a game icon when game-icons-net is not active', () => {
    const html = moduleIconHtml(
      { ref: { kind: 'game-icon', slug: 'sword-brandish' }, fallback: { kind: 'lucide', name: 'Target' } },
      env(false),
    );
    expect(html).toBe(moduleIconHtml(target, env(false)));
  });

  it.each(["a'b", 'a b', '', '-a', 'A', '../x'])('draws the fallback for the unsafe slug %j', (slug) => {
    const html = moduleIconHtml(
      { ref: { kind: 'game-icon', slug }, fallback: { kind: 'lucide', name: 'Target' } },
      env(true),
    );
    expect(html).toBe(moduleIconHtml(target, env(true)));
  });

  it('draws a Font Awesome icon', () => {
    const html = moduleIconHtml(
      {
        ref: { kind: 'fa', className: 'fa-solid fa-puzzle-piece' },
        fallback: { kind: 'lucide', name: 'Target' },
      },
      env(false),
    );
    expect(html).toBe('<i class="fa-solid fa-puzzle-piece atlas-foundry-module-icon" aria-hidden="true"></i>');
  });

  it('draws the puzzle piece when the fallback cannot be drawn either', () => {
    const html = moduleIconHtml(
      { ref: { kind: 'lucide', name: 'Nope' }, fallback: { kind: 'game-icon', slug: 'sword-brandish' } },
      env(false),
    );
    expect(html).toBe('<i class="fa-solid fa-puzzle-piece atlas-foundry-module-icon" aria-hidden="true"></i>');
  });
});
