import { h } from 'preact';
import { ICONS, type IconName } from './icons.gen';
export type { IconName };
/** Decoration only: the words beside an icon carry the meaning. */
export function Icon({ name, small, cls = '' }: { name: IconName; small?: boolean; cls?: string }) {
  return <svg class={`icon ${small ? 's' : ''} ${cls}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {ICONS[name].map(([tag, attrs]) => h(tag as 'path', attrs as object))}
  </svg>;
}
