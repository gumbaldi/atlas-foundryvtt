import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = { expanded: true, linked: true, hud: true };
vi.mock('./settings', () => ({
  getShowHud: () => state.hud,
  setShowHud: vi.fn(),
  getShowHudPanels: () => state.expanded,
  setShowHudPanels: vi.fn(async (value: boolean) => (state.expanded = value)),
}));
vi.mock('./auth/auth-manager', () => ({ authManager: { isLinked: () => state.linked } }));
vi.mock('./controls', () => ({ ensureAtlasGroup: vi.fn() }));
vi.mock('./i18n', () => ({ t: (key: string, data?: { count?: number }) => `${key}${data?.count !== undefined ? `:${data.count}` : ''}` }));
vi.mock('./modules/module-display', () => ({
  moduleIconElement: (type: string) => {
    const el = new FakeEl();
    el.className = `module-icon-${type}`;
    return el;
  },
}));

class FakeEl {
  id = '';
  className = '';
  title = '';
  type = '';
  textContent = '';
  parentElement: FakeEl | null = null;
  children: FakeEl[] = [];
  listeners: Record<string, () => void> = {};
  addEventListener(name: string, fn: () => void): void {
    this.listeners[name] = fn;
  }
  appendChild(child: FakeEl): FakeEl {
    child.parentElement = this;
    this.children.push(child);
    return child;
  }
  append(...nodes: FakeEl[]): void {
    nodes.forEach((n) => this.appendChild(n));
  }
  replaceChildren(...nodes: FakeEl[]): void {
    this.children = [];
    nodes.forEach((n) => this.appendChild(n));
  }
  remove(): void {
    if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
    this.parentElement = null;
    hudRemoved.push(this.id);
  }
}

let hud: FakeEl;
let hudRemoved: string[];
vi.mock('./hud-right', () => ({
  getRightHud: () => hud,
  removeRightHudIfEmpty: vi.fn(),
}));

describe('HUD toggle', () => {
  beforeEach(() => {
    vi.resetModules();
    hud = new FakeEl();
    hudRemoved = [];
    state.expanded = true;
    state.linked = true;
    vi.stubGlobal('document', {
      getElementById: (id: string) => hud.children.find((c) => c.id === id) ?? null,
      createElement: () => new FakeEl(),
    });
  });

  it('shows a chevron while expanded and a count pill while collapsed', async () => {
    const { reportHudSection, HUD_TOGGLE_ID } = await import('./hud-panels');
    reportHudSection('quests', 2);
    reportHudSection('links', 3);
    const toggle = hud.children.find((c) => c.id === HUD_TOGGLE_ID)!;
    expect(toggle.className).not.toContain('collapsed');
    expect(toggle.children.map((c) => c.className)).toEqual(['fa-solid fa-chevron-up']);

    state.expanded = false;
    reportHudSection('links', 3);
    expect(toggle.className).toContain('collapsed');
    expect(toggle.title).toBe('ATLASFOUNDRY.Hud.Expand:5');
    expect(toggle.children[0]?.className).toBe('fa-solid fa-chevron-down');
    const parts = toggle.children.slice(1).map((part) => ({ icon: part.children[0]?.className, count: part.children[1]?.textContent }));
    expect(parts).toEqual([
      { icon: 'module-icon-quests', count: '2' },
      { icon: 'fa-solid fa-link', count: '3' },
    ]);

    reportHudSection('quests', 0);
    expect(toggle.children.slice(1).map((part) => part.children[0]?.className)).toEqual(['fa-solid fa-link']);
  });

  it('lists the deadline part after the quest part and drops it at a count of 0', async () => {
    const { reportHudSection, HUD_TOGGLE_ID } = await import('./hud-panels');
    state.expanded = false;
    reportHudSection('deadlines', 3);
    reportHudSection('quests', 2);
    const toggle = hud.children.find((c) => c.id === HUD_TOGGLE_ID)!;
    expect(toggle.children.slice(1).map((part) => ({ icon: part.children[0]?.className, count: part.children[1]?.textContent }))).toEqual([
      { icon: 'module-icon-quests', count: '2' },
      { icon: 'module-icon-deadlines', count: '3' },
    ]);

    reportHudSection('deadlines', 0);
    expect(toggle.children.slice(1).map((part) => part.children[0]?.className)).toEqual(['module-icon-quests']);
  });

  it('is removed once no panel has entries any more, or when signed out', async () => {
    const { reportHudSection, HUD_TOGGLE_ID } = await import('./hud-panels');
    reportHudSection('quests', 1);
    reportHudSection('links', 1);
    reportHudSection('quests', 0);
    expect(hud.children.some((c) => c.id === HUD_TOGGLE_ID)).toBe(true);
    reportHudSection('links', 0);
    expect(hud.children.some((c) => c.id === HUD_TOGGLE_ID)).toBe(false);

    reportHudSection('quests', 1);
    state.linked = false;
    reportHudSection('quests', 1);
    expect(hud.children.some((c) => c.id === HUD_TOGGLE_ID)).toBe(false);
  });

  it('flips the shared setting on click', async () => {
    const { reportHudSection, HUD_TOGGLE_ID } = await import('./hud-panels');
    const { setShowHudPanels } = await import('./settings');
    reportHudSection('quests', 1);
    hud.children.find((c) => c.id === HUD_TOGGLE_ID)!.listeners.click?.();
    expect(setShowHudPanels).toHaveBeenCalledWith(false);
  });
});
