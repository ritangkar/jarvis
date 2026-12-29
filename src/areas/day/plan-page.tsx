// The whole plan of today: what is left over, the three that matter most, every part of the day, and the day by the hour.
import { useRef, useState } from 'preact/hooks';
import { Button, Card, Headline, IconButton, Loading } from '../../design/ui';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { diffDays } from '../../rules/dates';
import { dateLong, plural } from '../../rules/format';
import { itemsOn, leftovers, type PlanItem } from '../../rules/plan';
import { save, useTypes } from '../shared/data';
import { settings } from '../shared/settings';
import { AddHere } from '../shared/parts';
import { wide } from '../shared/wide';
import { openEditor } from './editor';
import { detail, PlanParts, PlanRow } from './plan-view';
import { Extras } from './extras';
import { FOCUS_TYPES, suggestions } from './focus';
import { LeftoverRows } from './planning';
import { Timeline } from './timeline';
import { planData, setRank, setTop, topKeys } from './service';

export function PlanPage() {
  const ready = useTypes(FOCUS_TYPES), day = today.value, three = useThree(day); if (!ready) return <Loading />; const left = leftovers(day, planData());
  return <><Headline back={{ href: href(''), name: 'Today' }} date="Whole plan" main={`${dateLong(day)}.`} actions={<HeadActions />} /><AddHere items={[{ label: 'Add a task for today', run: () => openEditor(null, { date: day }) }]} /><div class="stack">{left.length > 0 && <Card title="Left over" aside={String(left.length)}><LeftoverRows list={left} /></Card>}<PlanCard day={day} three={three} /><div class="actions start"><a class="btn small" href={href('backlog')}>Backlog</a><a class="btn small" href={href('dump')}>Brain dump</a><a class="btn small" href={href(`day/${day}`)}>The day as a strip</a></div></div></>;
}
interface Three { chosen: PlanItem[]; more: PlanItem[] }
/** Worked out once for the page, so the plan below can leave these out: a task is in one place only. A suggestion that was ticked stays where it is until the page is opened again. */
function useThree(day: string): Three {
  const kept = useRef<{ day: string; items: PlanItem[] }>({ day, items: [] }); if (kept.current.day !== day) kept.current = { day, items: [] };
  const { list, items } = suggestions(), all = itemsOn(day, planData()), top = topKeys(day), chosen = top.flatMap(k => items.get(k) ?? all.find(i => i.id === k) ?? []).slice(0, 3), room = 3 - chosen.length;
  const ticked = kept.current.items.filter(i => !top.includes(i.id)).flatMap(i => all.find(x => x.id === i.id && x.occ === i.occ && x.done) ?? (i.kind === 'task' && store.find('task', i.id)?.data.status === 'done' ? [{ ...i, done: true }] : [])), fresh = list.filter(f => f.fits && !top.includes(f.task.key)).map(f => items.get(f.task.key)!), order = kept.current.items.map(i => i.id), at = (i: PlanItem): number => { const n = order.indexOf(i.id); return n < 0 ? 99 : n; };
  const more = [...ticked, ...fresh].slice(0, Math.max(0, room)).sort((a, b) => at(a) - at(b)); kept.current.items = more; return { chosen, more };
}
const inThree = (t: Three) => (i: PlanItem): boolean => [...t.chosen, ...t.more].some(x => x.id === i.id && (x.occ === i.occ || !i.occ));
function FocusRows({ day, three: { chosen, more } }: { day: string; three: Three }) {
  const rank = (n: number): void => { const k = chosen.map(i => i.id); [k[n - 1], k[n]] = [k[n]!, k[n - 1]!]; void save(store.commit([setRank(day, k)]), 'Moved up.'); };
  const about = (i: PlanItem): string => { const r = store.find('task', i.id)?.data ?? store.find('taskSeries', i.id)?.data, p = store.find('project', r?.projectId); return [i.day && i.day < day && !i.done ? `${plural(diffDays(i.day, day), 'day')} late` : i.day ? '' : 'no date', p && p.deletedAt === null ? p.data.title : '', detail(i)].filter(Boolean).join(', '); };
  const row = (i: PlanItem, n: number, said?: string) => <div key={i.id + (i.occ ?? '')}><PlanRow i={i} day={day} say={[about(i), said].filter(Boolean).join(', ')} extra={said ? !i.done && <IconButton label={`Keep ${i.title} for today`} icon="plus" onClick={() => void save(store.commit([setTop(day, [i.id])]), `${i.title} is one of today's five.`)} /> : n > 0 && !i.done && <IconButton label={`Move ${i.title} up`} icon="arrow-up" onClick={() => rank(n)} />} /></div>;
  if (!chosen.length && !more.length) return null;
  return <section class="grp" aria-label="Focus"><h3 class="grp-h"><span>Focus</span><a class="link" href={href('focus')}>{more.length && !chosen.length ? 'Why these?' : 'All'}</a></h3><div class="rows">{chosen.map((i, n) => row(i, n))}{more.map(i => row(i, 0, 'suggested'))}</div></section>;
}
function PlanCard({ day, three }: { day: string; three: Three }) {
  const [as, setAs] = useState<'list' | 'hours'>('list'), focus = !settings().prefs?.hide?.includes('focus'), every = itemsOn(day, planData()), tasks = every.filter(i => i.kind !== 'appointment'), skip = focus ? inThree(three) : undefined, any = every.length > 0 || (focus && three.chosen.length + three.more.length > 0);
  const aside = <span class="rowx">{wide.value && <button type="button" class="link" onClick={() => setAs(as === 'list' ? 'hours' : 'list')}>{as === 'list' ? 'By the hour' : 'As a list'}</button>}{tasks.length > 0 && <span>{tasks.filter(i => i.done).length} of {tasks.length}</span>}</span>;
  return <><Card title="Plan" aside={aside}>{as === 'hours' && wide.value ? <Timeline days={[day]} /> : <>{focus && <FocusRows day={day} three={three} />}{any ? <PlanParts day={day} skip={skip} /> : <div class="empty"><p>Nothing planned.</p><Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add a task</Button></div>}</>}</Card><Extras day={day} /></>;
}
