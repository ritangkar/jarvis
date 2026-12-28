// Add or find: one sheet for everything. Type an expense, a task or a page. Rules only; what is typed never enters an address.
import { useEffect, useRef, useState } from 'preact/hooks';
import { IconButton, Loading, Sheet, Tile } from '../../design/ui';
import type { IconName } from '../../design/icon';
import { finding, quick, RAIL, RAIL_END } from '../../app/shell';
import { store, today } from '../../app/boot';
import { go } from '../../app/router';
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
const PAGES: [string, string, IconName, string][] = [...RAIL.map(([p, t, i, k]): [string, string, IconName, string] => [p, t, i, `G ${k}`]), ...RAIL_END.map(([p, t, i]): [string, string, IconName, string] => [p, t, i, '']),
  ...([['money/list', 'Transactions', 'receipt-indian-rupee'], ['money/budgets', 'Budgets', 'wallet'], ['money/bills', 'Bills', 'receipt-indian-rupee'], ['money/forecast', 'Forecast', 'chart-line'], ['money/people', 'Lent and borrowed', 'user'], ['money/accounts', 'Accounts', 'landmark'], ['money/import', 'Import a statement', 'download'], ['body/food', 'Food', 'utensils'], ['body/workout', 'Workout', 'dumbbell'], ['body/trends', 'Trends', 'chart-line'], ['body/medical/medicines', 'Medical', 'stethoscope'], ['mind/goals', 'Goals', 'target'], ['mind/notes', 'Notes', 'file-text'], ['mind/journal', 'Journal', 'book-open'], ['mind/reviews', 'Reviews', 'chart-line'], ['views/letter', 'Weekly letter', 'file-text'], ['lists', 'Lists', 'list-checks'], ['backlog', 'Backlog', 'list-checks'], ['dump', 'Brain dump', 'pen-line'], ['profile/emergency', 'Emergency', 'heart-pulse'], ['profile/documents', 'Documents', 'file-text'], ['backup', 'Backup', 'download'], ['bin', 'Bin', 'trash-2'], ['capabilities', 'Capabilities', 'shield-check']] as [string, string, IconName][]).map(([p, t, i]): [string, string, IconName, string] => [p, t, i, ''])];

export const openCommand = (): void => { finding.value = true; openSheet(() => <Command />); };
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
      {text ? opts.map((o, n) => Row(o, n === 0 && row?.kind !== 'expense')) : <><div class="quick" role="group" aria-label="Quick log">{quick.value.filter(a => a.shown !== false).map(a => <button type="button" key={a.key} onClick={() => { closeSheet(); a.run(); }}><Tile icon={a.icon} />{a.label}</button>)}</div>
        {again.length > 0 && <><h3>Again</h3>{again.map(o => Row(o))}</>}<h3>Go to</h3>{PAGES.filter(([p]) => ['calendar', 'habits', 'dump', 'mind/goals'].includes(p)).map(([p, n, i, k]) => Row({ key: p, icon: i, title: n, sub: k, run: () => close(() => go(p)) }))}</>}</div>
    <form class="askbox" onSubmit={e => { e.preventDefault(); if (row?.kind === 'expense') add(); else opts[0]?.run(); }}><input ref={input} class="in" aria-label="Type an expense, a task or a page" placeholder="coffee 150, or call mum 5pm" value={q} maxLength={200} enterKeyHint="go" autocomplete="off" onInput={e => { setGone(''); setQ(e.currentTarget.value); }} />
      {gone && <span class="gone" aria-hidden="true" key={gone}>{gone}</span>}{q && <IconButton label="Clear" icon="x" onClick={() => { setGone(q); setQ(''); input.current?.focus(); }} />}</form></div>}</Sheet>;
}
