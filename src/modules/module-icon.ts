import { LUCIDE_ICONS } from './lucide-icons';
import { CUSTOM_MODULE_FA_ICON, type IconRef, type ModuleIconChoice } from './module-settings';

/**
 * Draws a module icon from an Atlas icon reference. Lucide icons are bundled as
 * inline SVG, game icons come from the `game-icons-net` Foundry module when it is
 * active, anything else falls back. No Foundry global is touched at module level.
 */

export interface IconEnv {
  gameIconsActive: boolean;
  route: (path: string) => string;
}

export function defaultIconEnv(): IconEnv {
  return {
    gameIconsActive: game.modules.get('game-icons-net')?.active === true,
    route: (path) => foundry.utils.getRoute(path),
  };
}

const GAME_ICON_SLUG = /^[a-z0-9][a-z0-9-]*$/;

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function lucideHtml(name: string): string | null {
  if (!Object.prototype.hasOwnProperty.call(LUCIDE_ICONS, name)) return null;
  const node = LUCIDE_ICONS[name];
  if (!node) return null;
  const children = node
    .map(([tag, attrs]) => {
      const attributes = Object.entries(attrs)
        .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
        .map(([key, value]) => ` ${key}="${escapeAttr(String(value))}"`)
        .join('');
      return `<${tag}${attributes}/>`;
    })
    .join('');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" class="atlas-foundry-module-icon" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
    `aria-hidden="true">${children}</svg>`
  );
}

function gameIconHtml(slug: string, env: IconEnv): string | null {
  if (!env.gameIconsActive || !GAME_ICON_SLUG.test(slug)) return null;
  const url = env.route(`modules/game-icons-net/blacktransparent/${slug}.svg`);
  return (
    '<span class="atlas-foundry-module-icon atlas-foundry-module-icon-mask" aria-hidden="true" ' +
    `style="--atlas-module-icon-url:url('${escapeAttr(url)}')"></span>`
  );
}

function faHtml(className: string): string {
  return `<i class="${escapeAttr(className)} atlas-foundry-module-icon" aria-hidden="true"></i>`;
}

function refHtml(ref: IconRef, env: IconEnv): string | null {
  switch (ref.kind) {
    case 'lucide':
      return lucideHtml(ref.name);
    case 'game-icon':
      return gameIconHtml(ref.slug, env);
    case 'fa':
      return faHtml(ref.className);
  }
}

export function moduleIconHtml(choice: ModuleIconChoice, env: IconEnv = defaultIconEnv()): string {
  return (
    refHtml(choice.ref, env) ??
    refHtml(choice.fallback, env) ??
    refHtml(CUSTOM_MODULE_FA_ICON, env) ??
    ''
  );
}

export function moduleIconElement(choice: ModuleIconChoice, env?: IconEnv): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = moduleIconHtml(choice, env);
  return template.content.firstElementChild as HTMLElement;
}
