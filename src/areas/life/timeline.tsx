import { AddHere } from '../shared/parts';
// The life timeline and earlier years (V3-4.3, V3-13.5).
import { useState } from 'preact/hooks';
import { Button, Card, Empty, Item, Loading, Select, TextField } from '../../design/ui';
import type { DataOf, RecType } from '../../data/schema.gen';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateMid, dateYear, monthLong, plural } from '../../rules/format';
import { monthOf } from '../../rules/dates';
import { events, sayYears, THEMES, yearsAgo, type Event, type Sources, type Theme } from '../../rules/timeline';
import { useTypes } from '../shared/data';
import { openCrud } from '../shared/crud';
import { hrefOf, KINDS } from '../shared/names';
import type { AnyRec } from '../../data/db';
import { Page } from './index';

export const LINE_TYPES: RecType[] = ['moment', 'careerEntry', 'achievement', 'trip', 'goal', 'savingsGoal', 'txn', 'visit', 'testResult', 'medicine', 'allergy', 'symptom', 'measurement', 'document', 'learning', 'book', 'project', 'importantDate', 'day', 'debt', 'upkeep'];
export const lineEvents = (): Event[] => events(Object.fromEntries(LINE_TYPES.map(t => [t, store.all(t)])) as unknown as Sources, today.value);
export const openMoment = (id?: string, initial: Partial<DataOf['moment']> & { day?: string } = {}): void => openCrud({ type: 'moment', id, title: id ? 'Edit moment' : 'New moment', dated: true, draft: !Object.keys(initial).length, initial: { kind: 'personal', day: today.value, ...initial }, fields: [{ key: 'title', label: 'What happened?', need: 'Type what happened.' }, { key: 'day', label: 'Day', kind: 'date', need: 'Choose the day.', hint: 'Also years ago' }, { key: 'kind', label: 'Theme', kind: 'select', options: THEMES }, { key: 'text', label: 'More about it', kind: 'area' }, { key: 'links', label: 'Links', kind: 'links', more: true }] });
const ICON: Record<Theme, 'flag'> = { personal: 'star', career: 'briefcase', travel: 'map', goals: 'target', money: 'wallet', health: 'heart-pulse', learning: 'graduation-cap', projects: 'square-kanban', journal: 'book-open' } as never;
export function EventRow({ e }: { e: Event }) {
  const r = store.find(e.type as RecType, e.id) as AnyRec | undefined; const icon = ICON[e.theme] ?? KINDS[e.type].icon, detail = [e.to ? `${dateMid(e.day)} to ${dateYear(e.to)}` : dateMid(e.day), e.detail.length > 140 ? `${e.detail.slice(0, 137)}…` : e.detail].filter(Boolean).join(', ');
  return e.type === 'moment' ? <Item icon={icon} title={e.title} detail={detail} onClick={() => openMoment(e.id)} /> : <Item icon={icon} title={e.title} detail={detail} href={r ? hrefOf(r) ?? undefined : undefined} />;
}
export function Timeline() {
  const ready = useTypes(LINE_TYPES), [theme, setTheme] = useState(''), [year, setYear] = useState(''), [month, setMonth] = useState(''), [q, setQ] = useState(''), [show, setShow] = useState(80); if (!ready) return <Loading />;
  const all = lineEvents().filter(e => !e.small || theme === 'health' || theme === e.theme), words = q.toLowerCase().split(/\s+/).filter(Boolean), l = all.filter(e => (!theme || e.theme === theme) && (!year || e.day.startsWith(year)) && (!month || e.day.slice(5, 7) === month) && words.every(w => `${e.title} ${e.detail}`.toLowerCase().includes(w))), page = l.slice(0, show), months = [...new Set(page.map(e => monthOf(e.day)))], years = [...new Set(all.map(e => e.day.slice(0, 4)))], ago = yearsAgo(all, today.value);
  return <Page at="life/timeline" main={l.length ? `${plural(l.length, 'moment')}${year ? ` in ${year}` : ''}.` : ''} second={!year && years.length > 1 ? `From ${years.at(-1)} to ${years[0]}.` : undefined}><div class="cols two"><div class="stack"><AddHere items={[{ label: 'Add a moment', run: () => openMoment() }]} empty={!store.all('moment').length} />{months.map(m => <Card key={m} title={monthLong(m)}><div class="rows">{page.filter(e => monthOf(e.day) === m).map((e, i) => <EventRow key={`${e.id}${i}`} e={e} />)}</div></Card>)}{!l.length && <Empty>Trips, jobs, goals, visits and what you add yourself. It fills itself from your records.</Empty>}{l.length > page.length && <Button onClick={() => setShow(show + 200)}>Show older</Button>}</div>
    <div class="stack"><Card title="Find"><div class="stack"><TextField label="Search the timeline" value={q} onValue={setQ} /><div class="g2"><Select label="Year" none="All" value={year} onValue={setYear} options={years.map(y => [y, y])} /><Select label="Month" none="All" value={month} onValue={setMonth} options={Array.from({ length: 12 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return [n, monthLong(`2027-${n}`).split(' ')[0]!]; })} /></div><Select label="Theme" none="All" value={theme} onValue={setTheme} options={THEMES} /></div></Card>
      {ago.map(a => <Card key={a.years} title={`${sayYears(a.years)}, around today`}><div class="rows">{a.list.map((e, i) => <EventRow key={`${e.id}${i}`} e={e} />)}</div></Card>)}</div></div></Page>;
}
export const wholeHealth = (): Event[] => lineEvents().filter(e => e.theme === 'health');
export const linkLine = href('life/timeline');
