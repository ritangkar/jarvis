// The head and the views of every page inside an area, worked out from src/app/map.ts.
import type { ComponentChildren } from 'preact';
import { Headline, Menu, SegNav, Tabs } from '../design/ui';
import { backOf, MODULES, pageName, placeOf } from './map';
import { href, route } from './router';
import { HeadActions } from './shell';
import { Scenery, SCENIC } from '../areas/shared/scenery';

/** Today has its four pages side by side; every other section has up to three views, or none. */
export function AreaNav() {
  const p = placeOf(route.value.path); if (!p) return null; const { module: m, group: g, page } = p, view = g.pages.some(x => x[0] === page[0]);
  return <>{m.id === 'today' && !['focus', 'plan'].includes(page[0]) && <div class="lead-tabs"><Tabs label="Today" current={href(g.pages[0]![0])} items={MODULES[0]!.groups.map(x => [href(x.pages[0]![0]), x.name])} /></div>}{g.pages.length > 1 && view && <SegNav label={g.name} current={href(page[0])} items={g.pages.map(([a, n]) => [href(a), n])} />}</>;
}
/** Search, and what this section has besides its views. */
export function PageActions() {
  const p = placeOf(route.value.path), tools = p && p.group.name !== 'Household' && p.page[0] !== '' ? (p.group.tools ?? []).filter(t => t[0] !== p.page[0]) : [];
  return <><HeadActions />{tools.length > 0 && <Menu label={`More in ${p!.group.name}`} items={tools.map(([a, n]) => ({ label: n, href: href(a) }))} />}</>;
}
/** A page about one record: its sentence is the title and the arrow leads to its list. Everything else is named by the map. */
export function AreaPage({ main, second, children, title }: { at?: string; date?: ComponentChildren; main: string; second?: string; title?: string; children: ComponentChildren }) {
  const path = route.value.path, p = placeOf(path), back = backOf(path), record = Boolean(p && p.page[0] !== path && back?.path === p.page[0]), name = title ?? (record ? undefined : pageName(path));
  const scenic = !record && SCENIC.has(p?.page[0] ?? path); return <>{scenic && <Scenery />}<Headline scenic={scenic} back={back && { href: href(back.path), name: back.name, up: back.up }} date={name} main={main} second={second} actions={record ? <HeadActions /> : <PageActions />} />{!record && <AreaNav />}{children}</>;
}
/** The head of a page that belongs to Jarvis itself. */
export function ToolHead({ title, main = '', second, actions }: { title?: string; main?: string; second?: string; actions?: ComponentChildren }) { const path = route.value.path, b = backOf(path); return <Headline back={b && { href: href(b.path), name: b.name, up: b.up }} date={title ?? pageName(path)} main={main} second={second} actions={actions ?? <HeadActions />} />; }
