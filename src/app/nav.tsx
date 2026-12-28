// The head and the tabs of every page inside an area, worked out from src/app/map.ts.
import type { ComponentChildren } from 'preact';
import { Headline, Tabs } from '../design/ui';
import { pageName, placeOf } from './map';
import { href, route } from './router';
import { HeadActions } from './shell';

/** First row: the sections of the area (on a laptop the sidebar shows them). Second row: the pages of the section. */
export function AreaNav() {
  const p = placeOf(route.value.path); if (!p) return null; const { module: m, group: g, page } = p;
  return <><div class="lead-tabs"><Tabs label={m.name} current={href(g.pages[0]![0])} items={m.groups.map(x => [href(x.pages[0]![0]), x.name])} /></div>{g.pages.length > 1 && !(g.pages[0]![0] === '') && <div class="sub-tabs"><Tabs label={g.name} current={href(page[0])} items={g.pages.map(([a, n]) => [href(a), n])} /></div>}</>;
}
/** date = only for a page about one record: the way back, or its kind. Everything else is named by the map. */
export function AreaPage({ date, main, second, children }: { at?: string; date?: ComponentChildren; main: string; second?: string; children: ComponentChildren }) {
  const p = placeOf(route.value.path), name = pageName(route.value.path); return <><Headline date={date ?? name} crumb={!date && p && p.module.name !== name ? p.module.name : undefined} main={main} second={second} actions={<HeadActions />} /><AreaNav />{children}</>;
}
