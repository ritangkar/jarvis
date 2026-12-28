// The day as a strip, and the card that closes it.
import { useState } from 'preact/hooks';
import { Button, Card, Sheet } from '../../design/ui';
import { Strip } from '../../design/strip';
import { nowMs, store, today } from '../../app/boot';
import { readLocal, writeLocal } from '../../auth/local';
import { addDays, localTime, minutes } from '../../rules/dates';
import { count, dateLong, litres, plural, rupees, sentence } from '../../rules/format';
import { itemsOn } from '../../rules/plan';
import { spendingOf } from '../../rules/money';
import { marks, type Mark } from '../../rules/strip';
import { dayOf } from '../shared/day';
import { closeSheet, openSheet } from '../shared/sheets';
import { habitCount } from '../habits/service';
import { journalOf } from '../mind/journal';
import { history } from '../money/service';
import { mealsOn, sessions } from '../body/service';
import { sayTotal, total } from '../../rules/body';
import { DayNotes } from '../mind/lookback';
import { Facts } from '../shared/parts';
import { planData, waterOn } from './service';

export const dayMarks = (day: string): Mark[] => marks({ day, today: today.value, now: minutes(localTime(new Date(nowMs.value))), items: itemsOn(day, planData()), money: history().filter(e => e.date === day && spendingOf(e) > 0 && e.at > 0).map(e => ({ date: e.date, at: e.at, amount: e.amount, name: e.note?.trim() || 'Expense', id: e.id })), meals: Object.values(mealsOn(day)).map(m => ({ name: m.name, at: m.at })), water: dayOf(day).water });
let seen = ''; /** The strip grows once a day, on the first look. */
export const firstLook = (day: string): boolean => { if (seen === day) return true; const old = readLocal<string>('strip'); if (old === day) return false; seen = day; writeLocal('strip', day); setTimeout(() => { seen = ''; }, 1500); return true; };

export interface DayEnd { title: string; spent: number; water: number | null; done: number; all: number; habits: [number, number]; word: string }
export function dayEnd(day: string): DayEnd {
  const tasks = itemsOn(day, planData()).filter(i => i.kind !== 'appointment'), done = tasks.filter(i => i.done).length, all = tasks.length, spent = history().filter(e => e.date === day).reduce((s, e) => s + spendingOf(e), 0), allow = dayOf(day).allowance?.allowance, h = habitCount(day);
  const plan = !all ? '' : done === all ? (all === 1 ? 'Your one task is done' : `All ${count(all)} done`) : done ? `${sentence(count(done))} of ${count(all)} done` : '', money = allow === undefined ? '' : spent <= allow ? `${rupees(allow - spent)} under` : `${rupees(spent - allow)} over`;
  return { title: plan && money ? `${plan}, and ${money}` : plan || (money ? sentence(money) : 'A quiet day'), spent, water: waterOn(day), done, all, habits: [h.done, h.all], word: journalOf(day)[0]?.[1].text.trim() ?? '' };
}
export function EveningCard({ day }: { day: string }) {
  const h = +localTime(new Date(nowMs.value)).slice(0, 2), [shut, setShut] = useState(readLocal<string>('closed') === day); if (h < 20 || shut || !dayMarks(day).length) return null;
  return <Card title="Your day is ready"><p>{dayEnd(day).title}.</p><div class="actions foot"><Button small kind="main" onClick={() => openSheet(() => <DayCard day={day} onShut={() => { writeLocal('closed', day); setShut(true); }} />)}>Close the day</Button></div></Card>;
}
function DayCard({ day, onShut }: { day: string; onShut: () => void }) {
  const e = dayEnd(day), whole = e.all > 0 && e.done === e.all;
  const tilt = (x: PointerEvent): void => { if (x.pointerType !== 'mouse') return; const c = x.currentTarget as HTMLElement, r = c.getBoundingClientRect(); c.style.setProperty('--ry', `${((x.clientX - r.left) / r.width - 0.5) * 7}deg`); c.style.setProperty('--rx', `${(0.5 - (x.clientY - r.top) / r.height) * 5}deg`); }, flat = (x: PointerEvent): void => { const c = x.currentTarget as HTMLElement; c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); };
  return <Sheet title="Today" onClose={closeSheet} footer={<Button kind="main" wide onClick={() => { onShut(); closeSheet(); if (whole) burst(); }}>Close the day</Button>}><div class="daycard" onPointerMove={tilt} onPointerLeave={flat}><p>{dateLong(day)}</p><Strip size="tall" list={dayMarks(day)} now={null} fresh /><h3>{e.title}</h3>{e.word && <p class="quote">“{e.word.length > 160 ? `${e.word.slice(0, 157)}…` : e.word}”</p>}
    <dl><div><dt>Spent</dt><dd>{rupees(e.spent)}</dd></div><div><dt>Water</dt><dd>{e.water === null ? '–' : litres(e.water)}</dd></div><div><dt>Habits</dt><dd>{e.habits[1] ? `${e.habits[0]} of ${e.habits[1]}` : '–'}</dd></div></dl><div class="vh">{e.all ? `${plural(e.done, 'task')} done.` : ''}</div></div><DayMore day={day} /></Sheet>;
}
/** Under the card: the rest of the day, and three questions nobody has to answer. */
function DayMore({ day }: { day: string }) {
  const tom = addDays(day, 1), meals = Object.values(mealsOn(day)), kcal = meals.length ? total(meals, 'kcal') : null, trained = sessions().filter(s => s.day === day), next = itemsOn(tom, planData()).filter(i => !i.done), appts = itemsOn(day, planData()).filter(i => i.kind === 'appointment'), d = dayOf(day), [open, setOpen] = useState(Boolean(d.wins || d.challenges || d.lesson));
  return <><Facts list={[['Food', kcal && sayTotal(kcal, 'kcal')], ['Workout', trained.length > 0 && trained.map(s => store.find('session', s.id)?.data.name ?? 'Workout').join(', ')], ['Happened', appts.map(a => a.title).join(', ')], ['Tomorrow', next.length ? next.slice(0, 4).map(i => i.title).join(', ') + (next.length > 4 ? `, and ${next.length - 4} more` : '') : 'Nothing planned yet']]} />{open ? <DayNotes day={day} /> : <Button onClick={() => setOpen(true)}>Write what went well</Button>}</>;
}
/** For a day or a goal that is whole: the bars of the strip fly once, and are gone. */
export function burst(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const box = document.createElement('div'); box.className = 'burst'; box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 34; i++) { const b = document.createElement('i'), a = Math.random() * Math.PI * 2, far = 120 + Math.random() * 200; b.style.height = `${10 + Math.random() * 26}px`; b.style.setProperty('--b', i % 6 === 0 ? 'var(--now)' : i % 2 ? 'var(--ink)' : 'var(--soft)'); box.append(b); b.animate([{ transform: 'translate(0,0) scaleY(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far - 90}px) rotate(${Math.random() * 240 - 120}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(a) * far * 1.15}px,${Math.sin(a) * far + 180}px) rotate(${Math.random() * 420 - 210}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }); }
  document.body.append(box); setTimeout(() => box.remove(), 1500);
}
