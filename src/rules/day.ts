// Reads a day typed or spoken in ordinary words (5.3). Keywords and rules only: no AI, no network. Money and health are never logged from here.
import { fromMinutes, minutes } from './dates';
import { findAmount, parseWhen } from './parse';

export type DayKind = 'task' | 'appointment' | 'note';
export interface Open { id: string; title: string }
export type Read =
  | { kind: 'note'; raw: string; title: string }
  | { kind: 'done'; raw: string; title: string; id: string; of: 'task' | 'habit' }
  | { kind: 'task' | 'appointment'; raw: string; title: string; date: string; time: string | null; /** An hour without am or pm. */ guess: boolean; /** Finished already. */ done?: boolean; high?: boolean };
export interface Known { today: string; /** Minute of the day. */ now?: number; tasks?: Open[]; habits?: Open[]; own?: Record<string, DayKind> }

/** The action words, as the owner can read them under Settings. */
export const ACTIONS = 'call|ring|phone|buy|pay|send|email|mail|book|fix|clean|get|pick|write|read|finish|prepare|prep|check|ask|reply|renew|order|return|review|plan|submit|update|visit|wash|cook|schedule|meet|message|text|start|complete|file|apply|collect|drop|print|make|do|go|take|find|follow|cancel|register|practise|practice|study|learn|record|edit|rehearse|watch|bring|move|pack|water the|talk|speak|discuss|share|upload|download|install|test|build|draft|set|organise|organize|arrange|confirm|deposit|withdraw|transfer|recharge|charge|repair|iron|sweep|walk|run|stretch|meditate|exercise|train'.split('|');
export const VISITS = ['dentist', 'doctor', 'appointment', 'meeting', 'interview', 'haircut', 'check-up', 'flight', 'train', 'physio', 'lunch with', 'dinner with', 'call with'];
const STARTS = new RegExp(`^(?:${ACTIONS.join('|')})\\b`, 'i');
const FILL = /^(?:(?:so|ok|okay|and|then|also|plus|please|maybe|first|next|after that|later)\b[\s,]*)*(?:(?:i|we)\s*(?:'ll|'d like to|’ll|am going to|'m going to|’m going to|will|wanna|want to|need to|have to|has to|got to|gotta|gonna|should|must|would like to|plan to|also (?:want|need|have) to)|let me|let's|lets|remind me (?:to|about)|remember to|don'?t forget to|need to|have to|gotta|wanna|want to|must|should)?\s*/i;
const SPENT = /^(?:i\s+)?(?:have\s+|just\s+)*(?:spent|paid|gave)\b/i;
const DONE = /^(?:i\s+)?(?:have\s+|'ve\s+|’ve\s+|just\s+|already\s+)*(?:finished|completed|done with|did|wrapped up|ticked off)\s+(.+)$/i, DONE2 = /^(.+?)\s+(?:is\s+|are\s+)?(?:done|finished|completed)$/i;
const FEEL = /^(?:feeling|felt|i feel|i felt|i am|i'm|it was|today was|this was|had a|what a)\b/i;
const APPT = /\b(dentist|doctor|dr|appointment|meeting|interview|haircut|check-?up|flight|train|physio|(?:call|lunch|dinner|coffee|breakfast) with)\b/i;
const BODY = /^(?:i\s+)?(?:(?:drank|drunk|slept|ate|weigh(?:ed)?|walked\s+\d[\d,]*\s+steps)\b|(?:my\s+)?weight\b(?!s))/i;
const DAYWORD = /\b(?:today|tonight|tomorrow|tmrw|mon|tue|wed|thu|fri|sat|sun|\d{1,2}[/-]\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i, DAYFIRST = /^(?:today|tomorrow|tmrw|day after|on |next |mon|tue|wed|thu|fri|sat|sun)/i;
const URGENT = /\b(?:urgent|asap|important)\b\s*:?/i;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const STOP = new Set(['the', 'a', 'an', 'my', 'to', 'of', 'for', 'and', 'with', 'on', 'in', 'at', 'it', 'this', 'that']);
const words = (s: string): string[] => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
/** Whole words only: "gym" is not the start of "gymkhana". */
const begins = (t: string, k: string): boolean => { const l = t.toLowerCase(); return l === k || (l.startsWith(k) && !/[\p{L}\p{N}]/u.test(l.charAt(k.length))); };

/** Cuts a sentence into separate things. "and" only cuts when something new clearly starts after it. */
export function cutUp(text: string, own: string[] = []): string[] {
  const starts = (p: string): boolean => { const t = p.replace(FILL, ''); return t !== p.trim() || STARTS.test(t) || SPENT.test(t) || DONE.test(t) || /^(?:drank|slept|walked|ate|weight)\b/i.test(t) || own.some(k => begins(t, k)); };
  const out: string[] = [];
  for (const line of text.split(/\n|;|(?<!\b(?:rs|dr|mr|mrs|ms|no))\.(?=\s|$)|(?<!\d),|,(?!\d{2,3}(?!\d))|\bthen\b/i)) {
    const [first = '', ...rest] = line.split(/\s+(?:and|also|plus|&)\s+/i); let cur = first;
    for (const p of rest) { if (starts(p)) { out.push(cur); cur = p; } else cur += ` and ${p}`; }
    out.push(cur);
  }
  return out.map(s => s.trim()).filter(Boolean);
}
/** The open task or habit that the words mean: at least half of its words, and the best one alone. */
export function meant<T extends { title: string }>(said: string, list: T[]): T | null {
  const w = words(said); if (!w.length) return null;
  const near = (a: string, b: string): boolean => a === b || (a.length > 3 && b.length > 3 && a.slice(0, 4) === b.slice(0, 4));
  const s = list.map(x => { const t = words(x.title), hit = t.filter(k => w.some(q => near(q, k))).length, part = hit / Math.max(1, t.length); return { x, hit, r: hit === w.length ? Math.max(0.5, part) : part }; }).filter(o => o.r >= 0.5).sort((a, b) => b.r - a.r || b.hit - a.hit), [a, b] = s;
  return a && (!b || a.r > b.r || a.hit > b.hit) ? a.x : null;
}
/** A bare hour: the next time it comes today; otherwise 7 to 11 is morning, 12 noon, 1 to 6 afternoon. Always marked as a guess. */
export function guessTime(hhmm: string, isToday: boolean, now: number): string {
  const at = minutes(hhmm), h = Math.floor(at / 60), am = at % 720, pm = am + 720, usual = h >= 7 && h <= 11 ? am : pm;
  return fromMinutes(!isToday || usual > now ? usual : am > now ? am : pm);
}
/** The other half of the day. */
export const swapHalf = (hhmm: string): string => fromMinutes((minutes(hhmm) + 720) % 1440);

export function readDay(text: string, { today, now = 0, tasks = [], habits = [], own = {} }: Known): Read[] {
  const mine = Object.entries(own).map(([k, v]) => [k.toLowerCase(), v] as const), keys = mine.map(x => x[0]), out: Read[] = [], open = [...tasks.map(x => ({ ...x, of: 'task' as const })), ...habits.map(x => ({ ...x, of: 'habit' as const }))]; let day: string | null = null; // a day named at the start holds for what follows
  cutUp(text, keys).forEach((raw, i) => {
    const plain = raw.replace(/^(?:(?:and|then|also|plus|so|ok|okay)\b[\s,]*)+/i, '').trim(), t = plain.replace(FILL, '').trim() || plain; if (!t) return;
    const note = /^note\s*:?\s+(.+)/i.exec(t); if (note) { out.push({ kind: 'note', raw, title: cap(note[1]!) }); return; }
    const ended = DONE.exec(plain) ?? DONE2.exec(plain);
    if (ended) { const said = ended[1]!.replace(/^(?:the|my)\s+/i, ''), hit = meant(said, open); out.push(hit ? { kind: 'done', raw, title: hit.title, id: hit.id, of: hit.of } : { kind: 'task', raw, title: cap(said), date: today, time: null, guess: false, done: true }); return; }
    const w = parseWhen(t, today), timed = Boolean(w.time || w.askAmPm);
    // Money and body figures are not logged from here. They stay as a plain note, exactly as written.
    if (SPENT.test(plain) || BODY.test(plain) || (!timed && !w.date && !STARTS.test(t) && findAmount(t))) { out.push({ kind: 'note', raw, title: cap(plain) }); return; }
    const kind = mine.find(([k]) => begins(t, k))?.[1];
    if (kind === 'note' || (!kind && !timed && !STARTS.test(t) && (FEEL.test(plain) || (!w.date && words(t).length > 5)))) { out.push({ kind: 'note', raw, title: cap(t) }); return; }
    if (w.date && w.date !== today && i === out.length && DAYFIRST.test(t)) day = w.date;
    if (/^today\b/i.test(t)) day = null;
    const date = (DAYWORD.test(t) && w.date) || day || today, title = cap((w.title || t).replace(/^(?:to|about)\s+/i, '').replace(URGENT, '').replace(/\s+/g, ' ').trim()); if (!title) return;
    const time = w.time ?? (w.askAmPm ? guessTime(w.askAmPm, date === today, now) : null);
    out.push({ kind: kind ?? (APPT.test(title) && time ? 'appointment' : 'task'), raw, title, date, time, guess: !w.time && Boolean(w.askAmPm), ...(URGENT.test(t) ? { high: true } : {}) });
  });
  return out;
}

// ---------- what the owner changed on a row ----------
export interface Choice { kind?: DayKind; date?: string; /** null: no time after all. */ time?: string | null; /** Left out. */ out?: boolean }
export interface Row { id: number; read: Read; choice: Choice }
const alike = (a: string, b: string): boolean => {
  const x = a.toLowerCase(), y = b.toLowerCase(), n = Math.min(x.length, y.length); if (x.startsWith(y) || y.startsWith(x)) return true;
  let head = 0, tail = 0; while (head < n && x[head] === y[head]) head++; while (tail < n - head && x[x.length - 1 - tail] === y[y.length - 1 - tail]) tail++; return head + tail >= Math.max(x.length, y.length) / 2;
};
/** Reads again while a choice stays with its own words: first the rows whose words are the same, then, between those, the one that is still being typed. */
export function carry(was: Row[], reads: Read[], fresh: () => number): Row[] {
  const out: (Row | null)[] = reads.map(() => null), used = new Set<Row>(); let from = 0;
  reads.forEach((read, i) => { const k = was.findIndex((r, n) => n >= from && r.read.raw === read.raw); if (k >= 0) { out[i] = { ...was[k]!, read }; used.add(was[k]!); from = k + 1; } });
  // The same words in another place: the owner put something before them, or moved them.
  reads.forEach((read, i) => { if (out[i]) return; const r = was.find(x => !used.has(x) && x.read.raw === read.raw); if (r) { out[i] = { ...r, read }; used.add(r); } });
  reads.forEach((read, i) => { if (out[i]) return; const r = was.find(x => !used.has(x) && alike(x.read.raw, read.raw)); if (r) { out[i] = { ...r, read }; used.add(r); } });
  return out.map((r, i) => r ?? { id: fresh(), read: reads[i]!, choice: {} });
}
export type Thing = { kind: 'note'; title: string } | { kind: 'done'; title: string; id: string; of: 'task' | 'habit' } | { kind: 'task' | 'appointment'; title: string; date: string; time: string | null; guess: boolean; done?: boolean; high?: boolean };
/** A row as it stands with the choices of the owner. An appointment needs a time; without one it is a task. */
export function thingOf({ read, choice }: Row, today: string): Thing {
  if (read.kind === 'done') return read; const kind = choice.kind ?? read.kind; if (kind === 'note') return { kind, title: read.title };
  const plan = read.kind === 'note' ? { date: today, time: null, guess: false } : read, time = choice.time !== undefined ? choice.time : plan.time;
  return { ...plan, title: read.title, kind: kind === 'appointment' && !time ? 'task' : kind, date: choice.date ?? plan.date, time, guess: choice.time === undefined && plan.guess };
}
