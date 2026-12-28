// Today (FR-DAY-01): what is happening, what matters, how it goes, what needs a look, and what lies further ahead.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Card, FEEL, IconButton, Item, Loading, openForms, ProgressBar, PromptRow, Roll, Sheet } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { DayStrip } from '../../design/strip';
import { nowMs, online, store, sync, today, wipeDevice } from '../../app/boot';
import { AreaNav } from '../../app/nav';
import { go, href } from '../../app/router';
import { SyncNow } from '../../app/shell';
import { addDays, diffDays, fromMinutes, localTime, minutes } from '../../rules/dates';
import { clock, dateLong, dateMid, dateYear, duration, group, litres, pct, plural, rupees } from '../../rules/format';
import { dayHeadline, type DayFacts } from '../../rules/headline';
import { itemsOn, leftovers, type PlanItem } from '../../rules/plan';
import { dismiss, snooze, visiblePrompts } from '../../rules/prompts';
import { greeting, nextUp, running, type Mark } from '../../rules/strip';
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
import { DayPlan, detail, PlanRow } from './plan-view';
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
import { safeWords, useFirstLook } from '../money/safe';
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

const SIDE = new Set(['attention', 'checkin']);
export function Home() {
  const ready = useTypes([...FOCUS_TYPES, 'path']), day = today.value, offered = useRef(''), three = useThree(day);
  // Another device may have planned already, so the question waits for the first sync. It never covers something being typed.
  const offer = ready && settled() && !dayOf(day).planned && worthPlanning(day);
  useEffect(() => { if (!offer || here() !== '' || offered.current === day || openForms.value || document.activeElement?.matches('input,textarea')) return; offered.current = day; openPlanning(); }, [offer, day]);
  // The rules look once a day and after changes, well after the page is there.
  const ok = ready && settled(); useEffect(() => { if (!ok) return; const t = setTimeout(() => void import('../insights/service').then(m => m.look()).catch(() => {}), 4000); return () => clearTimeout(t); }, [ok, day]);
  if (!ready) return <><h1 class="vh">Today</h1><Loading /></>;
  const f = facts(day), line = dayHeadline(f), now = minutes(localTime(new Date(nowMs.value))), marks = dayMarks(day), order = partsInOrder(), todo = attention(day), first = !f.anything && !settings().setupDone, part = (k: string) => <Part key={k} k={k} day={day} todo={todo} fresh={first} three={three} shown={!first && order.includes('focus')} />;
  return <><header class="head hello"><div class="date"><span>{dateLong(day).replace(/ \d{4}$/, '')}</span><SyncNow /></div><div class="acts"><button type="button" class="ib" aria-label={todo.length ? `${plural(todo.length, 'thing')} to look at` : 'Nothing needs a look'} aria-haspopup="dialog" onClick={() => openAll(day)}><Icon name="bell" />{todo.length > 0 && <i class="count" aria-hidden="true">{todo.length}</i>}</button><span class="phone-only"><IconButton label="Search" icon="search" onClick={() => go('search')} /><IconButton label="Settings" icon="circle-user" onClick={() => go('settings')} /></span></div>
      <h1 tabIndex={-1}><span class="name">{greeting(now)}</span> <span class="mean">{line.main}{line.second && <> {line.second}</>}</span></h1></header>
    <div class="today-tabs"><AreaNav /></div>
    <DayStrip list={marks} now={now} fresh={firstLook(day)} onOpen={openMark} /><NextLine marks={marks} now={now} />
    {!online.value && <p class="note-line">You're offline. Everything you log is saved here and will sync later.</p>}{Math.abs(sync?.clockGap.value ?? 0) > 300_000 && <p class="note-line">The clock of this device is about {plural(Math.round(Math.abs(sync!.clockGap.value!) / 60000), 'minute')} off. Correct it, so entries land on the right day.</p>}{['deleting', 'gone'].includes(sync?.phase.value ?? '') && <GoneCard />}{online.value && sync?.phase.value === 'quota' && <p class="note-line">Google's free daily limit is used up. Your entries are saved on this device and will sync after it resets.</p>}
    <EveningCard day={day} />
    {wide.value ? <>{order.includes('glance') && part('glance')}<div class="today-cols"><div class="stack">{order.filter(k => k === 'focus' || k === 'plan').map(part)}</div><div class="stack">{order.filter(k => SIDE.has(k)).map(part)}</div></div>{order.includes('beyond') && part('beyond')}</> : <div class="stack">{order.map(part)}</div>}</>;
}
function Part({ k, day, todo, fresh, three, shown }: { k: string; day: string; todo: HomePrompt[]; fresh: boolean; three: Three; shown: boolean }) {
  switch (k) { case 'focus': return fresh ? <FirstSteps /> : <FocusCard day={day} three={three} />; case 'attention': return <Attention list={todo} day={day} />; case 'glance': return <Glance day={day} />; case 'checkin': return <Checkin day={day} />; case 'plan': return <PlanCard day={day} three={shown ? three : null} />; default: return <Beyond />; }
}

