// Add or find: one sheet for everything. Type an expense, a task or a page. Rules only; what is typed never enters an address.
import { useEffect, useRef, useState } from 'preact/hooks';
import { IconButton, Loading, Sheet, Tile } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import type { RecType } from '../../data/schema.gen';
import { finding, quick } from '../../app/shell';
import { ALL_PAGES, KEYS, placeOf } from '../../app/map';
import { store, today } from '../../app/boot';
import { go, route } from '../../app/router';
import { clock, dateMid, group, rupees } from '../../rules/format';
import { quickExpenses, usualMeals } from '../../rules/often';
import { localTime } from '../../rules/dates';
import { OTHER } from '../../rules/keywords';
import { nowMs } from '../../app/boot';
import { save, useTypes } from './data';
import { closeSheet, openSheet } from './sheets';
import { NAMES, opOf, ready1, suggest } from '../day/dump';
import { openEditor } from '../day/editor';
import { openAdd } from '../money/forms';
import { accountName, accounts, categories, commit, history, MONEY_TYPES, txnOp } from '../money/service';
import { mealAt, MEALS } from '../../rules/body';
import { logAgain } from '../body/again';
import { words as searchWords } from '../search/index';

interface Opt { key: string; icon: IconName; title: string; sub?: string; run: () => void }
/** Every page of the map, with the area it is in and its key. */
const EXTRA: [string, string, IconName][] = [['settings', 'Settings', 'settings'], ['search', 'Search', 'search'], ['more', 'All areas', 'layout-grid'], ['backup', 'Backup', 'download'], ['bin', 'Bin', 'trash-2'], ['capabilities', 'Capabilities', 'shield-check'], ['handoff', 'Handoff to Claude', 'message-square']];
const keyOf = (p: string): string => { const k = KEYS.find(x => x[1] === p); return k ? `G ${k[0]}` : ''; };
const OWN: Record<string, IconName> = { calendar: 'calendar', habits: 'repeat', lists: 'list-checks', dump: 'list-checks', 'mind/goals': 'target', 'mind/notes': 'file-text', 'mind/journal': 'book-open', travel: 'map', 'profile/documents': 'id-card', 'life/people': 'users' };
const PAGES: [string, string, IconName, string][] = [...ALL_PAGES.map(({ module: m, page: [p, n] }): [string, string, IconName, string] => [p, n === 'Overview' ? m.name : n, OWN[p] ?? m.icon, keyOf(p) || (n === 'Overview' || m.name === n ? '' : m.name)]), ...EXTRA.map(([p, n, i]): [string, string, IconName, string] => [p, n, i, keyOf(p)])];

