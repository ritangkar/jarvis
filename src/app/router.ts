// Addresses after the # sign. A page keeps its place when you go back.
import { signal } from '@preact/signals';
import { isReturn } from '../auth/google';
export interface Route { path: string; parts: string[]; query: URLSearchParams }
/** An answer from Google is never an address in the app, so its token never becomes a route. */
const parse = (): Route => { const [p = '', q = ''] = (isReturn(location.hash) ? '' : location.hash).replace(/^#\/?/, '').split('?'); const path = p.replace(/\/+$/, ''); return { path, parts: path ? path.split('/').map(decodeURIComponent) : [], query: new URLSearchParams(q) }; };
export const route = signal<Route>(typeof location === 'undefined' ? { path: '', parts: [], query: new URLSearchParams() } : parse());
export const href = (path: string, query?: Record<string, string>): string => `#/${path}${query && Object.keys(query).length ? '?' + new URLSearchParams(query) : ''}`;
export const go = (path: string, query?: Record<string, string>): void => { location.hash = href(path, query).slice(1); };
export const replace = (path: string, query?: Record<string, string>): void => { history.replaceState(history.state, '', href(path, query)); route.value = parse(); };
export const back = (fallback = ''): void => { if ((history.state as { n?: number } | null)?.n) history.back(); else go(fallback); };

const places = new Map<number, number>(); let at = 0, top = 0;
export function startRouter(): void {
  history.scrollRestoration = 'manual';
  at = (history.state as { n?: number } | null)?.n ?? 0; top = at; history.replaceState({ n: at }, ''); route.value = parse();
  window.addEventListener('scroll', () => places.set(at, window.scrollY), { passive: true });
  let swiped = false; window.addEventListener('popstate', e => { swiped = Boolean((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition); });
  window.addEventListener('hashchange', () => {
    const known = (history.state as { n?: number } | null)?.n, isNew = known === undefined;
    if (isNew) { at = ++top; places.delete(at); history.replaceState({ n: at }, ''); } else at = known;
    const old = route.value.path, next = parse(); if (next.path === old && isNew) { route.value = next; return; } // only a filter changed
    const change = (): void => { route.value = next; }, soft = 'startViewTransition' in document && !swiped && !document.hidden && !document.querySelector('dialog[open]') && !matchMedia('(prefers-reduced-motion: reduce)').matches; swiped = false;
    // The old page fades into the new one. Presses go through at once, and a phone's own back gesture is left alone.
    if (soft) (document as Document & { startViewTransition(f: () => Promise<void>): { finished: Promise<void>; ready: Promise<void> } }).startViewTransition(async () => { change(); await new Promise(r => setTimeout(r, 0)); }).ready.catch(() => {}); else change();
    const y = isNew ? 0 : places.get(at) ?? 0;
    let tries = 0; const settle = (): void => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && tries++ < 20) setTimeout(settle, 30); };
    requestAnimationFrame(settle);
    // The title is read out on a new page. While the page is still loading its title may be replaced, so this looks again for a second.
    // Someone who is in a field or on a button already is never taken out of it.
    const turn = at; let looks = 0; const title = (): void => {
      if (turn !== at) return; const on = document.activeElement, h = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main');
      if (looks === 0 ? !on?.matches('main input,main textarea,main select,dialog *') : !on || on === document.body || (on.matches('main') && on !== h)) h?.focus({ preventScroll: true });
      if (looks++ < 7) setTimeout(title, 150);
    };
    if (isNew) requestAnimationFrame(title);
  });
}
