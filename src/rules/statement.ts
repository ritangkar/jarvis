// A bank statement the user downloaded, read as text on this device (CSV). Every line is only a suggestion until it is ticked.
import type { Entry } from './book';
import { addDays, diffDays, FIRST_DAY, isDate } from './dates';

/** Splits CSV with quotes. The separator is the one that appears most often outside quotes. */
export function readCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ''), bare = t.replace(/"[^"]*"/g, ''), sep = [',', ';', '\t', '|'].map(s => [s, bare.split(s).length] as const).sort((a, b) => b[1] - a[1])[0]![0], rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]!; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell.trim()); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell.trim()); rows.push(row); row = []; cell = ''; } else cell += c; }
  row.push(cell.trim()); rows.push(row); return rows.filter(r => r.some(Boolean));
}
/** Column numbers; -1 = there is none. Either out and in, or one amount with its sign or a Dr/Cr column. */
export interface Columns { date: number; text: number; out: number; in: number; amount: number; mark: number }
const HEAD: Record<keyof Columns, RegExp> = { date: /^(txn|tran(saction)?|value|posting|post)?\.?\s*date/i, text: /narration|description|particulars|details|remarks|payee/i, out: /withdraw|debit(?!.*credit)|paid out|\bdr\b(?!.*cr)/i, in: /deposit|credit(?!.*debit)|paid in|\bcr\b(?!.*dr)/i, amount: /^(transaction\s*)?amount|^amt/i, mark: /dr\s*[/|.]?\s*cr|cr\s*[/|.]?\s*dr|^type$|debit\s*\/\s*credit/i };
export function findColumns(rows: string[][]): { head: number; cols: Columns } | null {
  for (let r = 0; r < Math.min(rows.length, 40); r++) { const h = rows[r]!, at = (k: keyof Columns, not: number[] = []): number => h.findIndex((c, i) => !not.includes(i) && HEAD[k].test(c)), date = at('date'); if (date < 0) continue; const mark = at('mark'), out = at('out', [mark]), inn = at('in', [mark]), amount = at('amount', [mark, out, inn]), text = at('text', [date, mark]); if ((out >= 0 && inn >= 0) || amount >= 0) return { head: r, cols: { date, text, out: out >= 0 && inn >= 0 ? out : -1, in: out >= 0 && inn >= 0 ? inn : -1, amount: out >= 0 && inn >= 0 ? -1 : amount, mark: out >= 0 && inn >= 0 ? -1 : mark } }; }
  return null;
}
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], pad = (n: number): string => String(n).padStart(2, '0');
/** Day first, as Indian banks write it, unless the file itself shows that the month comes first. */
export function readDate(s: string, monthFirst = false): string | null {
  const t = s.trim(), iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t), num = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/.exec(t), word = /^(\d{1,2})[-/. ]?([a-z]{3})[a-z]*[-/., ]*(\d{4}|\d{2})(?!\d)/i.exec(t), y = (v: string): number => (v.length === 2 ? 2000 + +v : +v);
  const d = iso ? `${iso[1]}-${pad(+iso[2]!)}-${pad(+iso[3]!)}` : num ? `${y(num[3]!)}-${pad(+num[monthFirst ? 1 : 2]!)}-${pad(+num[monthFirst ? 2 : 1]!)}` : word && MON.includes(word[2]!.toLowerCase()) ? `${y(word[3]!)}-${pad(MON.indexOf(word[2]!.toLowerCase()) + 1)}-${pad(+word[1]!)}` : null; return d && isDate(d) ? d : null;
}
/** Paise with a sign; null when there is no number. "Dr", brackets and a minus mean money out. */
export function readAmount(s: string): number | null { const t = s.replace(/₹|rs\.?|inr/gi, '').trim(), m = /\d[\d,]*(?:\.\d+)?|\.\d+/.exec(t); if (!m) return null; const n = Math.round(Number(m[0].replace(/,/g, '')) * 100), out = /^\(.*\)$|^\s*-|-\s*$|\bdr\b/i.test(t); return Number.isFinite(n) ? (out ? -n : n) : null; }
/** Reference and account numbers are cut out: Jarvis has no use for them. */
export function cleanText(s: string): string {
  const words = s.replace(/[/|*_#:;,\-]+/g, ' ').split(/\s+/).filter(w => w && !w.includes('@') && !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(w) && !/\d{5,}/.test(w) && !/^(upi|neft|imps|rtgs|pos|dr|cr|ref|txn|ach|ecom|p2m|p2a|x+\d*)$/i.test(w)); return (words.join(' ') || 'Bank entry').slice(0, 80);
}

export interface Line { key: string; day: string; amount: number; out: boolean; text: string }
export interface Read { lines: Line[]; /** Rows that could not be understood, by their number in the file. */ odd: number[] }
const hash = (s: string): string => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36).padStart(7, '0') + (a >>> 0).toString(36).padStart(7, '0'); };
export function readLines(rows: string[][], head: number, c: Columns, account: string): Read {
  const body = rows.slice(head + 1), monthFirst = body.some(r => { const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d/.exec(r[c.date] ?? ''); return Boolean(m && +m[2]! > 12); }), lines: Line[] = [], odd: number[] = [], seen = new Map<string, number>(), cell = (r: string[], i: number): string => (i >= 0 ? r[i] ?? '' : '');
  body.forEach((r, i) => {
    const day = readDate(cell(r, c.date), monthFirst); let v: number | null = null;
    if (c.out >= 0) { const o = readAmount(cell(r, c.out)), n = readAmount(cell(r, c.in)); v = o ? -Math.abs(o) : n ? Math.abs(n) : null; } else { v = readAmount(cell(r, c.amount)); const m = cell(r, c.mark); if (v !== null && m) v = /^\s*(d|w)/i.test(m) ? -Math.abs(v) : /^\s*c/i.test(m) ? Math.abs(v) : v; }
    if (!day || !v) { if (r.filter(Boolean).length > 2) odd.push(head + 2 + i); return; }
    const raw = cell(r, c.text), k = `${account}|${day}|${v}|${raw.toLowerCase().replace(/\s+/g, ' ')}`, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); lines.push({ key: hash(`${k}|${n}`), day, amount: Math.abs(v), out: v < 0, text: cleanText(raw) });
  });
  return { lines, odd };
}
/** Entries of this account in the days the file covers that no line of the file explains. Each line can stand for one entry only. */
export function unmatched(lines: Line[], mine: Entry[], account: string, from: string, to: string): { only: Entry[]; matched: number } {
  const left = lines.map(l => ({ day: l.day, amount: l.amount, out: l.out, id: importId(l), used: false })), inside = mine.filter(e => e.date >= from && e.date <= to && (e.from === account || e.to === account) && !['adjustment', 'emiBill'].includes(e.kind)).sort((a, b) => a.date.localeCompare(b.date)), only: Entry[] = []; let matched = 0;
  for (const e of inside) { const l = left.find(x => x.id === e.id && !x.used) ?? left.find(x => !x.used && x.amount === e.amount && x.out === (e.from === account) && Math.abs(diffDays(x.day, e.date)) <= 3); if (l) { l.used = true; matched++; } else only.push(e); }
  return { only, matched };
}
export const importId = (l: Line): string => `txn_csv_${l.key}`;
export type State = 'new' | 'here' | 'likely' | 'early' | 'future';
/** here: this very line was brought in before. likely: something with the same amount is logged within 3 days on that account. Each entry can explain only one line. */
export function compare(lines: Line[], all: Entry[], known: ReadonlySet<string>, account: string, today: string): { line: Line; state: State; twin?: Entry }[] {
  const used = new Set<string>(); return lines.map(line => {
    if (known.has(importId(line))) return { line, state: 'here' as const }; if (line.day < FIRST_DAY) return { line, state: 'early' as const }; if (line.day > today) return { line, state: 'future' as const };
    const twin = all.filter(e => !used.has(e.id) && !e.id.startsWith('txn_csv_') && e.amount === line.amount && (line.out ? e.from : e.to) === account && Math.abs(diffDays(e.date, line.day)) <= 3).sort((a, b) => Math.abs(diffDays(a.date, line.day)) - Math.abs(diffDays(b.date, line.day)))[0];
    if (twin) { used.add(twin.id); return { line, state: 'likely' as const, twin }; } return { line, state: 'new' as const };
  });
}
/** A bill that this line may be the payment of. */
export const maybeBill = <T extends { due: string; amount: number }>(l: Line, bills: T[]): T | null => (l.out ? bills.find(b => Math.abs(b.amount - l.amount) <= b.amount * 0.01 && b.due >= addDays(l.day, -7) && b.due <= addDays(l.day, 7)) ?? null : null);
