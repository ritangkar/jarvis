// The added parts of a review (V3-13), and the notes that close a day.
import { useState } from 'preact/hooks';
import { Button, Card, Err, TextField } from '../../design/ui';
import type { DayData, RecType } from '../../data/schema.gen';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateShort, plural, rupees } from '../../rules/format';
import { localDay } from '../../rules/dates';
import { isEmpty, lookBack, type Look } from '../../rules/lookback';
import type { Figures } from '../../rules/review';
import { dayOf, saveDay } from '../shared/day';
import { trySave } from '../shared/data';
import { hrefOf } from '../shared/names';
import type { AnyRec } from '../../data/db';
import { LINE_TYPES, lineEvents } from '../life/timeline';

export const LOOK_TYPES: RecType[] = [...new Set<RecType>([...LINE_TYPES, 'card', 'path', 'allocation', 'task'])];
export const lookNow = (from: string, to: string): Look => lookBack({ today: today.value, cards: store.all('card'), books: store.all('book'), paths: store.all('path'), learning: store.all('learning'), trips: store.all('trip'), projects: store.all('project'), allocations: store.all('allocation'), days: store.all('day').map(d => ({ day: d.day!, data: d.data })), events: lineEvents(), documents: store.all('document'), tasks: store.all('task').filter(t => t.data.status === 'done' && t.data.doneAt).map(t => ({ day: localDay(new Date(t.data.doneAt!)), projectId: t.data.projectId })) }, from, to);
const Said = ({ title, l }: { title: string; l: Look['wins'] }) => (l.length ? <Card title={title} aside={String(l.length)}><ul class="stack-s">{l.slice(0, 12).map(x => <li key={x.day + x.text}>{x.text} <a class="small muted" href={href(`day/${x.day}`)}>{dateShort(x.day)}</a></li>)}</ul></Card> : null);
export function LookCards({ l }: { l: Look }) {
  if (isEmpty(l)) return null; const row = (n: string, v: string | number | false) => (v ? <tr key={n}><th scope="row">{n}</th><td>{v}</td></tr> : null), learned = l.cards || l.books.length || l.lessons || l.courses.length;
  return <>{learned || l.projectTasks || l.projectsDone.length || l.trips.length || l.saved ? <Card title="Learning, projects, travel"><table class="data"><tbody>{row('Cards revised', l.cards)}{row('Lessons done', l.lessons)}{row('Read', l.books.join(', '))}{row('Completed', l.courses.join(', '))}{row('Project tasks done', l.projectTasks)}{row('Projects finished', l.projectsDone.join(', '))}{row('Trips', l.trips.length > 0 && `${l.trips.join(', ')}, ${plural(l.tripDays, 'day')}`)}{row('Put aside for goals', l.saved !== 0 && rupees(l.saved))}</tbody></table></Card> : null}
    <Said title="Wins" l={l.wins} /><Said title="What was hard" l={l.challenges} /><Said title="Learned" l={l.lessonsLearned} />
    {l.highlights.length > 0 && <Card title="Moments" aside={<a class="link" href={href('life/timeline')}>Timeline</a>}><ul class="stack-s">{l.highlights.slice(0, 20).map((h, i) => { const r = store.find(h.type as RecType, h.id) as AnyRec | undefined, to = r && r.deletedAt === null ? hrefOf(r) : null; return <li key={h.id + i}>{to ? <a href={to}>{h.title}</a> : h.title} <span class="small muted">{dateShort(h.day)}</span></li>; })}</ul></Card>}</>;
}
/** This year beside the one before, only where both have something to show. */
export function YearByYear({ now, was, a, b }: { now: Figures; was: Figures; a: Look; b: Look }) {
  const y = [now.from.slice(0, 4), was.from.slice(0, 4)], rows: [string, string | number, string | number][] = [['Days with entries', now.loggedDays, was.loggedDays], ['Tasks done', now.tasksDone, was.tasksDone], ['Workouts', now.workouts, was.workouts], ...(now.money && was.money ? [['Money in', rupees(now.money.income), rupees(was.money.income)], ['Spending', rupees(now.money.spending), rupees(was.money.spending)], ['Kept', rupees(now.money.kept), rupees(was.money.kept)]] as [string, string, string][] : []), ['Goals achieved', now.achieved.length, was.achieved.length], ['Achievements at work', now.achievements.length, was.achievements.length], ['Read', a.books.length, b.books.length], ['Courses', a.courses.length, b.courses.length], ['Days travelling', a.tripDays, b.tripDays], ['Projects finished', a.projectsDone.length, b.projectsDone.length]];
  return <Card title="Year by year"><table class="data"><thead><tr><th>What</th><th>{y[1]}</th><th>{y[0]}{now.partial ? ', so far' : ''}</th></tr></thead><tbody>{rows.filter(r => r[1] || r[2]).map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[2]}</td><td>{r[1]}</td></tr>)}</tbody></table></Card>;
}
/** Wins, what was hard, what was learned: optional, kept with the day. */
export function DayNotes({ day, onSaved }: { day: string; onSaved?: () => void }) {
  const d = dayOf(day), [v, setV] = useState({ wins: d.wins ?? '', challenges: d.challenges ?? '', lesson: d.lesson ?? '' }), [err, setErr] = useState<string | null>(null), dirty = v.wins !== (d.wins ?? '') || v.challenges !== (d.challenges ?? '') || v.lesson !== (d.lesson ?? '');
  const ok = async (): Promise<void> => { const e = await trySave(saveDay(day, x => { const o = { ...x } as Record<string, unknown>; for (const [k, t] of Object.entries(v)) if (t.trim()) o[k] = t.trim(); else delete o[k]; return o as DayData; }), 'Kept with the day.'); if (e) setErr(e); else onSaved?.(); };
  return <div class="stack"><TextField label="What went well" area value={v.wins} onValue={wins => setV({ ...v, wins })} /><TextField label="What was hard" area value={v.challenges} onValue={challenges => setV({ ...v, challenges })} /><TextField label="What you learned" area value={v.lesson} onValue={lesson => setV({ ...v, lesson })} />{err && <Err>{err}</Err>}<Button disabled={!dirty} onClick={() => void ok()}>Keep these</Button></div>;
}
