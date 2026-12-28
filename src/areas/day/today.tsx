// Today (FR-DAY-01): the date, the day strip, what needs attention, the plan with its focus, the check-in, how things stand, and what lies further ahead.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Card, FEEL, Feel, IconButton, TickRow, type MenuRow, Item, Loading, openForms, NavRow, ProgressBar, PromptRow, Sheet, ShowMore } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { DayStrip } from '../../design/strip';
import { nowMs, online, store, sync, today, wipeDevice } from '../../app/boot';
import { AreaNav } from '../../app/nav';
import { go, href } from '../../app/router';
import { SyncNow } from '../../app/shell';
import { addDays, diffDays, fromMinutes, localTime, minutes } from '../../rules/dates';
import { clock, dateTitle, dateMid, dateYear, duration, group, joinAnd, litres, pct, plural, rupees } from '../../rules/format';
import { dayLine, type DayFacts } from '../../rules/headline';
import { itemsOn, leftovers, type PlanItem } from '../../rules/plan';
import { dismiss, snooze, visiblePrompts } from '../../rules/prompts';
import { nextUp, running, type Mark } from '../../rules/strip';
import { dueToday } from '../../rules/streaks';
import { sayDue } from '../../rules/upkeep';
import { goalState, unpaidBills } from '../../rules/book';
import { sayTotal } from '../../rules/body';
import { questionsFor } from '../../rules/mind';
import { save, settled, useTypes } from '../shared/data';
import { closeSheet, here, openSheet } from '../shared/sheets';
import { dayOf, saveDay } from '../shared/day';
import { setSettings, settings } from '../shared/settings';
import { wide } from '../shared/wide';
import { openHabit } from '../habits/index';
import { doneDays, habitCount, habits, mark, NONE, ruleOf } from '../habits/service';
import { dayMarks, EveningCard, firstLook } from './evening';
import { openEditor } from './editor';
import { detail, PlanParts, PlanRow } from './plan-view';
import { Extras } from './extras';
import { FOCUS_TYPES, suggestions } from './focus';
import { partsInOrder } from './parts';
import { LeftoverRows, openPlanning, worthPlanning } from './planning';
import { Timeline } from './timeline';
import { planData, setRank, setTop, topKeys, waterOn } from './service';
import { addWater } from './quick';
import { morePrompts, type HomePrompt } from './prompts';
import { accounts, book, view } from '../money/service';
import { openAccount, openEntry } from '../money/forms';
import { BillGroups } from '../money/due';
import { SafeFigure, safeSay } from '../money/safe';
import { kcalOn, restoreRunning, running as workout, targets } from '../body/service';
import { openMeal } from '../body/food';
import { openCheckin } from '../body/checkin';
import { MedsCard } from '../body/medical';
import { goals, progress } from '../mind/service';
import { journalOf } from '../mind/journal';

function facts(day: string): DayFacts {
  const p = planData(), items = itemsOn(day, p), tasks = items.filter(i => i.kind !== 'appointment'), h = habitCount(day);
  const any = accounts().length > 0, v = any ? view(day) : null, b = book();
  return { money: v && v.safe.state !== 'missing' ? v.safe : null, overdueBills: any ? unpaidBills(b, addDays(day, -1)) : [], now: localTime(new Date(nowMs.value)), appointments: items.filter(i => i.kind === 'appointment').map(i => ({ title: i.title, time: i.time! })), tasksLeft: tasks.filter(i => !i.done).length, tasksAll: tasks.length, habitsLeft: h.all - h.done, anything: p.tasks.length + p.series.length + p.appointments.length + habits().length > 0 || any };
}


