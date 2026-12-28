// Reads typed lines: amounts in Indian formats, dates, times and the brain dump (FR-MON-03, FR-DAY-13). No AI, only rules.
import { addDays, lastDay, monthDay, weekday } from './dates';

// ---------- text: amounts ----------
const MULT: Record<string, number> = { k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 };
const NUM = '(\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d+)?)';
const toPaise = (n: string, mult?: string): number => Math.round(parseFloat(n.replace(/,/g, '')) * (mult ? MULT[mult.toLowerCase()]! : 1) * 100);
export interface Found { paise: number; strong: boolean; rest: string }
export function findAmount(text: string): Found | null {
  const mult = '(?:\\s*(k|thousand|lakhs?|lac|l|crores?|cr))?';
  const tries = [
    new RegExp(`(?:₹|\\brs\\.?|\\binr)\\s*${NUM}${mult}(?![\\w])(?:/-)?`, 'i'),
    new RegExp(`(?<![\\w.,])${NUM}${mult}\\s*(?:rupees|rs\\.?|/-)(?!\\w)`, 'i'),
    new RegExp(`(?<![\\w.,])${NUM}\\s*(k|thousand|lakhs?|lac|l|crores?|cr)(?!\\w)`, 'i'),
  ];
  for (const r of tries) { const m = r.exec(text); if (m) return { paise: toPaise(m[1]!, m[2]), strong: true, rest: cut(text, m) }; }
  const plain = [...text.matchAll(new RegExp(`(?<![\\w.,:/-])${NUM}(?![\\w:/-]|\\.\\d)`, 'g'))]; // '7up', '2kg', '12/1', '4:30' do not count
  if (!plain.length) return null;
  const m = plain[plain.length - 1]!;
  return { paise: toPaise(m[1]!), strong: false, rest: cut(text, m) };
}
const cut = (t: string, m: RegExpExecArray): string => (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();

export interface ParsedExpense { note: string; amount: number | null; date: string }
export function parseExpense(text: string, today: string): ParsedExpense {
  let t = text.trim(), date = today;
  t = t.replace(/\b(today|yesterday)\b/i, w => { if (/yes/i.test(w)) date = addDays(today, -1); return ''; });
  const a = findAmount(t);
  if (!a || a.paise <= 0) return { note: t.replace(/\s+/g, ' ').trim(), amount: null, date };
  return { note: a.rest, amount: a.paise, date };
}

// ---------- text: dates and times ----------
const WD = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MO = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export interface When { title: string; date: string | null; time: string | null; askAmPm: string | null }
export function parseWhen(text: string, today: string): When {
  let t = ` ${text} `, date: string | null = null, time: string | null = null, ask: string | null = null;
  const eat = (re: RegExp, fn: (m: RegExpExecArray) => unknown): boolean => { const m = re.exec(t); if (!m || fn(m) === false) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return true; };
  const y = +today.slice(0, 4);
  const future = (d: number, m: number, yr: number): unknown => {
    if (m < 1 || m > 12 || d < 1 || d > lastDay(yr || y, m)) return false;
    let s = monthDay(yr || y, m, d); if (!yr && s < today) s = monthDay(y + 1, m, d); date = s; return true;
  };
  eat(/\b(today|tonight|tomorrow|tmrw|day after tomorrow)\b/i, m => { const w = m[1]!.toLowerCase(); date = addDays(today, w.startsWith('day') ? 2 : w[2] === 'd' || w.startsWith('toni') ? 0 : 1); })
  || eat(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/, m => future(+m[1]!, +m[2]!, m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 0)) // day first
  || eat(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i, m => future(+m[1]!, MO.indexOf(m[2]!.toLowerCase()) + 1, 0))
  || eat(/\b(?:next\s+|on\s+)?(mon|tue|wed|thu|fri|sat|sun)(?:day|s|sday|nesday|r|rs|rsday|urday)?\b/i, m => {
    const n = (WD.indexOf(m[1]!.toLowerCase()) - weekday(today) + 7) % 7 || 7; date = addDays(today, n); }); // the coming one, never today
  const hm = (h: number, mi: number): string => `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  eat(/\b(?:at\s+|by\s+|@\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/i, m => {
    const h = +m[1]!, mi = +(m[2] || 0); if (h < 1 || h > 12 || mi > 59) return false;
    time = hm(h % 12 + (/pm/i.test(m[3]!) ? 12 : 0), mi); })
  || eat(/\b(?:at\s+|by\s+|@\s*)?([01]?\d|2[0-3]):([0-5]\d)\b/i, m => { const h = +m[1]!; if (h === 0 || h > 12 || m[1]!.length === 2 && m[1]![0] === '0') time = hm(h, +m[2]!); else ask = hm(h, +m[2]!); })
  || eat(/\b(noon|midday)\b/i, () => { time = '12:00'; })
  || eat(date ? /\b(?:at\s+|by\s+|@\s*)?(\d{1,2})(?!\w)/i : /\b(?:at|by|@)\s*(\d{1,2})(?!\w)/i, m => {
    const h = +m[1]!; if (h > 23) return false; if (h === 0 || h > 12) time = hm(h, 0); else ask = hm(h, 0); return true; });
  if ((time || ask) && !date) date = today;
  const title = t.replace(/\s+/g, ' ').replace(/\s+(on|at|by)$/i, '').trim();
  return { title, date, time, askAmPm: ask }; // askAmPm: the user must tap am or pm before approving (D-104)
}

// ---------- brain dump (FR-DAY-13) ----------
const VERBS = /^(call|buy|pay|send|email|mail|book|fix|clean|get|pick|write|read|finish|prepare|check|ask|reply|renew|order|return|review|plan|submit|update|visit|wash|cook|remind|schedule|meet|message|text|start|complete|file|apply|collect|drop|print|make|do|go|take|find|follow|cancel|register|practise|practice|study|learn)\b/i;
const APPT = /\b(dentist|doctor|dr|appointment|meeting|interview|haircut|checkup|check-up|flight|train|call with|lunch with|dinner with)\b/i;
export type Sorted =
  | { kind: 'note'; text: string }
  | ({ kind: 'expense' } & ParsedExpense)
  | ({ kind: 'task' | 'appointment' } & When);
export function sortLine(line: string, today: string, knownSpend: (note: string) => boolean = () => false): Sorted | null {
  const text = line.trim(); if (!text) return null;
  if (/^note\s*:/i.test(text)) return { kind: 'note', text: text.replace(/^note\s*:\s*/i, '') };
  const w = parseWhen(text, today), a = findAmount(text);
  const timed = w.time || w.askAmPm;
  const future = w.date && w.date > today;
  if (a && !timed && !future && !VERBS.test(text) && (a.strong || knownSpend(a.rest))) return { kind: 'expense', ...parseExpense(text, today) };
  if (w.date) return { kind: APPT.test(w.title) && timed ? 'appointment' : 'task', ...w };
  if (VERBS.test(text)) return { kind: 'task', title: text, date: null, time: null, askAmPm: null };
  return { kind: 'note', text };
}
