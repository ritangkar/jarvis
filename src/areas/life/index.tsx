// Life: household, travel, people, papers and the timeline, behind one door.
import type { ComponentChildren } from 'preact';
import { Card, Empty, Headline, Item, Loading, Tabs } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { RecType } from '../../data/schema.gen';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { dateMid, dateYear, plural } from '../../rules/format';
import { addDays, diffDays, localDay } from '../../rules/dates';
import { nextYearly } from '../../rules/mind';
import { nextDue, nextTalk, sayDue } from '../../rules/upkeep';
import { useTypes } from '../shared/data';
import { People } from './people';
import { Timeline } from './timeline';

const TABS: [string, string][] = [['life', 'Overview'], ['life/timeline', 'Timeline'], ['life/people', 'People'], ['household', 'Household'], ['travel', 'Travel'], ['profile/documents', 'Documents']];
export const Page = ({ at, date = 'Life', main, second, children }: { at: string; date?: ComponentChildren; main: string; second?: string; children: ComponentChildren }) => <><Headline date={date} main={main} second={second} actions={<HeadActions />} /><Tabs label="Life" current={href(at)} items={TABS.map(([p, t]) => [href(p), t])} />{children}</>;
export function Life({ parts }: { parts: string[] }) { return parts[0] === 'timeline' ? <Timeline /> : parts[0] === 'people' ? <People /> : <Hub />; }

const TYPES: RecType[] = ['trip', 'upkeep', 'item', 'stock', 'contact', 'importantDate', 'document'];
interface Next { day: string; title: string; detail: string; href: string; icon: 'map' | 'wrench' | 'gift' | 'users' | 'id-card' | 'umbrella' | 'stethoscope' }
/** What comes next in life outside work and money, in one list. */
export function comingUp(t: string, until: string): Next[] {
  const out: Next[] = [], put = (day: string | null | undefined, x: Omit<Next, 'day'>): void => { if (day && day <= until) out.push({ day, ...x }); };
  for (const x of store.all('trip')) if (x.data.end >= t && !['done', 'cancelled', 'idea'].includes(x.data.status)) put(x.data.start, { title: x.data.name, detail: x.data.place ?? 'Trip', href: href(`travel/${x.id}`), icon: 'map' });
  for (const x of store.all('upkeep')) if (!x.data.archived) put(nextDue(x.data), { title: x.data.name, detail: x.data.kind === 'care' ? 'Preventive care' : 'Upkeep', href: href(x.data.kind === 'care' ? 'body/medical/care' : 'household/upkeep'), icon: x.data.kind === 'care' ? 'stethoscope' : 'wrench' });
  for (const x of store.all('importantDate')) put(nextYearly(x.data.monthDay, t), { title: x.data.name, detail: x.data.kind === 'birthday' ? 'Birthday' : x.data.kind === 'anniversary' ? 'Anniversary' : 'Important date', href: href('profile/dates'), icon: 'gift' });
  for (const x of store.all('contact')) put(nextTalk(x.data, localDay(new Date(x.createdAt))), { title: `Get in touch with ${x.data.name}`, detail: x.data.relationship ?? 'Contact', href: href(`profile/contacts/${x.id}`), icon: 'users' });
  for (const x of store.all('document')) if (!x.data.archived && x.data.expiry && x.data.expiry >= addDays(t, -30)) put(x.data.expiry, { title: x.data.name, detail: 'Expires', href: href(`profile/documents/${x.id}`), icon: 'id-card' });
  for (const x of store.all('item')) if (!x.data.archived && x.data.warrantyTo && x.data.warrantyTo >= t) put(x.data.warrantyTo, { title: x.data.name, detail: 'Warranty ends', href: href(`household/things/${x.id}`), icon: 'umbrella' });
  return out.sort((a, b) => a.day.localeCompare(b.day));
}
function Hub() {
  const ready = useTypes(TYPES); if (!ready) return <Loading />; const t = today.value, next = comingUp(t, addDays(t, 60)), trips = store.all('trip').filter(x => x.data.end >= t && x.data.status !== 'cancelled').sort((a, b) => a.data.start.localeCompare(b.data.start)), low = store.all('stock').filter(s => s.data.min !== undefined && s.data.qty <= s.data.min).length;
  const door = (to: string, icon: 'house' | 'map' | 'users' | 'id-card' | 'flag' | 'gift', title: string, detail: string) => <Item href={href(to)} icon={icon} title={title} detail={detail}><Icon name="chevron-right" small cls="faded" /></Item>;
  return <Page at="life" main={next.length ? `${next[0]!.title}${next[0]!.day < t ? ' was due' : ''} ${sayDue(next[0]!.day, t)}.` : 'Nothing is due soon.'}><div class="cols even"><Card title="Places"><div class="rows">{door('household', 'house', 'Household', [plural(store.all('item').length, 'thing'), low ? `${low} running low` : ''].filter(Boolean).join(' · '))}{door('travel', 'map', 'Travel', trips[0] ? `${trips[0].data.name}, ${trips[0].data.start <= t ? 'now' : sayDue(trips[0].data.start, t)}` : 'No trip planned')}{door('life/people', 'users', 'People', plural(store.all('contact').length, 'person', 'people'))}{door('profile/dates', 'gift', 'Important dates', plural(store.all('importantDate').length, 'date'))}{door('profile/documents', 'id-card', 'Documents', plural(store.all('document').filter(d => !d.data.archived).length, 'document'))}{door('life/timeline', 'flag', 'Timeline', 'Your story so far')}</div></Card>
    <Card title="Next 60 days" aside={next.length ? String(next.length) : undefined}>{next.length ? <div class="rows">{next.slice(0, 14).map(x => <Item key={x.title + x.day + x.detail} href={x.href} icon={x.icon} title={x.title} detail={`${x.detail} · ${diffDays(t, x.day) < 300 ? dateMid(x.day) : dateYear(x.day)}`} value={sayDue(x.day, t)} />)}</div> : <Empty>Trips, birthdays, services and expiry dates show here.</Empty>}</Card></div></Page>;
}
