// Parts of forms: a draft that survives closing the app, links, and the mic.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Err, IconButton, Remind, Sheet, NumberField } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { Link } from '../../data/shapes';
import { isDrive, isHttps } from '../../data/validate';
import { randomId } from '../../data/store';
import { readLocal, writeLocal } from '../../auth/local';
import { store } from '../../app/boot';
import { setSettings, settings } from './settings';

export interface Form<T> { v: T; set: (change: Partial<T>) => void; dirty: boolean; ready: boolean; restored: boolean; clear: () => void }
/** With a key, what is typed is kept on this device until it is saved or thrown away (FR-SYS-04). */
export function useForm<T extends object>(first: T, key?: string): Form<T> {
  const [v, setV] = useState(first), [dirty, setDirty] = useState(false), [ready, setReady] = useState(!key), [restored, setRestored] = useState(false), t = useRef(0), now = useRef(first);
  useEffect(() => { if (!key) return; let on = true; void store.draft<T>(key).then(d => { if (!on) return; if (d) { now.current = { ...first, ...d }; setV(now.current); setDirty(true); setRestored(true); } setReady(true); }); return () => { on = false; }; }, []);
  const set = (change: Partial<T>): void => { now.current = { ...now.current, ...change }; setV(now.current); setDirty(true); if (key) { clearTimeout(t.current); t.current = window.setTimeout(() => void store?.setDraft(key, now.current), 250); } };
  return { v, set, dirty, ready, restored, clear: () => { clearTimeout(t.current); if (key) void store.setDraft(key, undefined); } };
}
export const More = ({ open, children, label = 'More' }: { open?: boolean; children: ComponentChildren; label?: string }) => <details class="more" open={open}><summary class="link">{label}<Icon name="chevron-down" small /></summary><div class="stack">{children}</div></details>;

/** Only https links are kept (FR-SYS-15). */
export const cleanLinks = (l: Link[]): Link[] | undefined => { const out = l.filter(x => x.url.trim()).map(x => ({ label: x.label.trim() || (isDrive(x.url.trim()) ? 'Drive file' : new URL(x.url.trim()).hostname), url: x.url.trim(), ...(isDrive(x.url.trim()) ? { drive: true } : {}) })); return out.length ? out : undefined; };
export const badLink = (l: Link[]): string | null => (l.some(x => x.url.trim() && !isHttps(x.url.trim())) ? 'A link must start with https://' : null);
export function LinksEditor({ links, onLinks }: { links: Link[]; onLinks: (l: Link[]) => void }) {
  return <div class="field"><span class="lab">Links</span>{links.map((l, i) => { const bad = l.url.trim() !== '' && !isHttps(l.url.trim()); return <div class="linkrow" key={i}>
    <input class="in" aria-label={`Link ${i + 1} name`} placeholder="Name" value={l.label} maxLength={80} onInput={e => onLinks(links.map((x, k) => (k === i ? { ...x, label: e.currentTarget.value } : x)))} />
    <input class="in" aria-label={`Link ${i + 1} address`} placeholder="https://" inputMode="url" value={l.url} maxLength={2000} aria-invalid={bad || undefined} onInput={e => onLinks(links.map((x, k) => (k === i ? { ...x, url: e.currentTarget.value } : x)))} />
    <IconButton label={`Remove link ${i + 1}`} icon="x" onClick={() => onLinks(links.filter((_, k) => k !== i))} />{bad && <Err>A link must start with https://</Err>}</div>; })}
    <div><Button small icon="link" onClick={() => onLinks([...links, { label: '', url: '' }])}>Add a link</Button></div>{links.some(l => isDrive(l.url)) && <span class="hint">Keep the file private in Drive. Jarvis only saves the link.</span>}</div>;
}
export const LinkList = ({ links }: { links?: Link[] }) => (links?.length ? <ul class="stack-s">{links.map(l => <li><a class="link" href={l.url} target="_blank" rel="noopener noreferrer"><Icon name={l.drive ? 'cloud' : 'external-link'} small />{l.label}</a></li>)}</ul> : null);

// ---------- mic (FR-SYS-12): only in tasks, brain dump and private notes ----------
interface Speech { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const Engine = (): (new () => Speech) | undefined => { const w = window as unknown as Record<string, new () => Speech>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
/** inside = an icon at the end of a field. */
export function MicButton({ onText, reminder, inside }: { onText: (t: string) => void; reminder?: boolean; inside?: boolean }) {
  const [on, setOn] = useState(false), [notice, setNotice] = useState(false), [off, setOff] = useState(() => !Engine() || readLocal<boolean>('micBroken') === true), [said, setSaid] = useState(''), rec = useRef<Speech | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  const start = (): void => {
    let began = false; const S = Engine()!, r = new S(); rec.current = r; r.lang = 'en-IN'; r.interimResults = false;
    r.onresult = e => { began = true; const t = Array.from(e.results, x => x[0]!.transcript).join(' ').trim(); if (t) onText(t); };
    r.onerror = e => { if (e.error === 'not-allowed') setSaid('The microphone is not allowed for this site.'); else if (e.error === 'no-speech') setSaid('Nothing was heard.'); else if (!began) { writeLocal('micBroken', true); setOff(true); setSaid("Dictation doesn't work here. Your keyboard's own mic does."); } };
    r.onend = () => setOn(false);
    try { setSaid(''); r.start(); setOn(true); } catch { writeLocal('micBroken', true); setOff(true); setSaid("Dictation doesn't work here. Your keyboard's own mic does."); }
  };
  if (off) return said ? <Remind icon="mic">{said}</Remind> : null;
  const press = (): void => { if (on) rec.current?.stop(); else if (settings().micNoticeSeen) start(); else setNotice(true); };
  return <div class={`mic ${inside ? 'inside' : ''}`}>{inside ? <IconButton label={on ? 'Stop' : 'Speak'} icon={on ? 'pause' : 'mic'} aria-pressed={on} onClick={press} /> : <Button small icon={on ? 'pause' : 'mic'} aria-pressed={on} onClick={press}>{on ? 'Stop' : 'Speak'}</Button>}{reminder && <span class="tiny muted">Your browser's speech service, for example Google's or Apple's, may receive the sound. Keep private details out.</span>}<span class="tiny" role="status">{on ? 'Listening…' : said}</span>
    {notice && <Sheet title="Before you speak" onClose={() => setNotice(false)} footer={<><Button onClick={() => setNotice(false)}>Not now</Button><Button kind="main" onClick={() => { setNotice(false); void setSettings(s => ({ ...s, micNoticeSeen: true })); start(); }}>I understand</Button></>}><p>Your browser may send your voice to its maker, such as Google or Apple, to turn it into text. Don't say health, money or work details.</p></Sheet>}</div>;
}
export const stepId = (): string => randomId(6);
/** How long: the usual lengths, or any other. Nothing is chosen until it is pressed. */
export function LengthField({ value, onValue }: { value: number | null; onValue: (v: number | null) => void }) {
  const usual = [15, 30, 45, 60], [own, setOwn] = useState(value !== null && !usual.includes(value));
  return <div class="field" role="group" aria-label="Length"><div class="labline"><span>Length</span><span class="need">optional</span></div><div class="chips">{usual.map(n => <button type="button" key={n} class="chip" aria-pressed={!own && value === n} onClick={() => { setOwn(false); onValue(value === n && !own ? null : n); }}>{n} min</button>)}<button type="button" class="chip" aria-pressed={own} onClick={() => setOwn(!own)}>Custom</button></div>{own && <NumberField label="Length" unit="minutes" step={15} min={0} max={1440} value={value} onValue={onValue} />}</div>;
}