// ---------- the strip ----------
/** A press on the strip opens what is there. Glasses of water have nothing to open. */
function openMark(m: Mark): void {
  if (m.kind === 'pay' && m.id) { openEntry(m.id); return; } if (m.kind === 'eat') { go('body/food'); return; }
  if (m.kind === 'plan') { const i = itemsOn(today.value, planData()).find(x => x.id === m.id && x.occ === m.occ); if (i) openEditor(i); }
}
function NextLine({ marks, now }: { marks: Mark[]; now: number }) {
  const on = running(marks, now), n = nextUp(marks, now), m = on ?? n?.mark; if (!m) return null;
  return <p class="nextline"><button type="button" class="link" onClick={() => openMark(m)}><span class="now">{on ? 'Now' : 'Next'}</span> {m.label}{on ? `, until ${clock(fromMinutes(m.at + m.len))}` : `, ${clock(fromMinutes(m.at))}${n!.inMin <= 180 ? `, in ${duration(n!.inMin)}` : ''}`}<Icon name="chevron-right" small /></button></p>;
}

// ---------- focus ----------
/** The three that matter most: what the owner chose, then suggestions until there are three. Nothing is changed by being shown. */
interface Three { chosen: PlanItem[]; more: PlanItem[] }
/** Worked out once for the page, so the plan below can leave these out: a task is in one place only. A suggestion that was ticked stays where it is until the page is opened again. */
function useThree(day: string): Three {
  const kept = useRef<{ day: string; items: PlanItem[] }>({ day, items: [] }); if (kept.current.day !== day) kept.current = { day, items: [] };
  const { list, items } = suggestions(), all = itemsOn(day, planData()), top = topKeys(day), chosen = top.flatMap(k => items.get(k) ?? all.find(i => i.id === k) ?? []).slice(0, 3), room = 3 - chosen.length;
  const ticked = kept.current.items.filter(i => !top.includes(i.id)).flatMap(i => all.find(x => x.id === i.id && x.occ === i.occ && x.done) ?? (i.kind === 'task' && store.find('task', i.id)?.data.status === 'done' ? [{ ...i, done: true }] : [])), fresh = list.filter(f => f.fits && !top.includes(f.task.key)).map(f => items.get(f.task.key)!), order = kept.current.items.map(i => i.id), at = (i: PlanItem): number => { const n = order.indexOf(i.id); return n < 0 ? 99 : n; };
  const more = [...ticked, ...fresh].slice(0, Math.max(0, room)).sort((a, b) => at(a) - at(b)); kept.current.items = more; return { chosen, more };
}
const inThree = (t: Three) => (i: PlanItem): boolean => [...t.chosen, ...t.more].some(x => x.id === i.id && (x.occ === i.occ || !i.occ));
function FocusCard({ day, three: { chosen, more } }: { day: string; three: Three }) {
  const rank = (n: number): void => { const k = chosen.map(i => i.id); [k[n - 1], k[n]] = [k[n]!, k[n - 1]!]; void save(store.commit([setRank(day, k)]), 'Moved up.'); };
  const about = (i: PlanItem): string => { const r = store.find('task', i.id)?.data ?? store.find('taskSeries', i.id)?.data, p = store.find('project', r?.projectId); return [i.day && i.day < day && !i.done ? `${plural(diffDays(i.day, day), 'day')} late` : i.day ? '' : 'no date', p && p.deletedAt === null ? p.data.title : '', detail(i)].filter(Boolean).join(' · '); };
  if (!chosen.length && !more.length) return <Card title="Focus" cls="quiet"><p class="muted">Nothing presses today.</p><div class="actions foot"><Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add a task</Button></div></Card>;
  const row = (i: PlanItem, n: number, said?: string) => <div key={i.id + (i.occ ?? '')}><PlanRow i={i} day={day} say={[about(i), said].filter(Boolean).join(' · ')} extra={said ? !i.done && <IconButton label={`Keep ${i.title} for today`} icon="plus" onClick={() => void save(store.commit([setTop(day, [i.id])]), `${i.title} is one of today's five.`)} /> : n > 0 && !i.done && <IconButton label={`Move ${i.title} up`} icon="arrow-up" onClick={() => rank(n)} />} /></div>;
  return <Card title="Focus" cls="focus" aside={<a class="link" href={href('focus')}>{more.length && !chosen.length ? 'Why these?' : 'All'}</a>}><div class="rows">{chosen.map((i, n) => row(i, n))}{more.map(i => row(i, 0, 'suggested'))}</div></Card>;
}

