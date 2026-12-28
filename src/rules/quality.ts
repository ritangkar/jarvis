// Looks for records that don't fit together. It only points things out; nothing is ever changed here.
import type { DataOf, RecType } from '../data/schema.gen';
import { diffDays, isDate } from './dates';

export interface QRec { id: string; type: RecType; day: string | null; createdAt: number; data: DataOf[RecType] }
export interface Issue { id: string; kind: string; rec: { type: RecType; id: string }; other?: string; text: string; fix: string; /** A safe one-press correction the screen can offer. */ can?: { drop: string } }
export const ISSUES: Record<string, string> = { twin: 'Possible doubles', broken: 'Broken links', dates: 'Dates that don\'t fit', category: 'Missing categories', repeat: 'Repeats that don\'t fit', lonely: 'Documents without a file or link', missing: 'Missing details' };
/** Fields that point at another record, by name. */
export const LINKS: Record<string, RecType> = { goalId: 'goal', account: 'account', from: 'account', to: 'account', card: 'account', billId: 'bill', debtId: 'debt', assetId: 'asset', refundOf: 'txn', txnId: 'txn', projectId: 'project', tripId: 'trip', itemId: 'item', contactId: 'contact', visitId: 'visit', appointmentId: 'appointment', periodId: 'reviewPeriod', targetId: 'workTarget', noteId: 'note', pathId: 'path', skillId: 'skill', imageId: 'image', routineId: 'routine' };
const goalOf = (type: RecType): RecType => (['txn', 'allocation', 'purchase'].includes(type) ? 'savingsGoal' : 'goal');
const PAIRS: [string, string, string][] = [['start', 'end', 'The end is before the start'], ['date', 'endDate', 'The end is before the start'], ['issued', 'expiry', 'It expires before it was issued'], ['bought', 'warrantyTo', 'The warranty ends before it was bought'], ['warrantyFrom', 'warrantyTo', 'The warranty ends before it begins'], ['start', 'finished', 'Finished before it was started'], ['start', 'deadline', 'The deadline is before the start'], ['start', 'refillOn', 'The refill is before the start']];
const NAME: Partial<Record<RecType, string>> = { contact: 'name', document: 'name', medicine: 'name', account: 'name', bill: 'name', item: 'name', book: 'title', project: 'title', goal: 'title', skill: 'name', habit: 'name', allergy: 'name', stock: 'name', importantDate: 'name', trip: 'name' };
export function check(all: QRec[], today: string, builtIn: ReadonlySet<string>): Issue[] {
  const out: Issue[] = [], byId = new Map(all.map(r => [r.id, r])), D = (r: QRec): Record<string, unknown> => r.data as unknown as Record<string, unknown>, say = (kind: string, r: QRec, key: string, text: string, fix: string, x: Partial<Issue> = {}): void => { out.push({ id: `${kind}:${r.id}:${key}`, kind, rec: { type: r.type, id: r.id }, text, fix, ...x }); };
  const seen = new Map<string, QRec>();
  for (const r of [...all].sort((a, b) => a.createdAt - b.createdAt)) {
    const d = D(r), f = NAME[r.type];
    if (f && !d.archived) { const n = String(d[f] ?? '').trim().toLowerCase(), k = `${r.type}|${n}|${r.type === 'importantDate' ? d.monthDay : r.type === 'trip' ? d.start : r.type === 'document' ? `${d.kind ?? ''}${d.expiry ?? ''}${d.fy ?? ''}${d.issued ?? ''}` : r.type === 'medicine' ? d.start : r.type === 'stock' ? `${d.expiry ?? ''}${d.place ?? ''}` : ''}`, old = seen.get(k); if (n && old) say('twin', r, old.id, 'Another record has the same name', 'Open both. Keep one, or give them different names.', { other: old.id }); else if (n) seen.set(k, r); }
    for (const [key, v] of Object.entries(d)) {
      const t = key === 'goalId' ? goalOf(r.type) : LINKS[key]; if (!t || typeof v !== 'string' || !v || builtIn.has(v) || (r.type === 'foodTarget' && key === 'from')) continue;
      if (!byId.has(v) && !(r.type === 'txn' && ['billId', 'debtId', 'assetId', 'goalId'].includes(key))) say('broken', r, key, `It points at a ${words(t)} that is not here any more`, 'Take the link away, or restore the other record from the bin.', ['goalId', 'projectId', 'tripId', 'itemId', 'contactId', 'visitId', 'appointmentId', 'periodId', 'targetId', 'noteId', 'pathId', 'skillId'].includes(key) && !(r.type === 'allocation' || r.type === 'tripItem') ? { can: { drop: key } } : {});
    }
    for (const [a, b, text] of PAIRS) if (isDate(d[a]) && isDate(d[b]) && (d[b] as string) < (d[a] as string)) say('dates', r, `${a}-${b}`, text, 'Open it and correct one of the dates.');
    if (r.type === 'txn' && d.kind === 'expense' && (!d.category || (!byId.has(d.category as string) && !builtIn.has(d.category as string)))) say('category', r, 'category', 'This expense has no category', 'Open it and choose one, or set it for many under Transactions.');
    if (r.type === 'bill' && !d.archived) { const rule = d.rule as { freq: string; dayOfMonth?: number }; if (rule.freq !== 'weekly' && rule.freq !== 'daily' && rule.dayOfMonth && isDate(d.start) && rule.dayOfMonth !== +d.start.slice(8) && rule.dayOfMonth <= 28 && +d.start.slice(8) <= 28) say('repeat', r, 'day', 'Its first day and its day of the month differ', 'Open it and check the day it is due.'); if (isDate(d.end) && diffDays(d.end, today) > 60) say('repeat', r, 'ended', 'It ended some time ago', 'Archive it, if it is over.'); }
    if (r.type === 'taskSeries' && (d.rule as { freq: string; days?: number[] }).freq === 'weekly' && !(d.rule as { days?: number[] }).days?.length) say('repeat', r, 'days', 'It repeats weekly but has no weekday', 'Open it and choose the days.');
    if (r.type === 'document' && !d.archived && !(d.links as unknown[] | undefined)?.length && !(d.files as unknown[] | undefined)?.length) say('lonely', r, 'file', 'It has no copy and no link', 'Add a link to where it is, or a small copy.');
    if (r.type === 'account' && d.type === 'card' && !d.dueDay && !d.archived) say('missing', r, 'dueDay', 'This card has no payment day, so the forecast leaves it out', 'Open the account and add the day.');
    if (r.type === 'savingsGoal' && d.status !== 'done' && !d.date) say('missing', r, 'date', 'This savings goal has no date, so Jarvis can\'t say whether it is on time', 'Add a date, or leave it open on purpose.');
  }
  return out;
}
const words = (t: RecType): string => t.replace(/([A-Z])/g, ' $1').toLowerCase();
