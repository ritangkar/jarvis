// Home (FR-DAY-01): the sentence, four figures, prompts, plan, habits. Areas that come later join through facts.ts.
import { useEffect, useRef } from 'preact/hooks';
import { Button, Card, Headline, IconButton, Loading, openForms, PromptCard, StatCard } from '../../design/ui';
import { Icon } from '../../design/icon';
import { DayStrip } from '../../design/strip';
import { dayMarks, EveningCard, firstLook } from './evening';
import { nowMs, online, store, sync, today, wipeDevice } from '../../app/boot';
import { href } from '../../app/router';
import { HeadActions, SyncNow } from '../../app/shell';
import { addDays, FIRST_DAY, isDate, localTime, minutes } from '../../rules/dates';
import { dateLong, dateMonth, dayName, group, litres, pct, plain, plural } from '../../rules/format';
import { dayHeadline, type DayFacts } from '../../rules/headline';
import { itemsOn, leftovers } from '../../rules/plan';
import { dismiss, snooze, visiblePrompts } from '../../rules/prompts';
import { settled, useTypes } from '../shared/data';
import { here } from '../shared/sheets';
import { dayOf } from '../shared/day';
import { setSettings, settings } from '../shared/settings';
import { wide } from '../shared/wide';
import { HabitsCard, openHabit } from '../habits/index';
import { habitCount, habits } from '../habits/service';
import { openEditor } from './editor';
import { DayPlan } from './plan-view';
import { Extras } from './extras';
import { LeftoverRows, openPlanning, worthPlanning } from './planning';
import { Timeline } from './timeline';
import { PLAN_TYPES, planData, waterOn } from './service';
import { addWater } from './quick';
import { unpaidBills } from '../../rules/book';
import { SafeCard } from '../money/safe';
import { accounts, book, view } from '../money/service';
import { openAccount } from '../money/forms';
import { sayTotal } from '../../rules/body';
import { kcalOn, targets } from '../body/service';
import { goals, progress, sayProgress } from '../mind/service';
import { journalOf } from '../mind/journal';
import { questionsFor } from '../../rules/mind';
import { MedsCard } from '../body/medical';
import { hasCheckin, openCheckin, sayCheckin } from '../body/checkin';
import { morePrompts, type HomePrompt } from './prompts';