// ---------- needs a look ----------
const answer = (f: (p: NonNullable<ReturnType<typeof settings>['prompts']>) => NonNullable<ReturnType<typeof settings>['prompts']>): void => void setSettings(s => ({ ...s, prompts: f(s.prompts ?? {}) }));
export function attention(day: string): HomePrompt[] {
  const left = dayOf(day).planned ? leftovers(day, planData()) : [], own: HomePrompt[] = [...(store.attention.value ? [{ key: `sync:${day}`, order: 1, icon: 'triangle-alert' as const, text: `${plural(store.attention.value, 'entry', 'entries')} could not be sent.`, action: <a class="btn small" href={href('sync')}>Have a look</a> }] : []),
    ...(left.length ? [{ key: `left:${day}`, order: 2, icon: 'circle-check' as const, text: left.length === 1 ? `${left[0]!.title} is left over from ${dateMid(left[0]!.day!)}.` : `${plural(left.length, 'task')} are left over from before.`, action: <Button small onClick={openLeft}>Sort {left.length === 1 ? 'it' : 'them'}</Button> }] : [])];
  return visiblePrompts([...own, ...morePrompts(day)], settings().prompts ?? {}, day);
}
const openLeft = (): void => openSheet(() => { const l = leftovers(today.value, planData()); return <Sheet title="Left over" onClose={closeSheet} footer={<Button kind="main" onClick={closeSheet}>Done</Button>}>{l.length ? <LeftoverRows list={l} /> : <p class="muted">Nothing is left over any more.</p>}</Sheet>; });
const Row = ({ p, day }: { p: HomePrompt; day: string }) => <PromptRow icon={p.icon} text={p.text} action={p.action} onSnooze={n => answer(s => snooze(s, p.key, n, day, Date.now()))} onDismiss={() => answer(s => dismiss(s, p.key, Date.now()))} />;
const SHOWN = 2;
function Attention({ list, day }: { list: HomePrompt[]; day: string }) {
  if (!list.length) return null; const rest = list.slice(SHOWN);
  return <section class="piled" aria-label="For your attention"><Card title="Attention" aside={String(list.length)}><div class="rows">{list.slice(0, SHOWN).map(p => <Row key={p.key} p={p} day={day} />)}</div></Card>{rest.length > 0 && <details class="pile"><summary>{rest.length} more<Icon name="chevron-down" small /></summary><div class="card gap"><div class="rows">{rest.map(p => <Row key={p.key} p={p} day={day} />)}</div></div></details>}</section>;
}
const openAll = (day: string): void => openSheet(() => { const l = attention(day); return <Sheet title="Attention" onClose={closeSheet}>{l.length ? <div class="rows">{l.map(p => <Row key={p.key} p={p} day={day} />)}</div> : <p class="muted">Nothing needs you right now. Bills, dates, papers and what the rules notice show here.</p>}<a class="link" href={href('insights/rules')}>Choose what shows here</a></Sheet>; });