const SIDE = new Set(['checkin', 'glance', 'beyond']);
export function Home() {
  const ready = useTypes([...FOCUS_TYPES, 'path']), day = today.value, offered = useRef(''), three = useThree(day);
  // Another device may have planned already, so the question waits for the first sync. It never covers something being typed.
  const offer = ready && settled() && !dayOf(day).planned && worthPlanning(day);
  useEffect(() => { if (!offer || here() !== '' || offered.current === day || openForms.value || document.activeElement?.matches('input,textarea')) return; offered.current = day; openPlanning(); }, [offer, day]);
  // The rules look once a day and after changes, well after the page is there.
  const ok = ready && settled(); useEffect(() => { if (!ok) return; const t = setTimeout(() => void import('../insights/service').then(m => m.look()).catch(() => {}), 4000); return () => clearTimeout(t); }, [ok, day]);
  if (!ready) return <><h1 class="vh">Today</h1><Loading /></>;
  // On a new device the first sync decides whether this is a first day or records are on their way.
  const f = facts(day), early = !f.anything && !settled(), line = early ? '' : dayLine(f), now = minutes(localTime(new Date(nowMs.value))), marks = dayMarks(day), order = partsInOrder(), todo = attention(day), first = !early && !f.anything && !settings().setupDone, part = (k: string) => <Part key={k} k={k} day={day} todo={todo} fresh={first} three={three} />;
  return <><header class="head plainly hello"><div class="date"><SyncNow quiet /></div><div class="acts"><button type="button" class="ib" aria-label={`${plural(todo.length, 'item needs', 'items need')} attention`} title="Needs attention" aria-haspopup="dialog" onClick={() => openAll(day)}><Icon name="bell" />{todo.length > 0 && <i class="count" aria-hidden="true">{todo.length}</i>}</button><span class="phone-only rowx"><IconButton label="Search" icon="search" onClick={() => go('search')} /><IconButton label="Settings" icon="circle-user" onClick={() => go('settings')} /></span></div>
      <h1 tabIndex={-1}><span class="name">{dateTitle(day)}</span>{line && <> <span class="mean">{line}</span></>}</h1></header>
    <AreaNav />
    <DayStrip list={marks} now={now} fresh={firstLook(day)} onOpen={openMark} /><NextLine marks={marks} now={now} />
    {!online.value && <p class="note-line">You're offline. Everything you log is saved here and will sync later.</p>}{Math.abs(sync?.clockGap.value ?? 0) > 300_000 && <p class="note-line">The clock of this device is about {plural(Math.round(Math.abs(sync!.clockGap.value!) / 60000), 'minute')} off. Correct it, so entries land on the right day.</p>}{['deleting', 'gone'].includes(sync?.phase.value ?? '') && <GoneCard />}{online.value && sync?.phase.value === 'quota' && <p class="note-line">Google's free daily limit is used up. Your entries are saved on this device and will sync after it resets.</p>}
    <EveningCard day={day} />
    {wide.value ? <div class="today-cols"><div class="stack">{order.filter(k => !SIDE.has(k)).map(part)}</div><div class="stack">{order.filter(k => SIDE.has(k)).map(part)}</div></div> : <div class="stack">{order.map(part)}</div>}</>;
}
function Part({ k, day, todo, fresh, three }: { k: string; day: string; todo: HomePrompt[]; fresh: boolean; three: Three }) {
  switch (k) { case 'attention': return <Attention list={todo} day={day} />; case 'glance': return <Glance day={day} />; case 'checkin': return <Checkin day={day} />; case 'plan': return fresh ? <FirstSteps /> : <PlanCard day={day} three={three} calm={!todo.length} />; default: return <Beyond />; }
}

// ---------- the strip ----------
/** A press on the strip opens what is there. Glasses of water have nothing to open. */
function openMark(m: Mark): void {
  if (m.kind === 'pay' && m.id) { openEntry(m.id); return; } if (m.kind === 'eat') { go('body/food'); return; } if (m.kind === 'bill') { go('money/bills'); return; }
  if (m.kind === 'plan') { const i = itemsOn(today.value, planData()).find(x => x.id === m.id && x.occ === m.occ); if (i) openEditor(i); }
}
function NextLine({ marks, now }: { marks: Mark[]; now: number }) {
  const on = running(marks, now), n = nextUp(marks, now), m = on ?? n?.mark; if (!m) return null;
  return <p class="nextline"><button type="button" class="link" onClick={() => openMark(m)}><span class="now">{on ? 'Now' : 'Next'}</span> {m.label}{on ? `, until ${clock(fromMinutes(m.at + m.len))}` : `, ${clock(fromMinutes(m.at))}${n!.inMin <= 180 ? `, in ${duration(n!.inMin)}` : ''}`}<Icon name="chevron-right" small /></button></p>;
}

// ---------- the plan, with the three that matter most ----------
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
function PlanCard({ day, three, calm }: { day: string; three: Three; calm: boolean }) {
  const [as, setAs] = useState<'list' | 'hours'>('list'), focus = !settings().prefs?.hide?.includes('focus'), every = itemsOn(day, planData()), tasks = every.filter(i => i.kind !== 'appointment'), skip = focus ? inThree(three) : undefined, any = every.length > 0 || (focus && three.chosen.length + three.more.length > 0);
  const aside = <span class="rowx">{wide.value && <button type="button" class="link" onClick={() => setAs(as === 'list' ? 'hours' : 'list')}>{as === 'list' ? 'By the hour' : 'As a list'}</button>}{tasks.length > 0 && <span>{tasks.filter(i => i.done).length} of {tasks.length}</span>}</span>;
  return <><Card title="Plan" aside={aside}>{as === 'hours' && wide.value ? <Timeline days={[day]} /> : <>{focus && <FocusRows day={day} three={three} />}{any ? <PlanParts day={day} skip={skip} /> : <div class="empty"><p>{calm ? 'Nothing planned, and nothing needs attention.' : 'Nothing planned.'}</p><Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add a task</Button></div>}</>}</Card><Extras day={day} /></>;
}