function facts(day: string): DayFacts {
  const p = planData(), items = itemsOn(day, p), tasks = items.filter(i => i.kind !== 'appointment'), h = habitCount(day);
  const any = accounts().length > 0, v = any ? view(day) : null, b = book();
  return { money: v && v.safe.state !== 'missing' ? v.safe : null, overdueBills: any ? unpaidBills(b, addDays(day, -1)) : [], now: localTime(new Date(nowMs.value)), appointments: items.filter(i => i.kind === 'appointment').map(i => ({ title: i.title, time: i.time! })), tasksLeft: tasks.filter(i => !i.done).length, tasksAll: tasks.length, habitsLeft: h.all - h.done, anything: p.tasks.length + p.series.length + p.appointments.length + habits().length > 0 || any };
}
export function Home() {
  const ready = useTypes(PLAN_TYPES), day = today.value, offered = useRef('');
  // Another device may have planned already, so the question waits for the first sync. It never covers something being typed.
  const offer = ready && settled() && !dayOf(day).planned && worthPlanning(day);
  useEffect(() => { if (!offer || here() !== '' || offered.current === day || openForms.value || document.activeElement?.matches('input,textarea')) return; offered.current = day; openPlanning(); }, [offer, day]);
  // The rules look once a day and after changes, well after the page is there.
  const ok = ready && settled(); useEffect(() => { if (!ok) return; const t = setTimeout(() => void import('../insights/service').then(m => m.look()).catch(() => {}), 4000); return () => clearTimeout(t); }, [ok, day]);
  if (!ready) return <><h1 class="vh">Today</h1><Loading /></>;
  const f = facts(day), line = dayHeadline(f), left = leftovers(day, planData());
  const off = new Set(settings().prefs?.hide), plan = <><DayPlan day={day} /><Extras day={day} />{!off.has('habits') && <HabitsCard day={day} />}{!off.has('meds') && <MedsCard day={day} />}{!off.has('checkin') && <CheckinCard day={day} />}{!off.has('journal') && <JournalCard day={day} />}</>;
  return <><Headline plainly date={<><span class="name">{dayName(day)}</span><span>{dateMonth(day)}</span><SyncNow /></>} main={line.main} second={line.second} actions={<HeadActions />} />
    <DayStrip list={dayMarks(day)} now={minutes(localTime(new Date(nowMs.value)))} fresh={firstLook(day)} />
    {!online.value && <p class="note-line">You're offline. Everything you log is saved here and will sync later.</p>}{Math.abs(sync?.clockGap.value ?? 0) > 300_000 && <p class="note-line">The clock of this device is about {plural(Math.round(Math.abs(sync!.clockGap.value!) / 60000), 'minute')} off. Correct it, so entries land on the right day.</p>}{['deleting', 'gone'].includes(sync?.phase.value ?? '') && <GoneCard />}{online.value && sync?.phase.value === 'quota' && <p class="note-line">Google's free daily limit is used up. Your entries are saved on this device and will sync after it resets.</p>}
    <div class="cols"><div class="stack"><Figures day={day} /><EveningCard day={day} /><Prompts day={day} />{!off.has('focus') && f.tasksLeft + left.length > 1 && <a class="btn" href={href('focus')}>What should I focus on?</a>}{!f.anything && !settings().setupDone && <FirstSteps />}{left.length > 0 && dayOf(day).planned && <Card title="Left over" aside={String(left.length)}><LeftoverRows list={left} /></Card>}{!dayOf(day).planned && worthPlanning(day) && <Button icon="list-checks" onClick={openPlanning}>Plan the day</Button>}</div>
      {wide.value ? <><Card title="Timeline" aside={<a class="link" href={href('calendar')}>Calendar</a>}><Timeline days={[day]} /></Card><div class="stack">{plan}</div></> : <div class="stack">{plan}</div>}</div></>;
}
/** In the evening, or in the morning for sleep; afterwards what was said. */
function CheckinCard({ day, always }: { day: string; always?: boolean }) {
  const d = dayOf(day), h = +localTime(new Date(nowMs.value)).slice(0, 2), show = always || hasCheckin(d) || h >= 17 || (h >= 4 && h < 12); if (!show) return null; const said = sayCheckin(d);
  return <Card title="Check-in"><p class={said ? '' : 'muted'}>{said ? `${said.charAt(0).toUpperCase()}${said.slice(1)}.` : h < 12 && !always ? 'How did you sleep?' : 'Sleep, mood, energy and weight, all optional.'}</p><div class="actions foot"><Button small onClick={() => openCheckin(day)}>{said ? 'Change' : 'Check in'}</Button></div></Card>;
}
function Figures({ day }: { day: string }) {
  const h = habitCount(day), any = habits().length > 0;
  return <><SafeCard compact /><section aria-label="So far" class="stats"><WaterStat day={day} /><FoodStat day={day} />
    <StatCard href={href('habits')} label="Habits" value={any ? `${h.done} of ${h.all}` : 'Add'} /><GoalStat /></section></>;
}
function WaterStat({ day }: { day: string }) {
  const w = waterOn(day), t = targets(day);
  return <StatCard href={href('body/food')} label="Water" value={w === null ? '–' : litres(w)} more={w === null ? 'No water yet' : t?.waterMl ? `Water ${plain(w / 1000, 2)} of ${litres(t.waterMl)}` : undefined} add={<IconButton label="Add a glass of water" icon="plus" onClick={() => void addWater(day)} />} />;
}
function FoodStat({ day }: { day: string }) {
  const k = kcalOn(day), t = targets(day);
  return <StatCard href={href('body/food')} label="Food" value={k ? sayTotal(k) : '–'} more={k ? (t?.kcal ? `of ${group(t.kcal)} kcal` : 'kcal') : 'No food yet'} />;
}
/** Everything was deleted from another device. What is still here goes only when the user says so. */
const GoneCard = () => <Card title="Your records were deleted from another device"><p>What you see is the last copy on this device. It can't be synced any more.</p><div class="actions foot"><a class="btn" href={href('backup')}>Download it first</a><Button kind="danger" onClick={() => void wipeDevice('elsewhere')}>Clear this device</Button></div></Card>;
function GoalStat() {
  const g = goals().find(x => x.id === settings().topGoalId), p = g ? progress(g) : null; if (!g) return <StatCard href={href('mind/goals')} label="Goal" value="Choose" more="Choose a top goal" />;
  return <StatCard href={href(`mind/goals/${g.id}`)} label="Goal" value={p === null ? 'Open' : pct(p)} more={p === null ? `${g.data.title}. ${sayProgress(p, g)}` : g.data.title} />;
}
/** Beside the evening check-in. */
function JournalCard({ day }: { day: string }) {
  const wrote = journalOf(day), h = +localTime(new Date(nowMs.value)).slice(0, 2); if (!wrote.length && h < 17) return null;
  return <Card title="Journal">{wrote.length ? <><p class="clamp">{wrote[0]![1].text}</p><a class="link" href={href('mind/journal')}>Open</a></> : <><p class="muted">{questionsFor(day).map(q => q.q).join(' ')}</p><a class="btn small" href={href('mind/journal')}>Write a line</a></>}</Card>;
}
const FirstSteps = () => <Card title="Start with one thing"><div class="stack-s"><Button icon="circle-check" onClick={() => openEditor(null, { date: today.value })}>Add a task</Button><Button icon="repeat" onClick={() => openHabit()}>Add a habit</Button><Button icon="wallet" onClick={() => openAccount()}>Add an account</Button><a class="btn" href={href('money/bills')}>Add your bills</a><a class="btn" href={href('body/targets')}>Set food and water targets</a><a class="btn" href={href('work/start')}>Take work data from your portfolio</a><a class="btn" href={href('dump')}>Write a brain dump</a><Button small onClick={() => void setSettings(s => ({ ...s, setupDone: true }))}>I'll do it later</Button></div></Card>;

