// Prompts from the areas, numbered as in 14-Rules, section 12. Each later part adds its own here.
import type { VNode } from 'preact';
import type { IconName } from '../../design/icon';
import { Button } from '../../design/ui';
import type { Prompt } from '../../rules/prompts';
import { addDays, FIRST_DAY, weekStart } from '../../rules/dates';
import { dateMid, dateMonth, dateYear, joinAnd, plural, rupees } from '../../rules/format';
import { dateSoon, expiryStep } from '../../rules/mind';
import { rulesOf } from '../../rules/insight';
import { letterDue, letterOf } from '../views/letter';
import { backupDue } from '../system/backup-due';
import { settings } from '../shared/settings';
import { emisToBill, type DueItem } from '../../rules/book';
import { openEmi, openIncomeDue, openPay } from '../money/forms';
import { store } from '../../app/boot';
import { dayOf } from '../shared/day';
import { hasCheckin, openCheckin } from '../body/checkin';
import { accounts, book, checkDue, duesUntil, view } from '../money/service';
export interface HomePrompt extends Prompt { icon: IconName; text: string; action: VNode; /** Shown grouped by its day, as a row that can be ticked. */ due?: DueItem }
/** How early a bill shows is a rule the owner can change (Insights, Rules). Switched off, only late ones show. */
export function billDays(): number { const r = store.find('rule', 'rule_std_bill-soon'); return !r || r.deletedAt !== null ? 7 : r.data.on ? r.data.with?.days ?? 7 : -1; }
/** What a rule noticed and should be on Today. Bills and papers have their own cards already. */
function noticed(day: string): HomePrompt[] {
  const acts = new Map(rulesOf(store.all('rule')).map(r => [r.id, r]));
  return store.all('finding').filter(f => { const r = acts.get(f.data.rule); if (f.data.state !== 'new' || !r?.on || r.act !== 'today' || r.template.id === 'bill-soon' || f.data.at < Date.now() - 14 * 864e5) return false; const d = f.data.refs?.find(x => x.type === 'document'); return !(r.template.id === 'expiry' && d && expiryStep(store.find('document', d.id)?.data.expiry, day)); })
    .slice(0, 6).map(f => ({ key: `finding:${f.id}`, order: 8, icon: 'lightbulb' as IconName, text: `${f.data.title}. ${f.data.detail ?? ''}`.trim(), action: <a class="btn small" href="#/insights">Look</a> }));
}
function money(day: string): HomePrompt[] {
  if (!accounts().length) return []; const b = book(), v = view(day), out: HomePrompt[] = [];
  for (const d of duesUntil(addDays(day, billDays()))) { const late = d.due < day; out.push({ key: `bill:${d.id}:${d.due}:${late ? 'late' : 'soon'}`, order: late ? 2 : 4, date: d.due, icon: 'receipt-indian-rupee', due: d, text: late ? `${d.name} was due on ${dateMonth(d.due)}. ${rupees(d.amount)}.` : `${d.name} is due ${d.due === day ? 'today' : `on ${dateMid(d.due)}`}. ${rupees(d.amount)}.`, action: <Button small onClick={() => openPay(d)}>Mark paid</Button> }); }
  if (v.safe.state === 'incomeDue') out.push({ key: `income:${v.next}`, order: 3, icon: 'banknote', text: 'Has your income arrived?', action: <Button small onClick={openIncomeDue}>Answer</Button> });
  for (const e of emisToBill(b, day)) out.push({ key: `emi:${e.id}:${e.due}`, order: 5, date: e.due, icon: 'credit-card', text: `Was the EMI for ${e.name} billed on ${dateMid(e.due)}?`, action: <Button small onClick={() => openEmi(e)}>Yes, billed</Button> });
  if (checkDue(day)) out.push({ key: `check:${weekStart(day)}`, order: 6, icon: 'scale', text: 'Time to compare your balances with the real ones.', action: <a class="btn small" href="#/money/check">Check balances</a> });
  return out;
}
/** Only for someone who checks in at all, and only about yesterday. */
function body(day: string): HomePrompt[] { const y = addDays(day, -1); return y >= FIRST_DAY && !hasCheckin(dayOf(y)) && store.all('day').some(d => d.day! < y && d.day! >= addDays(day, -14) && hasCheckin(d.data)) ? [{ key: `checkin:${y}`, order: 11, icon: 'moon', text: "Yesterday's check-in is still open.", action: <Button small onClick={() => openCheckin(y)}>Fill it in</Button> }] : []; }
function profile(day: string): HomePrompt[] {
  const out: HomePrompt[] = [], open = (h: string, t = 'Open') => <a class="btn small" href={h}>{t}</a>;
  for (const d of [...store.all('document').filter(x => !x.data.archived).map(x => ({ id: x.id, name: x.data.name, expiry: x.data.expiry, to: '#/profile/documents' })), ...store.all('learning').filter(x => x.data.kind === 'certificate').map(x => ({ id: x.id, name: x.data.name, expiry: x.data.expiry, to: '#/work/skills' }))]) { const s = expiryStep(d.expiry, day); if (s) out.push({ key: `expiry:${d.id}:${d.expiry}:${s.step}`, order: 8, date: d.expiry, icon: 'id-card', text: s.step === 'expired' ? `${d.name} expired on ${dateYear(d.expiry!)}.` : `${d.name} expires ${s.days === 0 ? 'today' : `in ${plural(s.days, 'day')}`}.`, action: open(d.to) }); }
  for (const d of store.all('importantDate')) { const s = dateSoon(d.data, day); if (s) out.push({ key: `date:${d.id}:${s.on}`, order: 9, date: s.on, icon: d.data.kind === 'birthday' ? 'cake' : 'gift', text: `${d.data.name}${d.data.kind === 'birthday' ? "'s birthday" : ''} is ${s.days === 0 ? 'today' : s.days === 1 ? 'tomorrow' : `on ${dateMid(s.on)}`}.`, action: open('#/profile/dates') }); }
  for (const v of store.all('visit')) { const f = v.data.followUp, a = store.find('appointment', v.data.appointmentId); if (f && f >= day && f <= addDays(day, 7) && !(a && a.deletedAt === null)) out.push({ key: `followup:${v.id}:${f}`, order: 10, date: f, icon: 'stethoscope', text: `Follow-up with ${v.data.doctor || v.data.reason} is on ${dateMid(f)}.`, action: open('#/body/medical/visits') }); }
  return out;
}
function letter(day: string): HomePrompt[] { const w = letterDue(day); return w && !letterOf(w) ? [{ key: `letter:${w}`, order: 12, icon: 'mail', text: "Last week's letter is ready.", action: <a class="btn small" href="#/views/letter">Read it</a> }] : []; }
function backup(day: string): HomePrompt[] { const b = backupDue(day); return b ? [{ key: `backup:${b.last ?? 'first'}:${b.round}`, order: 7, icon: 'download', text: b.last ? `The last backup was on ${dateYear(b.last)}.` : 'There is no backup yet.', action: <a class="btn small" href="#/backup">Back up now</a> }] : []; }
/** What is still missing after the first steps, one line, gone when dismissed. */
function setup(): HomePrompt[] {
  if (settings().setupDone) return []; const acc = accounts().length > 0, left: [string, string][] = [...(!acc ? [['an account', '#/money/accounts']] : !store.all('incomePlan').length ? [['your income date', '#/money/accounts']] : !store.all('bill').length ? [['your bills', '#/money/bills']] : []), ...(!store.all('habit').length ? [['a habit', '#/habits']] : []), ...(!settings().topGoalId ? [['a top goal', '#/mind/goals']] : [])] as [string, string][]; const some = acc || store.all('task').length + store.all('habit').length > 0;
  return some && left.length ? [{ key: `setup:${left.map(l => l[0]).join()}`, order: 13, icon: 'list-checks', text: `Still to set up: ${joinAnd(left.map(l => l[0]))}.`, action: <a class="btn small" href={left[0]![1]}>Open</a> }] : [];
}
export const morePrompts = (day: string): HomePrompt[] => [...money(day), ...noticed(day), ...body(day), ...profile(day), ...letter(day), ...backup(day), ...setup()];