// ---------- at a glance ----------
const Cell = ({ to, name, figure, line, tone }: { to: string; name: string; figure: string; line: string; tone?: string }) => <a class="cell" href={href(to)}><span>{name}</span><strong class={tone ?? ''}><Roll text={figure} /></strong><small>{line}</small></a>;
function Glance({ day }: { day: string }) {
  const any = accounts().length > 0, v = any ? view(day) : null; useFirstLook(v); const s = any ? safeWords() : { figure: '–', line: 'Add an account to see it' }, d = dayOf(day), k = kcalOn(day), tar = targets(day), w = waterOn(day), slept = d.sleep?.minutes;
  const g = goals().filter(x => x.data.status === 'active'), topGoal = g.find(x => x.id === settings().topGoalId) ?? g[0], p = topGoal ? progress(topGoal) : null, work = store.all('project').filter(x => x.data.status === 'active' && !x.data.archived), next = [...work].filter(x => x.data.deadline).sort((a, b) => a.data.deadline!.localeCompare(b.data.deadline!))[0], late = store.all('task').filter(x => x.data.projectId && (x.data.status ?? 'open') === 'open' && x.data.date && x.data.date < day).length;
  return <section class="glance" aria-label="At a glance"><Cell to={any ? 'money/sum' : 'money'} name="Safe to spend" figure={s.figure} line={s.line} tone={'tone' in s ? s.tone : undefined} />
    <Cell to="body" name="Body" figure={slept !== undefined ? duration(slept) : k ? sayTotal(k, 'kcal') : '–'} line={[slept !== undefined ? 'slept' : '', slept !== undefined && k ? `${sayTotal(k)}${tar?.kcal ? ` of ${group(tar.kcal)}` : ''} kcal` : '', w !== null ? `${litres(w)} water` : ''].filter(Boolean).join(', ') || 'Nothing logged yet'} />
    <Cell to={topGoal ? `mind/goals/${topGoal.id}` : 'mind/goals'} name="Goals" figure={topGoal ? (p === null ? 'Open' : pct(p)) : '–'} line={topGoal ? `${topGoal.data.title}${g.length > 1 ? `, and ${g.length - 1} more` : ''}` : 'Choose a goal'} />
    <Cell to={next ? `work/projects/${next.id}` : 'work/projects'} name="Work" figure={work.length ? plural(work.length, 'project') : '–'} line={late ? `${plural(late, 'task')} late` : next ? `${next.data.title}, due ${sayDue(next.data.deadline!, day)}` : work.length ? work[0]!.data.title : 'No active project'} /></section>;
}