const answer = (f: (p: NonNullable<ReturnType<typeof settings>['prompts']>) => NonNullable<ReturnType<typeof settings>['prompts']>): void => void setSettings(s => ({ ...s, prompts: f(s.prompts ?? {}) }));
function Prompts({ day }: { day: string }) {
  const own: HomePrompt[] = store.attention.value ? [{ key: `sync:${day}`, order: 1, icon: 'triangle-alert', text: `${plural(store.attention.value, 'entry', 'entries')} could not be sent.`, action: <a class="btn small main" href={href('sync')}>Have a look</a> }] : [];
  const all = visiblePrompts([...own, ...morePrompts(day)], settings().prompts ?? {}, day); if (!all.length) return null;
  const card = (p: HomePrompt) => <PromptCard key={p.key} icon={p.icon} text={p.text} action={p.action} onSnooze={n => answer(s => snooze(s, p.key, n, day, Date.now()))} onDismiss={() => answer(s => dismiss(s, p.key, Date.now()))} />;
  return <section class="stack" aria-label="For your attention">{card(all[0]!)}{all.length > 1 && <details class="pile"><summary>{all.length - 1} more<Icon name="chevron-down" small /></summary><div class="stack gap">{all.slice(1).map(card)}</div></details>}</section>;
}
/** Any day, for looking back and correcting (FR-SYS-17). */
export function DayPage({ parts }: { parts: string[] }) {
  const ready = useTypes(PLAN_TYPES), t = today.value, d = isDate(parts[0]) ? parts[0] : t; if (!ready) return <Loading />;
  const can = d <= t && (d >= FIRST_DAY || d === t), w = waterOn(d);
  return <><Headline date={d === t ? 'Today' : d > t ? 'Coming up' : 'Looking back'} main={`${dateLong(d)}.`} actions={<HeadActions />} /><DayStrip list={dayMarks(d)} now={d === t ? minutes(localTime(new Date(nowMs.value))) : null} /><div class="rowx wrap"><a class="btn small" href={href(`day/${addDays(d, -1)}`)}>Day before</a>{d !== t && <a class="btn small" href={href(`day/${t}`)}>Today</a>}<a class="btn small" href={href(`day/${addDays(d, 1)}`)}>Day after</a></div>
    <div class="g2 gap"><div class="stack"><DayPlan day={d} title="Plan" /><Extras day={d} /></div>{can ? <div class="stack"><HabitsCard day={d} /><Card title="Water" aside={w === null ? undefined : litres(w)}>{w === null && <p class="muted">No water logged.</p>}<WaterRow day={d} /></Card><Card title="Meals" aside={kcalOn(d) ? sayTotal(kcalOn(d)!, 'kcal') : undefined}><a class="btn small" href={href(`body/food/${d}`)}>Open the food day</a></Card><MedsCard day={d} /><CheckinCard day={d} always /></div> : <Card title="Logging">{d > t ? "You can't log for a day that hasn't come yet." : 'Records start on 1 January 2027.'}</Card>}</div></>;
}
const WaterRow = ({ day }: { day: string }) => <Button small icon="droplet" onClick={() => void addWater(day)}>Add a glass</Button>;