export const openCommand = (): void => { finding.value = true; openSheet(() => <Command />); };
/** The + for everything that has a form of its own. Each opens the same form as on its page. */
type Act = [name: string, icon: IconName, open: () => Promise<() => void>];
const f = <M,>(m: Promise<M>, pick: (m: M) => () => void): Promise<() => void> => m.then(pick);
const NEW: Act[] = [
  ['Income', 'banknote', () => f(import('../money/forms'), m => () => m.openAdd({ kind: 'income' }))], ['Bill', 'calendar-days', () => f(import('../money/more-forms'), m => () => m.openBill())], ['Saving goal', 'piggy-bank', () => f(import('../money/more-forms'), m => () => m.openGoal())],
  ['Appointment', 'calendar-plus', () => f(import('../day/editor'), m => () => m.openEditor(null, { kind: 'appointment', date: today.value }))], ['Mood', 'heart-pulse', () => f(import('../body/checkin'), m => () => m.openCheckin())], ['Workout', 'dumbbell', async () => () => go('body/workout')], ['Symptom', 'bandage', () => f(import('../body/health'), m => () => m.openSymptom())],
  ['Note', 'file-text', () => f(import('../mind/notes'), m => () => m.openNote())], ['Journal', 'book-open', async () => () => go('mind/journal')], ['Brain dump', 'list-checks', async () => () => go('dump')], ['Goal', 'target', () => f(import('../mind/goals'), m => () => m.openGoalForm())], ['Moment', 'flag', () => f(import('../life/timeline'), m => () => m.openMoment())],
  ['Project', 'square-kanban', () => f(import('../work/index'), m => () => m.openProject())], ['Achievement', 'star', () => f(import('../work/index'), m => () => m.openAchievement())], ['Work note', 'briefcase', () => f(import('../work/index'), m => () => m.openWorkNote())],
  ['Document', 'id-card', () => f(import('../profile/vault'), m => () => m.openDocument())], ['Trip', 'map', () => f(import('../travel/index'), m => () => m.openTrip())], ['Thing', 'package', () => f(import('../household/things'), m => () => m.openItem())], ['Person', 'user', () => f(import('../profile/index'), m => () => m.openContact())], ['Card', 'languages', () => f(import('../learn/index'), m => () => m.openCard())], ['Book', 'book-open', () => f(import('../learn/index'), m => () => m.openBook())],
];
/** What the + shows first, by area. The everyday four are always among the eight, so a habit of the hand keeps working. */
const FIRST: Record<string, string[]> = { today: ['Appointment', 'Mood', 'Workout', 'Note'], money: ['Income', 'Bill', 'Saving goal', 'Trip'], body: ['Workout', 'Mood', 'Symptom', 'Appointment'], mind: ['Journal', 'Note', 'Goal', 'Brain dump'], work: ['Project', 'Achievement', 'Work note', 'Appointment'], life: ['Document', 'Thing', 'Trip', 'Person'], insights: ['Note', 'Appointment', 'Mood', 'Workout'] };
const NEW_TYPES: RecType[] = ['note', 'document', 'trip', 'item', 'card', 'book', 'path', 'contact', 'importantDate', 'moment', 'symptom', 'appointment', 'project', 'goal', 'visit', 'settings', 'skill', 'achievement', 'careerEntry', 'day', 'habit', 'bill', 'savingsGoal', ...MONEY_TYPES];
function Acts({ close }: { close: (then?: () => void) => void }) {
  const at = placeOf(route.value.path)?.module.id ?? 'today', first = FIRST[at]!, press = ([, , open]: Act): void => void Promise.all([open(), store.load([...new Set(NEW_TYPES)])]).then(([run]) => close(run));
  const own = first.map(n => NEW.find(a => a[0] === n)!), day = quick.value.filter(a => a.shown !== false), mine = own.map(a => <button type="button" key={a[0]} onClick={() => press(a)}><Tile icon={a[1]} />{a[0]}</button>), daily = day.map(a => <button type="button" key={a.key} onClick={() => close(a.run)}><Tile icon={a.icon} />{a.label}</button>);
  return <><div class="quick" role="group" aria-label="Quick log">{at === 'today' || at === 'money' || at === 'body' || at === 'insights' ? <>{daily}{mine}</> : <>{mine}{daily}</>}</div><details class="more"><summary class="link">Add something else<Icon name="chevron-down" small /></summary><div class="chips">{NEW.filter(a => !first.includes(a[0])).map(a => <button type="button" key={a[0]} class="chip" onClick={() => press(a)}><Icon name={a[1]} small />{a[0]}</button>)}</div></details></>;
}
function Command() {
  const ready = useTypes(['task', 'appointment', 'note', 'settings', 'mealDay', ...MONEY_TYPES]), [q, setQ] = useState(''), [gone, setGone] = useState(''), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => { finding.value = true; return () => { finding.value = false; }; }, []); useEffect(() => { if (ready) input.current?.focus(); }, [ready]);
  const t = today.value, close = (then?: () => void): void => { closeSheet(); then?.(); }, text = q.trim(), low = text.toLowerCase();
  const row = ready && text ? suggest(text, 0) : null, pages = low ? PAGES.filter(([, n]) => n.toLowerCase().split(/\s+/).some(w => w.startsWith(low)) || n.toLowerCase().startsWith(low)).slice(0, 4) : [];
  const add = (): void => { if (!row) return; if (!ready1(row)) { close(() => (row.kind === 'expense' ? openAdd({ line: text }) : openEditor(null, { title: row.title, ...(row.date ? { date: row.date } : {}) }))); return; } void save(store.commit([opOf(row)]), row.kind === 'expense' ? `${rupees(row.amount!)} for ${row.title} added.` : `${NAMES[row.kind]} added.`).then(d => { if (d) closeSheet(); }); };
  const when = row && row.kind !== 'note' && row.date ? `${row.date === t ? 'today' : dateMid(row.date)}${row.time ? `, ${clock(row.time)}` : ''}` : '';
  const live = new Set(accounts().map(a => a.id)), cats = new Set(categories().map(c => c.id)), meal = mealAt(localTime(new Date(nowMs.value)));
  const again: Opt[] = ready && !text ? [...quickExpenses(history(), t, a => live.has(a), 3).map((x): Opt => ({ key: `q${x.note}${x.amount}`, icon: 'receipt-indian-rupee', title: x.note, sub: rupees(x.amount), run: () => void save(commit([txnOp({ kind: 'expense', amount: x.amount, note: x.note, from: x.from, category: x.category && cats.has(x.category) ? x.category : OTHER }, t)]), `${rupees(x.amount)} for ${x.note} added, from ${accountName(x.from)}.`).then(d => { if (d) closeSheet(); }) })),
    ...usualMeals(store.all('mealDay').map(d => ({ day: d.day!, items: d.data.items ?? {} })), meal, t, 1).map((u): Opt => ({ key: 'meal', icon: 'utensils', title: `Same ${MEALS.find(m => m[0] === meal)![1].toLowerCase()}`, sub: u.kcal === null ? '' : `${group(u.kcal)} kcal`, run: () => void logAgain(u, meal, t).then(d => { if (d) closeSheet(); }) }))] : [];
  const find: Opt[] = text ? [...(row && row.kind !== 'expense' ? [{ key: 'add', icon: (row.kind === 'appointment' ? 'calendar' : row.kind === 'note' ? 'file-text' : 'circle-check') as IconName, title: `Add ${row.kind === 'note' ? 'note' : row.kind}: ${row.title}`, sub: when, run: add }] : []), { key: 'find', icon: 'search', title: `Search for "${text}"`, run: () => { searchWords.value = text; close(() => go('search')); } }] : [], jump = pages.map(([p, n, i, k]): Opt => ({ key: p || 'today', icon: i, title: n, sub: k, run: () => close(() => go(p)) })), opts = [...jump, ...find];
  const Row = (o: Opt, at = false) => <button key={o.key} type="button" class={`opt ${at ? 'at' : ''}`} onClick={o.run}><Tile icon={o.icon} /><span>{o.title}</span>{o.sub && (/^G .$/.test(o.sub) ? <kbd class="sub laptop-only">{o.sub}</kbd> : <span class="sub">{o.sub}</span>)}</button>;
  const keys = (e: KeyboardEvent): void => { const b = [...(list.current?.querySelectorAll<HTMLElement>('button') ?? [])], i = b.indexOf(document.activeElement as HTMLElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && b.length) { e.preventDefault(); const n = i + d; if (n < 0) input.current?.focus(); else b[Math.min(n, b.length - 1)]?.focus(); } };
  return <Sheet cls="cmd" title="Add or find" onClose={closeSheet}>{!ready ? <Loading rows={2} /> : <div onKeyDown={keys}>
    <div class="found" ref={list}>{row?.kind === 'expense' && row.amount ? <div class="best"><span><strong>{rupees(row.amount)}</strong><small>{[row.title, row.account ? `from ${accountName(row.account)}` : 'no account yet', when && when !== 'today' ? when : ''].filter(Boolean).join(', ')}</small></span><button type="button" class="btn main" onClick={add}>{ready1(row) ? 'Save' : 'Check'}</button></div> : null}
      {text ? opts.map((o, n) => Row(o, n === 0 && row?.kind !== 'expense')) : <><Acts close={close} />{again.length > 0 && <><h3>Again</h3>{again.map(o => Row(o))}</>}<h3>Go to</h3>{PAGES.filter(([p]) => ['calendar', 'habits', 'dump', 'mind/goals'].includes(p)).map(([p, n, i, k]) => Row({ key: p, icon: i, title: n, sub: k, run: () => close(() => go(p)) }))}</>}</div>
    <form class="askbox" onSubmit={e => { e.preventDefault(); if (row?.kind === 'expense') add(); else opts[0]?.run(); }}><input ref={input} class="in" aria-label="Type an expense, a task or a page" placeholder="coffee 150, or call mum 5pm" value={q} maxLength={200} enterKeyHint="go" autocomplete="off" onInput={e => { setGone(''); setQ(e.currentTarget.value); }} />
      {gone && <span class="gone" aria-hidden="true" key={gone}>{gone}</span>}{q && <IconButton label="Clear" icon="x" onClick={() => { setGone(q); setQ(''); input.current?.focus(); }} />}</form></div>}</Sheet>;
}
