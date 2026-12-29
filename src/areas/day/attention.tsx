// What asks for something: late bills in place, the rest as one quiet line each (5.0, 2.4). The sheet shows everything, with snooze and dismiss.
import { useState } from 'preact/hooks';
import { Button, Item, PromptRow, Sheet, ShowMore, type MenuRow } from '../../design/ui';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateMid, plural, sentence } from '../../rules/format';
import { billLine } from '../../rules/home';
import { leftovers } from '../../rules/plan';
import { dismiss, snooze, visiblePrompts } from '../../rules/prompts';
import { closeSheet, openSheet } from '../shared/sheets';
import { dayOf } from '../shared/day';
import { setSettings, settings } from '../shared/settings';
import { BillGroups } from '../money/due';
import { accounts, view } from '../money/service';
import { LeftoverRows } from './planning';
import { planData } from './service';
import { morePrompts, type HomePrompt } from './prompts';

/** Lines that are never folded into a count. */
const OWN = /^(sync|income):/;
const gather = (day: string) => {
  const list = attention(day), v = accounts().length ? view(day) : null, short = v?.safe.state === 'short' ? v.safe : null, own = list.filter(p => OWN.test(p.key)), dues = list.filter(p => p.due), rest = list.filter(p => !p.due && !OWN.test(p.key)), b = billLine(dues.map(p => p.due!), day);
  const held = new Set(v?.rows.filter(r => r.group === 'bills' || r.group === 'loans').map(r => `${r.id}:${r.due}`)), aside = Boolean(v && !short && ['ok', 'over'].includes(v.safe.state)) && b.soon.every(d => held.has(`${d.id}:${d.due}`)); return { short, own, dues, rest, b, aside };
};
/** What can't wait stands above the habits: a sync problem, income to confirm, a shortfall, and bills that are due today or late. */
export function UrgentLines({ day }: { day: string }) {
  const { short, own, dues, b } = gather(day); if (!own.length && !short && !b.now.length) return null;
  return <section class="hstack" aria-label="Needs attention now">
    {(own.length > 0 || short) && <div class="hcard tight">{own.map(p => <PromptRow key={p.key} icon={p.icon} text={p.text} action={p.action} later={laterOf(p, day)} />)}{/* The sentence at the top has said the amount. */ short && <Item href={href('money/sum')} icon="triangle-alert" title="See how the shortfall adds up" />}</div>}
    {b.now.length > 0 && <div class="hcard"><BillGroups list={b.now} max={b.now.length} later={d => laterOf(dues.find(p => p.due!.id === d.id && p.due!.due === d.due)!, day)} /></div>}</section>;
}
export function AttentionLines({ day }: { day: string }) {
  const { short, own, dues, rest, b, aside } = gather(day), above = own.length + dues.length + (short ? 1 : 0) > 0; if (!b.soon.length && !rest.length) return null;
  return <section class="hstack" aria-label="Needs attention">
    {b.soon.length > 0 && <button type="button" class="hcard hline" aria-haspopup="dialog" onClick={() => openAll(day)}><Item icon="receipt-text" title={<b>{sentence(b.text)}</b>} detail={`${b.amount}${aside ? ', set aside already' : ''}`} cue="none" /></button>}
    {rest.length > 0 && <button type="button" class="hcard hline" aria-haspopup="dialog" onClick={() => openAll(day)}><Item icon="bell" title={<b>{`${plural(rest.length, `${above ? 'more ' : ''}thing needs`, `${above ? 'more ' : ''}things need`)} attention`}</b>} detail={rest.length === 1 ? rest[0]!.text : undefined} cue="none" /></button>}
  </section>;
}
const answer = (f: (p: NonNullable<ReturnType<typeof settings>['prompts']>) => NonNullable<ReturnType<typeof settings>['prompts']>): void => void setSettings(s => ({ ...s, prompts: f(s.prompts ?? {}) }));
export function attention(day: string): HomePrompt[] {
  const left = dayOf(day).planned ? leftovers(day, planData()) : [], own: HomePrompt[] = [...(store.attention.value ? [{ key: `sync:${day}`, order: 1, icon: 'triangle-alert' as const, text: `${plural(store.attention.value, 'entry', 'entries')} could not be sent.`, action: <a class="btn small" href={href('sync')}>Have a look</a> }] : []),
    ...(left.length ? [{ key: `left:${day}`, order: 2, icon: 'circle-check' as const, text: left.length === 1 ? `${left[0]!.title} is left over from ${dateMid(left[0]!.day!)}.` : `${plural(left.length, 'task')} are left over from before.`, action: <Button small onClick={openLeft}>Sort {left.length === 1 ? 'it' : 'them'}</Button> }] : [])];
  return visiblePrompts([...own, ...morePrompts(day)], settings().prompts ?? {}, day);
}
const openLeft = (): void => openSheet(() => { const l = leftovers(today.value, planData()); return <Sheet title="Left over" onClose={closeSheet} footer={<Button kind="main" onClick={closeSheet}>Done</Button>}>{l.length ? <LeftoverRows list={l} /> : <p class="muted">Nothing is left over any more.</p>}</Sheet>; });
const LATER: [string, number][] = [['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]];
const laterOf = (p: HomePrompt, day: string): MenuRow[] => [...LATER.map(([label, n]) => ({ label: `Later: ${label.toLowerCase()}`, onClick: () => answer(s => snooze(s, p.key, n, day, Date.now())) })), { label: "Don't show again", onClick: () => answer(s => dismiss(s, p.key, Date.now())) }];
/** Bills stand together under their day; everything else is one line with its one action. The sheet behind the lines on home shows them whole. */
export function AttentionRows({ list, day, whole }: { list: HomePrompt[]; day: string; whole?: boolean }) {
  const [all, setAll] = useState(false), open = all || whole || list.length <= 6, early = list.filter(p => !p.due && p.order <= 3), dues = list.filter(p => p.due), rest = list.filter(p => !p.due && p.order > 3), bills = open ? dues.length : Math.min(dues.length, 4), others = open ? rest.length : Math.min(rest.length, Math.max(1, 5 - early.length - bills)), hidden = dues.length - bills + rest.length - others;
  const row = (p: HomePrompt) => <PromptRow key={p.key} icon={p.icon} text={p.text} action={p.action} later={laterOf(p, day)} />;
  return <>{early.map(row)}{dues.length > 0 && <BillGroups list={dues.map(p => p.due!)} max={bills} later={d => laterOf(dues.find(p => p.due!.id === d.id && p.due!.due === d.due)!, day)} />}{rest.slice(0, others).map(row)}{(hidden > 0 || all) && !whole && <ShowMore n={hidden} open={all} onToggle={() => setAll(!all)} />}</>;
}
export const openAll = (day: string): void => openSheet(() => { const l = attention(day); return <Sheet title={l.length ? `Needs attention, ${l.length}` : 'Needs attention'} onClose={closeSheet}>{l.length ? <div><AttentionRows list={l} day={day} whole /></div> : <p class="muted">Nothing needs you right now. Bills, dates, papers and what the rules notice show here.</p>}<a class="link" href={href('insights/rules')}>Choose what shows here</a></Sheet>; });
