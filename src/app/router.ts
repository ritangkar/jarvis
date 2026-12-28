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
  window.addEventListener('hashchange', () => {
    const known = (history.state as { n?: number } | null)?.n, isNew = known === undefined;
    if (isNew) { at = ++top; places.delete(at); history.replaceState({ n: at }, ''); } else at = known;
    const old = route.value.path; route.value = parse(); if (route.value.path === old && isNew) return; // only a filter changed
    const y = isNew ? 0 : places.get(at) ?? 0;
    let tries = 0; const settle = (): void => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && tries++ < 20) setTimeout(settle, 30); };
    requestAnimationFrame(settle);
    if (isNew) requestAnimationFrame(() => (document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main'))?.focus({ preventScroll: true }));
  });
}