// ---------- needs attention ----------
const answer = (f: (p: NonNullable<ReturnType<typeof settings>['prompts']>) => NonNullable<ReturnType<typeof settings>['prompts']>): void => void setSettings(s => ({ ...s, prompts: f(s.prompts ?? {}) }));
export function attention(day: string): HomePrompt[] {
  const left = dayOf(day).planned ? leftovers(day, planData()) : [], own: HomePrompt[] = [...(store.attention.value ? [{ key: `sync:${day}`, order: 1, icon: 'triangle-alert' as const, text: `${plural(store.attention.value, 'entry', 'entries')} could not be sent.`, action: <a class="btn small" href={href('sync')}>Have a look</a> }] : []),
    ...(left.length ? [{ key: `left:${day}`, order: 2, icon: 'circle-check' as const, text: left.length === 1 ? `${left[0]!.title} is left over from ${dateMid(left[0]!.day!)}.` : `${plural(left.length, 'task')} are left over from before.`, action: <Button small onClick={openLeft}>Sort {left.length === 1 ? 'it' : 'them'}</Button> }] : [])];
  return visiblePrompts([...own, ...morePrompts(day)], settings().prompts ?? {}, day);
}
const openLeft = (): void => openSheet(() => { const l = leftovers(today.value, planData()); return <Sheet title="Left over" onClose={closeSheet} footer={<Button kind="main" onClick={closeSheet}>Done</Button>}>{l.length ? <LeftoverRows list={l} /> : <p class="muted">Nothing is left over any more.</p>}</Sheet>; });
const LATER: [string, number][] = [['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]];
const laterOf = (p: HomePrompt, day: string): MenuRow[] => [...LATER.map(([label, n]) => ({ label: `Later: ${label.toLowerCase()}`, onClick: () => answer(s => snooze(s, p.key, n, day, Date.now())) })), { label: "Don't show again", onClick: () => answer(s => dismiss(s, p.key, Date.now())) }];
/** Bills stand together under their day; everything else is one line with its one action. The sheet behind the bell shows the same, whole. */
function AttentionRows({ list, day, whole }: { list: HomePrompt[]; day: string; whole?: boolean }) {
  const [all, setAll] = useState(false), open = all || whole || list.length <= 6, early = list.filter(p => !p.due && p.order <= 3), dues = list.filter(p => p.due), rest = list.filter(p => !p.due && p.order > 3), bills = open ? dues.length : Math.min(dues.length, 4), others = open ? rest.length : Math.min(rest.length, Math.max(1, 5 - early.length - bills)), hidden = dues.length - bills + rest.length - others;
  const row = (p: HomePrompt) => <PromptRow key={p.key} icon={p.icon} text={p.text} action={p.action} later={laterOf(p, day)} />;
  return <>{early.map(row)}{dues.length > 0 && <BillGroups list={dues.map(p => p.due!)} max={bills} later={d => laterOf(dues.find(p => p.due!.id === d.id && p.due!.due === d.due)!, day)} />}{rest.slice(0, others).map(row)}{(hidden > 0 || all) && !whole && <ShowMore n={hidden} open={all} onToggle={() => setAll(!all)} />}</>;
}
function Attention({ list, day }: { list: HomePrompt[]; day: string }) { return list.length ? <Card title="Needs attention" aside={String(list.length)}><AttentionRows list={list} day={day} /></Card> : null; }
const openAll = (day: string): void => openSheet(() => { const l = attention(day); return <Sheet title={l.length ? `Needs attention, ${l.length}` : 'Needs attention'} onClose={closeSheet}>{l.length ? <div><AttentionRows list={l} day={day} whole /></div> : <p class="muted">Nothing needs you right now. Bills, dates, papers and what the rules notice show here.</p>}<a class="link" href={href('insights/rules')}>Choose what shows here</a></Sheet>; });

// ---------- at a glance ----------
/** Safe to spend has its own block. The rest shows only when there is something to say. */
function Glance({ day }: { day: string }) {
  const any = accounts().length > 0, d = dayOf(day), k = kcalOn(day), tar = targets(day), slept = d.sleep?.minutes, trained = store.all('session').filter(s => s.day! > addDays(day, -7) && s.day! <= day).length;
  const g = goals().filter(x => x.data.status === 'active'), topGoal = g.find(x => x.id === settings().topGoalId) ?? g[0], p = topGoal ? progress(topGoal) : null, work = store.all('project').filter(x => x.data.status === 'active' && !x.data.archived), late = store.all('task').filter(x => x.data.projectId && (x.data.status ?? 'open') === 'open' && x.data.date && x.data.date < day).length;
  const body = [slept !== undefined ? `${duration(slept)} slept` : '', k ? `${sayTotal(k)}${tar?.kcal ? ` of ${group(tar.kcal)}` : ''} kcal` : '', slept === undefined && !k && trained ? `${plural(trained, 'workout')} in 7 days` : ''].filter(Boolean).join(', '), miss = [any ? '' : 'an account', topGoal ? '' : 'a goal', work.length ? '' : 'a project'].filter(Boolean);
  return <Card title="At a glance">{any && (safeSay(view(day)).figure ? <a class="figlink" href={href('money')}><SafeFigure v={view(day)} /></a> : <div class="figlink"><SafeFigure v={view(day)} /></div>)}
    {body && <NavRow href={href('body')} icon="heart-pulse" name="Body" status={body} />}{topGoal && <NavRow href={href(`mind/goals/${topGoal.id}`)} icon="target" name={topGoal.data.title} status={p === null ? 'Open' : pct(p)} />}{work.length > 0 && <NavRow href={href('work/projects')} icon="square-kanban" name={plural(work.length, 'active project')} status={late ? `${plural(late, 'task')} late` : undefined} />}{miss.length > 0 && <NavRow href={any ? href(topGoal ? 'work/projects' : 'mind/goals') : href('money')} icon="list-checks" name="Set up" status={joinAnd(miss)} />}</Card>;
}

// ---------- check-in ----------
const FEELS: ['mood' | 'energy', string][] = [['mood', 'Mood'], ['energy', 'Energy']];
/** Everything routine, one press each. The same record as the check-in under Body. */
function Checkin({ day }: { day: string }) {
  const d = dayOf(day), w = waterOn(day), tar = targets(day), k = kcalOn(day), off = settings().prefs?.hide ?? [], done = doneDays(), due = habits().filter(h => dueToday(ruleOf(h.data), done.get(h.id) ?? NONE, day)), n = due.filter(h => done.get(h.id)?.has(day)).length, r = workout.value, trained = store.all('session').filter(s => s.day === day), glass = litres(settings().glassMl ?? 250);
  useEffect(() => { if (!workout.value) void restoreRunning(); }, []); const set = (f: 'mood' | 'energy', v: number | null): void => void save(saveDay(day, x => { const o = { ...x }; if (v === null) delete o[f]; else o[f] = v; return o; }), v === null ? 'Taken back.' : `${f === 'mood' ? 'Mood' : 'Energy'}: ${FEEL[v - 1]!.toLowerCase()}.`);
  const said = w === null ? 'Not logged' : `${litres(w)}${tar?.waterMl ? ` of ${litres(tar.waterMl)}` : ''}`, wrote = journalOf(day).length > 0, evening = +localTime(new Date(nowMs.value)).slice(0, 2) >= 17, box = (icon: IconName, name: string, now: string, open: () => void) => <button type="button" class="logbox" onClick={open}><Icon name={icon} /><span>{name}<small>{now}</small></span><Icon name="chevron-right" small cls="cue" /></button>;
  return <><Card title="Check-in" aside={due.length > 0 && !off.includes('habits') ? <a class="link" href={href('habits')}>{n} of {plural(due.length, 'habit')}</a> : undefined}><div class="stack">
    {!off.includes('habits') && due.length > 0 && <div class="rows" role="group" aria-label="Habits">{due.map(h => { const on = Boolean(done.get(h.id)?.has(day)); return <TickRow key={h.id} done={on} title={h.data.name} onToggle={() => void mark(h, day, !on)} />; })}</div>}
    <div class="quicklog"><button type="button" class="logbox" onClick={() => void addWater(day)}><Icon name="droplet" /><span>Water<small>{said}</small><span class="vh"> Add {glass}</span></span><Icon name="plus" small cls="cue" /></button>
      {box('utensils', 'Food', k ? `${sayTotal(k)}${tar?.kcal ? ` of ${group(tar.kcal)}` : ''} kcal` : 'Not logged', () => void store.load(['food', 'recipe']).then(() => openMeal()))}{box('bed', 'Sleep', d.sleep?.minutes !== undefined ? duration(d.sleep.minutes) : 'Not logged', () => openCheckin(day))}{box('dumbbell', 'Workout', r ? `${r.name} is running` : trained.length ? trained.map(s => s.data.name).join(', ') : 'Not logged', () => go(r ? 'body/workout/now' : 'body/workout'))}</div>
    {!off.includes('checkin') && FEELS.map(([f, name]) => <Feel key={f} name={name} value={d[f] ?? null} onValue={v => set(f, v)} />)}
    {!off.includes('journal') && (evening || wrote) && <Item icon="book-open" href={href('mind/journal')} title={wrote ? 'Journal written' : 'Write a line'} detail={wrote ? journalOf(day)[0]![1].text.slice(0, 80) : questionsFor(day)[0]!.q} />}
    {!off.includes('habits') && !habits().length && <div><Button kind="quiet" small icon="plus" onClick={() => openHabit()}>Add a habit</Button></div>}</div></Card>{!off.includes('meds') && <MedsCard day={day} />}</>;
}

// ---------- further ahead ----------
/** At most four, the nearest of each kind. Quiet on purpose. */
function Beyond() {
  const t = today.value, out: { key: string; to: string; icon: IconName; title: string; line: string; share: number | null }[] = [], allocs = store.all('allocation');
  for (const g of goals().filter(x => x.data.status === 'active' && x.id !== settings().topGoalId).slice(0, 2)) { const p = progress(g); out.push({ key: g.id, to: `mind/goals/${g.id}`, icon: 'target', title: g.data.title, line: [p === null ? '' : pct(p), g.data.targetDate ? `by ${dateYear(g.data.targetDate)}` : ''].filter(Boolean).join(', '), share: p }); }
  const save1 = store.all('savingsGoal').filter(g => (g.data.status ?? 'active') === 'active').map(g => ({ g, s: goalState(g, allocs, t) })).sort((a, b) => Number(!a.s.left) - Number(!b.s.left) || (a.g.data.date ?? '9').localeCompare(b.g.data.date ?? '9'))[0]; if (save1) out.push({ key: save1.g.id, to: `money/goals/${save1.g.id}`, icon: 'piggy-bank', title: save1.g.data.name, line: save1.s.left ? `${rupees(save1.s.saved)} of ${rupees(save1.g.data.target)}` : 'Goal reached', share: save1.s.left ? save1.s.share : null });
  const trip = store.all('trip').filter(x => x.data.end >= t && !['cancelled', 'done'].includes(x.data.status)).sort((a, b) => a.data.start.localeCompare(b.data.start))[0]; if (trip) out.push({ key: trip.id, to: `travel/${trip.id}`, icon: 'map', title: trip.data.name, line: trip.data.start <= t ? 'You are on the way' : sayDue(trip.data.start, t), share: null });
  const path = store.all('path').find(p => p.data.status === 'active'); if (path) { const l = (path.data.modules ?? []).flatMap(m => m.lessons); out.push({ key: path.id, to: `learn/paths/${path.id}`, icon: 'graduation-cap', title: path.data.name, line: `${l.filter(x => x.done).length} of ${plural(l.length, 'lesson')}`, share: l.length ? l.filter(x => x.done).length / l.length : null }); }
  if (!out.length) return null; return <Card title="Further ahead">{out.slice(0, 4).map(x => <a class="aheadrow" key={x.key} href={href(x.to)}><Icon name={x.icon} /><span class="n">{x.title}</span><span class="st">{x.line === 'Goal reached' && <Icon name="check" small cls="inl ok" />}{x.line}</span>{x.share !== null && <ProgressBar label={x.title} value={x.share} max={1} />}</a>)}</Card>;
}
/** Everything was deleted from another device. What is still here goes only when the user says so. */
const GoneCard = () => <Card title="Your records were deleted from another device"><p>What you see is the last copy on this device. It can't be synced any more.</p><div class="actions foot"><a class="btn" href={href('backup')}>Download it first</a><Button kind="danger" onClick={() => void wipeDevice('elsewhere')}>Clear this device</Button></div></Card>;
const FirstSteps = () => <Card title="Start with one thing"><div class="starters"><Button icon="circle-check" onClick={() => openEditor(null, { date: today.value })}>Add a task</Button><Button icon="repeat" onClick={() => openHabit()}>Add a habit</Button><Button icon="wallet" onClick={() => openAccount()}>Add an account</Button><a class="btn" href={href('money/bills')}>Add your bills</a><a class="btn" href={href('body/targets')}>Set food and water targets</a><a class="btn" href={href('work/start')}>Import from your portfolio</a><a class="btn" href={href('dump')}>Write a brain dump</a><Button small onClick={() => void setSettings(s => ({ ...s, setupDone: true }))}>I'll do it later</Button></div></Card>;

