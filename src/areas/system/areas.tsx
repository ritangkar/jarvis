// More: the areas that are not in the bottom bar, and Jarvis itself. Today, Money and Body list their own sections.
import { Card, Headline, IconButton, NavRow } from '../../design/ui';
import { MODULES, TOOLS, type Group } from '../../app/map';
import { thingOf } from '../../app/pictures';
import { go, href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { store, today, useTypes } from '../shared/data';
import { diffDays } from '../../rules/dates';
import { dateMid, dateShort, plural } from '../../rules/format';
import { sayDue } from '../../rules/upkeep';
import type { RecType } from '../../data/schema.gen';
import { lastBackup } from './backup-due';

const TYPES: RecType[] = ['goal', 'note', 'day', 'review', 'project', 'achievement', 'workTarget', 'skill', 'careerEntry', 'stock', 'item', 'trip', 'card', 'contact', 'document', 'moment', 'finding', 'backupLog', 'note'];
const n = (count: number, word: string, many?: string): string => (count ? plural(count, word, many) : '');
/** How a section stands, from what was logged. Nothing to say means nothing is said. */
const SAY: Record<string, () => string> = {
  'mind/goals': () => { const g = store.all('goal').filter(x => x.data.status === 'active').length; return g ? `${g} active` : ''; }, 'mind/notes': () => n(store.all('note').filter(x => x.data.kind === 'note').length, 'note'), 'mind/journal': () => { const l = store.all('day').filter(d => Object.values(d.data.journal ?? {}).some(j => j.text)).map(d => d.day!).sort().pop(); return l ? (l === today.value ? 'Written today' : `Last on ${dateShort(l)}`) : ''; },
  'work/projects': () => { const p = store.all('project').filter(x => x.data.status === 'active' && !x.data.archived).length; return p ? `${p} active` : ''; }, 'work/targets': () => n(store.all('achievement').length, 'achievement'), 'work/skills': () => n(store.all('skill').length, 'skill'),
  household: () => { const low = store.all('stock').filter(s => s.data.min !== undefined && s.data.qty <= s.data.min).length; return low ? `${low} running low` : n(store.all('item').length, 'thing'); }, travel: () => { const t = store.all('trip').filter(x => x.data.end >= today.value && x.data.status !== 'cancelled').sort((a, b) => a.data.start.localeCompare(b.data.start))[0]; return t ? (t.data.start <= today.value ? `${t.data.name}, now` : `${t.data.name}, ${sayDue(t.data.start, today.value)}`) : ''; }, learn: () => n(store.all('card').length, 'card'), 'life/people': () => n(store.all('contact').length, 'person', 'people'), 'profile/documents': () => { const l = store.all('document').filter(d => !d.data.archived), soon = l.filter(d => d.data.expiry && diffDays(today.value, d.data.expiry) >= 0 && diffDays(today.value, d.data.expiry) <= 60)[0]; return soon ? `One ends ${dateMid(soon.data.expiry!)}` : n(l.length, 'paper'); }, 'life/timeline': () => n(store.all('moment').length, 'moment'),
  insights: () => { const f = store.all('finding').filter(x => (x.data.state ?? 'new') === 'new').length; return f ? `${f} new` : ''; }, backup: () => { const l = lastBackup(); return l ? `Last on ${dateShort(l)}` : ''; },
};
export function GroupRows({ groups, say }: { groups: Group[]; say?: Record<string, () => string> }) { return <>{groups.map(g => { const [path] = g.pages[0]!; return <NavRow key={path} href={href(path)} icon={g.icon} thing={thingOf(path)} name={g.name} status={(say ?? SAY)[path]?.() || undefined} />; })}</>; }
export function More() {
  const ready = useTypes(TYPES), say = ready ? SAY : {}; // The page stands at once; what is known joins when the records are read.
  return <><Headline date="More" main="" actions={<><HeadActions /><IconButton label="Settings" icon="settings" onClick={() => go('settings')} /></>} /><nav aria-label="More" class="cols even"><Card title="Your days"><GroupRows groups={MODULES[0]!.groups.slice(1)} say={say} /></Card>{MODULES.filter(m => !['today', 'money', 'body'].includes(m.id)).map(m => { const own = m.groups[0]!.name === 'Overview', l = own ? m.groups.slice(1) : m.groups; return <Card key={m.id} title={own ? <a class="plainlink" href={href(m.path)}>{m.name}</a> : m.name}>{m.id === 'insights' ? <><NavRow href={href('insights')} icon="lightbulb" thing="bulb" name="Insights" status={say.insights?.() || undefined} /><NavRow href={href('insights/rules')} icon="sliders-horizontal" thing="gears" name="Rules" /></> : <>{own && <NavRow href={href(m.path)} icon={m.icon} thing={thingOf(m.path)} name={`${m.name} overview`} />}<GroupRows groups={l} say={say} /></>}</Card>; })}
    <Card title="Jarvis">{TOOLS.map(([p, name, icon]) => <NavRow key={p} href={href(p)} icon={icon} thing={thingOf(p)} name={name} status={say[p]?.() || undefined} />)}</Card></nav></>;
}
