// Prompts from the areas, numbered as in 14-Rules, section 12. Each later part adds its own here.
import type { VNode } from 'preact';
import type { IconName } from '../../design/icon';
import { Button } from '../../design/ui';
import type { Prompt } from '../../rules/prompts';
import { addDays, FIRST_DAY, weekStart } from '../../rules/dates';
import { dateMid, dateMonth, rupees } from '../../rules/format';
import { emisToBill, unpaidBills } from '../../rules/book';
import { openEmi, openIncomeDue, openPay } from '../money/forms';
import { store } from '../../app/boot';
import { dayOf } from '../shared/day';
import { hasCheckin, openCheckin } from '../body/checkin';
import { accounts, book, checkDue, view } from '../money/service';
export interface HomePrompt extends Prompt { icon: IconName; text: string; action: VNode }
function money(day: string): HomePrompt[] {
  if (!accounts().length) return []; const b = book(), v = view(day), out: HomePrompt[] = [];
  for (const d of unpaidBills(b, addDays(day, 3))) { const late = d.due < day; out.push({ key: `bill:${d.id}:${d.due}:${late ? 'late' : 'soon'}`, order: late ? 2 : 4, date: d.due, icon: 'receipt-indian-rupee', text: late ? `${d.name} was due on ${dateMonth(d.due)}. ${rupees(d.amount)}.` : `${d.name} is due ${d.due === day ? 'today' : `on ${dateMid(d.due)}`}. ${rupees(d.amount)}.`, action: <Button small kind="main" onClick={() => openPay(d)}>Mark paid</Button> }); }
  if (v.safe.state === 'incomeDue') out.push({ key: `income:${v.next}`, order: 3, icon: 'banknote', text: 'Has your income arrived?', action: <Button small kind="main" onClick={openIncomeDue}>Answer</Button> });
  for (const e of emisToBill(b, day)) out.push({ key: `emi:${e.id}:${e.due}`, order: 5, date: e.due, icon: 'credit-card', text: `Was the EMI for ${e.name} billed on ${dateMid(e.due)}?`, action: <Button small kind="main" onClick={() => openEmi(e)}>Yes, billed</Button> });
  if (checkDue(day)) out.push({ key: `check:${weekStart(day)}`, order: 6, icon: 'scale', text: 'Time to compare your balances with the real ones.', action: <a class="btn small main" href="#/money/check">Check balances</a> });
  return out;
}
/** Only for someone who checks in at all, and only about yesterday. */
function body(day: string): HomePrompt[] { const y = addDays(day, -1); return y >= FIRST_DAY && !hasCheckin(dayOf(y)) && store.all('day').some(d => d.day! < y && d.day! >= addDays(day, -14) && hasCheckin(d.data)) ? [{ key: `checkin:${y}`, order: 11, icon: 'moon', text: "Yesterday's check-in is still open.", action: <Button small kind="main" onClick={() => openCheckin(y)}>Fill it in</Button> }] : []; }
export const morePrompts = (day: string): HomePrompt[] => [...money(day), ...body(day)];