// ---------- daily check-in ----------
const FEELS: ['mood' | 'energy', string][] = [['mood', 'Mood'], ['energy', 'Energy']];
/** Everything routine, one press each. */
function Checkin({ day }: { day: string }) {
  const d = dayOf(day), w = waterOn(day), tar = targets(day), k = kcalOn(day), off = settings().prefs?.hide ?? [], done = doneDays(), due = habits().filter(h => dueToday(ruleOf(h.data), done.get(h.id) ?? NONE, day)), n = due.filter(h => done.get(h.id)?.has(day)).length, r = workout.value, trained = store.all('session').filter(s => s.day === day);
  useEffect(() => { if (!workout.value) void restoreRunning(); }, []); const set = (f: 'mood' | 'energy', v: number | null): void => void save(saveDay(day, x => { const o = { ...x }; if (v === null) delete o[f]; else o[f] = v; return o; }), v === null ? 'Taken back.' : `${f === 'mood' ? 'Mood' : 'Energy'}: ${FEEL[v - 1]!.toLowerCase()}.`);
  const wrote = journalOf(day).length > 0, evening = +localTime(new Date(nowMs.value)).slice(0, 2) >= 17;
  return <><Card title="Daily check-in" aside={due.length > 0 && !off.includes('habits') ? <a class="link" href={href('habits')}>{n} of {plural(due.length, 'habit')}</a> : undefined}><div class="stack">
    {!off.includes('habits') && (due.length ? <div class="habitchips" role="group" aria-label="Habits">{due.map(h => { const on = Boolean(done.get(h.id)?.has(day)); return <button type="button" key={h.id} role="checkbox" aria-checked={on} class="hchip" onClick={() => void mark(h, day, !on)}><span class="box"><Icon name="check" /></span>{h.data.name}</button>; })}</div> : !habits().length && <Button small icon="plus" onClick={() => openHabit()}>Add a habit</Button>)}
    <div class="quicklog"><div><Icon name="droplet" /><span>Water<small>{w === null ? 'none yet' : `${litres(w)}${tar?.waterMl ? ` of ${litres(tar.waterMl)}` : ''}`}</small></span><IconButton label="Add a glass of water" icon="plus" onClick={() => void addWater(day)} /></div>
      <div><Icon name="utensils" /><a href={href('body/food')}>Food<small>{k ? `${sayTotal(k)}${tar?.kcal ? ` of ${group(tar.kcal)}` : ''} kcal` : 'nothing yet'}</small></a><IconButton label="Log a meal" icon="plus" onClick={() => void store.load(['food', 'recipe']).then(() => openMeal())} /></div>
      <div><Icon name="bed" /><span>Sleep<small>{d.sleep?.minutes !== undefined ? duration(d.sleep.minutes) : 'not noted'}</small></span><IconButton label={d.sleep ? 'Change the check-in' : 'Note your sleep'} icon={d.sleep ? 'pen-line' : 'plus'} onClick={() => openCheckin(day)} /></div>
      <div><Icon name="dumbbell" /><a href={href(r ? 'body/workout/now' : 'body/workout')}>Workout<small>{r ? `${r.name} is running` : trained.length ? trained.map(s => s.data.name).join(', ') : 'not today'}</small></a><IconButton label={r ? 'Go on with the workout' : 'Start a workout'} icon={r ? 'play' : 'plus'} onClick={() => go(r ? 'body/workout/now' : 'body/workout')} /></div></div>
    {!off.includes('checkin') && FEELS.map(([f, name]) => <div class="feel" key={f}><span id={`f-${f}`}>{name}</span><div role="radiogroup" aria-labelledby={`f-${f}`}>{FEEL.map((x, i) => <button type="button" key={x} role="radio" aria-checked={d[f] === i + 1} aria-label={x} title={x} onClick={() => set(f, d[f] === i + 1 ? null : i + 1)}>{i + 1}</button>)}</div><small>{d[f] ? FEEL[d[f]! - 1] : 'Not noted'}</small></div>)}
    {!off.includes('journal') && (evening || wrote) && <Item icon="book-open" href={href('mind/journal')} title={wrote ? 'Journal written' : 'Write a line'} detail={wrote ? journalOf(day)[0]![1].text.slice(0, 80) : questionsFor(day)[0]!.q} />}</div></Card>{!off.includes('meds') && <MedsCard day={day} />}</>;
}

