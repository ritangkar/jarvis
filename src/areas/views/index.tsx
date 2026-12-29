// Views over what is there already: dots, goal map, wheel, letter (FR-VIS-02 to FR-VIS-05). Nothing is kept twice.
import { useEffect, useState } from 'preact/hooks';
import { Card, Empty, FEEL, Item, MOODS, Loading, ProgressBar, Segmented, Select, toast } from '../../design/ui';
import { ChartCard, DotsLegend, Outline, Tree, Wheel, YearDots, type TreeNode } from '../../design/charts';
import type { RecType } from '../../data/schema.gen';
import type { Json } from '../../data/shapes';
import { store, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { addDays, FIRST_DAY, isDate } from '../../rules/dates';
import { dateMid, dateYear, pct, plain, plural } from '../../rules/format';
import { wheelScore } from '../../rules/goals';
import { habitShare } from '../../rules/wheel';
import { figuresFor, latestReady, periodEnd } from '../../rules/review';
import { writeLetter, type Letter } from '../../rules/letter';
import { unpaidBills } from '../../rules/book';
import { leftovers } from '../../rules/plan';
import { settled, useTypes } from '../shared/data';
import { areas } from '../shared/settings';
import { goals, MIND_TYPES, progress, reviewInput, sayProgress } from '../mind/service';
import { reviewId, sayPeriod } from '../mind/reviews';
import { STATUS } from '../mind/goals';
import { doneDays, habits, NONE, ruleOf } from '../habits/service';
import { book, history } from '../money/service';
import { planData } from '../day/service';
import { ViewPage } from './tabs';
import { Board } from './board';
import { letterDue, letterOf } from './letter';

const TYPES: RecType[] = [...new Set([...MIND_TYPES, 'board', 'image'] as RecType[])];
export function Views({ parts }: { parts: string[] }) {
  const ready = useTypes(TYPES), [p, id] = parts; if (!ready) return <Loading />;
  switch (p) { case 'board': return <Board />; case 'dots': return <Dots />; case 'map': return <GoalMap />; case 'wheel': return <Balance />; case 'letter': return <LetterPage start={id} />; default: return <Overview />; }
}
function Overview() { return <ViewPage at="views" main="Five ways to look at it." second="All from what you logged."><Card><nav aria-label="Views" class="rows"><Item href={href('views/board')} icon="layout-grid" title="Vision board" detail="Words, colours and pictures for the year" /><Item href={href('views/dots')} icon="calendar-days" title="Year in dots" detail="One dot a day, by mood or energy" /><Item href={href('views/map')} icon="target" title="Goal map" detail="Goals and milestones as branches" /><Item href={href('views/wheel')} icon="chart-line" title="Balance wheel" detail="Progress in each life area" /><Item href={href('views/letter')} icon="mail" title="Weekly letter" detail="Last week in a few sentences" /></nav></Card></ViewPage>; }

function Dots() {
  const t = today.value, now = +t.slice(0, 4), [what, setWhat] = useState<'mood' | 'energy'>('mood'), [year, setYear] = useState(now), days = store.all('day').filter(d => d.day!.startsWith(String(year)) && d.data[what]), values = Object.fromEntries(days.map(d => [d.day!, d.data[what]!])), list = Object.entries(values).sort(), n = list.length, common = [1, 2, 3, 4, 5].map(v => [v, list.filter(([, x]) => x === v).length] as const).sort((a, b) => b[1] - a[1])[0], years = Array.from({ length: now - 2026 }, (_, i) => 2027 + i);
  return <ViewPage at="views/dots" main={n ? `${plural(n, 'day')} with ${what === 'mood' ? 'a mood' : 'an energy'} entry.` : ''} second={String(year)}><div class="stack"><div class="rowx wrap"><div class="filters"><Segmented label="Show" value={what} onValue={setWhat} options={[['mood', 'Mood'], ['energy', 'Energy']]} /></div>{years.length > 1 && <Select label="Year" value={String(year)} onValue={y => setYear(+y)} options={years.map(y => [String(y), String(y)])} />}</div>
    <ChartCard question={`How was my ${what} in ${year}?`} head={['Day', what === 'mood' ? 'Mood' : 'Energy']} rows={list.map(([d, v]) => [dateMid(d), (what === 'mood' ? MOODS : FEEL)[v - 1]!])} answer={n ? `Most often: ${(what === 'mood' ? MOODS : FEEL)[common![0] - 1]!.toLowerCase()}, on ${plural(common![1], 'day')}. Days without an entry are hollow rings.` : 'Fill in a check-in and a dot appears. Days without an entry are hollow rings.'}><YearDots year={Math.max(year, 2027)} values={values} words={FEEL} today={t} what={`${what === 'mood' ? 'Mood' : 'Energy'} in ${year}`} onDay={d => { if (d > t) toast('That day has not come yet.'); else if (d < FIRST_DAY) toast('Records start on 1 January 2027.'); else go(`day/${d}`); }} /><DotsLegend words={FEEL} /></ChartCard></div></ViewPage>;
}
function mapNodes(all: boolean): TreeNode[] {
  const list = goals().filter(g => all || g.data.status === 'active'), known = new Set(areas().map(a => a.id)), groups = [...areas().map(a => [a.id, a.name]), ['', 'Other']] as [string, string][];
  return groups.flatMap(([id, name]) => { const l = list.filter(g => (id ? g.data.area === id : !known.has(g.data.area))); return l.length ? [{ id: `area:${id}`, label: name, note: plural(l.length, 'goal'), kids: l.map(g => ({ id: g.id, label: g.data.title, note: g.data.status === 'active' ? sayProgress(progress(g), g) : STATUS[g.data.status], href: href(`mind/goals/${g.id}`), kids: (g.data.milestones ?? []).map(m => ({ id: m.id, label: m.text, note: m.done ? 'Done' : 'Open', done: Boolean(m.done), href: href(`mind/goals/${g.id}`) })) })) }] : []; });
}
function GoalMap() {
  const [all, setAll] = useState(false), nodes = mapNodes(all), n = nodes.reduce((s, a) => s + a.kids!.length, 0);
  return <ViewPage at="views/map" main={n ? `${plural(n, 'goal')} in ${plural(nodes.length, 'area')}.` : 'No goals to show.'}><div class="stack"><div class="chips"><button type="button" class="chip" aria-pressed={all} onClick={() => setAll(!all)}>Also paused, achieved and dropped</button></div>{n ? <><div class="map-tree"><Card title="Map"><div class="chart"><Tree roots={nodes} what="Goals and milestones" key={String(all)} /></div></Card></div><Card title="Outline"><Outline nodes={nodes} /></Card></> : <Empty action={<a class="btn main" href={href('mind/goals')}>Add a goal</a>}>The map draws itself from your goals.</Empty>}</div></ViewPage>;
}
function Balance() {
  const t = today.value, done = doneDays(), parts = areas().map(a => { const g = goals().filter(x => x.data.area === a.id && x.data.status === 'active').map(x => ({ title: x.data.title, id: x.id, v: progress(x) })), h = habits().filter(x => x.data.area === a.id).map(x => ({ title: x.data.name, id: x.id, v: habitShare(ruleOf(x.data), done.get(x.id) ?? NONE, t) })).filter(x => x.v), gv = g.map(x => x.v), hv = h.map(x => x.v!.share); return { id: a.id, label: a.name, value: wheelScore(gv, hv), g, h }; }), known = parts.filter(p => p.value !== null);
  return <ViewPage at="views/wheel" main={known.length ? `${known.length} of ${parts.length} areas have a figure.` : ''} second="Not a judgement."><div class="cols two"><Card title="Balance wheel"><div class="chart"><Wheel parts={parts} what="Balance wheel" /></div><p class="small muted center">A picture of what you've logged, not a judgement.</p></Card><div class="stack">{parts.map(p => <Card key={p.id} title={p.label} aside={p.value === null ? 'No data yet' : pct(p.value)}>{p.value !== null && <ProgressBar label={p.label} value={p.value} max={1} />}<details class="more"><summary class="link">How this is worked out<span class="vh">: {p.label}</span></summary><div class="stack-s small">{p.g.length + p.h.length === 0 ? <p>No active goal or habit belongs to this area.</p> : <><p>{p.g.some(x => x.v !== null) && p.h.length ? 'Half goals, half habits.' : p.h.length ? 'Habits only: no goal here has a figure yet.' : p.g.some(x => x.v !== null) ? 'Goals only: no habit here has a figure yet.' : 'No goal here has a figure yet.'}</p><ul class="stack-s">{p.g.map(x => <li><a href={href(`mind/goals/${x.id}`)}>{x.title}</a>: {x.v === null ? 'no figure yet, left out' : pct(x.v)}</li>)}{p.h.map(x => <li><a href={href(`habits/${x.id}`)}>{x.title}</a>: {x.v!.done} of {plain(x.v!.planned, 1)} in the last 28 days, {pct(x.v!.share)}</li>)}</ul></>}</div></details></Card>)}<a class="btn" href={href('settings')}>Change the areas</a></div></div></ViewPage>;
}
function LetterPage({ start }: { start?: string }) {
  const t = today.value, week = isDate(start) ? start : latestReady('week', t), old = letterOf(week), older = store.all('review').filter(r => r.data.letter && r.deletedAt === null).sort((a, b) => b.data.start.localeCompare(a.data.start)), can = !old && letterDue(t) === week && settled();
  // Written once, on the first look after the week is over, and saved: it never changes later.
  useEffect(() => { if (!can) return; const f = figuresFor('week', week, reviewInput()), days = store.all('day').filter(d => d.day! >= f.from && d.day! <= f.to && d.data.allowance), on = new Set(days.map(d => d.day!)), everyday = new Set(book().accounts.filter(a => a.data.type === 'card' || a.data.everyday).map(a => a.id)), spent = history().filter(e => on.has(e.date) && !e.settles && !e.emiPlan && ((e.kind === 'expense' && everyday.has(e.from ?? '')) || (e.kind === 'refund' && everyday.has(e.to ?? '')))).reduce((s, e) => s + (e.kind === 'refund' ? -e.amount : e.amount), 0), left = leftovers(t, planData()).at(-1);
    const l = writeLetter({ figures: f, allowance: days.length ? { allowed: days.reduce((s, d) => s + d.data.allowance!.allowance, 0), spent: Math.max(0, spent), days: days.length } : null, billsDue: unpaidBills(book(), addDays(week, 13)).filter(b => b.due >= addDays(week, 7)).map(b => ({ name: b.name, due: b.due })), oldTask: left ? { title: left.title, day: left.day! } : null }, letterOf(addDays(week, -7)));
    void store.commit([{ edit: reviewId('week', week), type: 'review', change: ((d: object) => ({ ...d, period: 'week', start: week, letter: l as unknown as Json })) as never }]).catch(() => toast('The letter could not be saved.')); }, [can]);
  return <ViewPage at="views/letter" main={old ? 'Your letter.' : can ? 'Writing it.' : 'No letter for this week.'} second={sayPeriod('week', week)}><div class="cols two"><Card title={`Week of ${dateYear(week)}`}>{old ? <div class="letter">{groupsOf(old).map(g => <p>{g.map(x => x.text).join(' ')}</p>)}<p class="small muted">{old.signed}</p></div> : <Empty>{periodEnd('week', week) >= t ? 'The letter is ready on Monday.' : 'Nothing was logged that week, so there is nothing to write about.'}</Empty>}<div class="actions foot"><a class="btn" href={href(`mind/reviews/week/${week}`)}>Open the review</a></div></Card>
    <Card title="Earlier letters">{older.length ? <div class="rows">{older.map(r => <Item key={r.id} href={href(`views/letter/${r.data.start}`)} icon="mail" title={sayPeriod('week', r.data.start)} />)}</div> : <Empty>They collect here, one for each week.</Empty>}</Card></div></ViewPage>;
}
const groupsOf = (l: Letter): Letter['lines'][] => [l.lines.filter(x => x.slot === 'greeting'), l.lines.filter(x => x.slot === 'win' || x.slot.startsWith('fact')), l.lines.filter(x => x.slot === 'open'), l.lines.filter(x => x.slot === 'closing')].filter(g => g.length);