// ---------- plan ----------
function PlanCard({ day, three }: { day: string; three: Three | null }) {
  const skip = three ? inThree(three) : undefined;
  const [as, setAs] = useState<'list' | 'hours'>('list'); if (!wide.value) return <><DayPlan day={day} skip={skip} /><Extras day={day} /></>;
  const other = <button type="button" class="link" onClick={() => setAs(as === 'list' ? 'hours' : 'list')}>{as === 'list' ? 'By the hour' : 'As a list'}</button>;
  return <>{as === 'list' ? <DayPlan day={day} skip={skip} extra={other} /> : <Card title="Today's plan" aside={<span class="rowx">{other}<a class="link" href={href('calendar')}>Calendar</a></span>}><Timeline days={[day]} /></Card>}<Extras day={day} /></>;
}

// ---------- further ahead ----------
/** At most four, the nearest of each kind. Quiet on purpose. */
function Beyond() {
  const t = today.value, out: { key: string; to: string; icon: IconName; title: string; line: string; share: number | null }[] = [], allocs = store.all('allocation');
  for (const g of goals().filter(x => x.data.status === 'active' && x.id !== settings().topGoalId).slice(0, 2)) out.push({ key: g.id, to: `mind/goals/${g.id}`, icon: 'target', title: g.data.title, line: g.data.targetDate ? `by ${dateYear(g.data.targetDate)}` : 'Goal', share: progress(g) });
  const save1 = store.all('savingsGoal').filter(g => (g.data.status ?? 'active') === 'active').sort((a, b) => (a.data.date ?? '9').localeCompare(b.data.date ?? '9'))[0]; if (save1) { const s = goalState(save1, allocs, t); out.push({ key: save1.id, to: `money/goals/${save1.id}`, icon: 'piggy-bank', title: save1.data.name, line: `${rupees(s.saved)} of ${rupees(save1.data.target)}`, share: s.share }); }
  const trip = store.all('trip').filter(x => x.data.end >= t && !['cancelled', 'done'].includes(x.data.status)).sort((a, b) => a.data.start.localeCompare(b.data.start))[0]; if (trip) out.push({ key: trip.id, to: `travel/${trip.id}`, icon: 'map', title: trip.data.name, line: trip.data.start <= t ? 'you are on the way' : sayDue(trip.data.start, t), share: null });
  const path = store.all('path').find(p => p.data.status === 'active'); if (path) { const l = (path.data.modules ?? []).flatMap(m => m.lessons); out.push({ key: path.id, to: `learn/paths/${path.id}`, icon: 'graduation-cap', title: path.data.name, line: `${l.filter(x => x.done).length} of ${plural(l.length, 'lesson')}`, share: l.length ? l.filter(x => x.done).length / l.length : null }); }
  if (!out.length) return null; return <Card title="Further ahead" cls="beyond"><div class="aheads">{out.slice(0, 4).map(x => <a key={x.key} href={href(x.to)}><Icon name={x.icon} /><span>{x.title}<small>{x.line}</small></span>{x.share !== null && <ProgressBar label={x.title} value={x.share} max={1} />}</a>)}</div></Card>;
}
/** Everything was deleted from another device. What is still here goes only when the user says so. */
const GoneCard = () => <Card title="Your records were deleted from another device"><p>What you see is the last copy on this device. It can't be synced any more.</p><div class="actions foot"><a class="btn" href={href('backup')}>Download it first</a><Button kind="danger" onClick={() => void wipeDevice('elsewhere')}>Clear this device</Button></div></Card>;
const FirstSteps = () => <Card title="Start with one thing"><div class="stack-s"><Button icon="circle-check" onClick={() => openEditor(null, { date: today.value })}>Add a task</Button><Button icon="repeat" onClick={() => openHabit()}>Add a habit</Button><Button icon="wallet" onClick={() => openAccount()}>Add an account</Button><a class="btn" href={href('money/bills')}>Add your bills</a><a class="btn" href={href('body/targets')}>Set food and water targets</a><a class="btn" href={href('work/start')}>Take work data from your portfolio</a><a class="btn" href={href('dump')}>Write a brain dump</a><Button small onClick={() => void setSettings(s => ({ ...s, setupDone: true }))}>I'll do it later</Button></div></Card>;

