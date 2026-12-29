// Shared parts of every screen (15-Design-System, section 5).
import { Component, type ButtonHTMLAttributes, type ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Icon, type IconName } from './icon';
import { dateMid, dateYear, group } from '../rules/format';
import { addDays, FIRST_DAY, isDate } from '../rules/dates';

type Kids = ComponentChildren;
export const COLOURS = ['teal', 'orange', 'blue', 'rose', 'green', 'violet', 'amber', 'slate'] as const;
export type Colour = (typeof COLOURS)[number];
export const colourVar = (c?: string): string => `var(--c-${(COLOURS as readonly string[]).includes(c ?? '') ? c : 'slate'})`;

// ---------- headline and cards ----------
export interface Picture { name: string; tall: boolean }
/** The picture of the page that is open. The app sets it, so no page has to name its own. */
export const headPicture = signal<Picture | null>(null);
/** Decoration only: a file of its own that goes on to both sides on a wide screen. */
export const Banner = ({ name, tall }: Picture) => <img key={name} class={`banner ${tall ? 'tall' : ''}`} src={`${import.meta.env.BASE_URL}art/banners/${name}.svg`} alt="" width={390} height={tall ? 132 : 104} draggable={false} />;
/** One header for every page: the way back, the name, one line that says what matters now, and up to two actions. */
export function Headline({ date, main, second, actions, children, back, scenic }: { /** The scene of the app stands behind it, so it needs no picture of its own. */ scenic?: boolean; date?: Kids; main: Kids; second?: Kids; actions?: Kids; children?: Kids; back?: { href: string; name: string; up?: boolean } | null }) {
  // A page about one record has its own name as the title. The full stop between title and line is only read out.
  const named = typeof date === 'string' && date !== '', own = typeof main === 'string' ? main.replace(/\.$/, '') : main;
  return <><header class={`head plainly ${back ? 'back' : ''} ${scenic ? 'scenic' : ''}`}><div class="date">{back ? <a class={`backlink ${back.up ? 'up' : ''}`} href={back.href}><Icon name="arrow-left" />{back.name}</a> : named ? null : date}</div>{actions && <div class="acts">{actions}</div>}{children}<h1 tabIndex={-1}>{named ? <><span class="name">{date}</span> {(main || second) && <span class="mean">{main}{second && <> {second}</>}</span>}</> : <><span class="name">{own}{typeof main === 'string' && main.endsWith('.') && <span class="vh">.</span>}</span>{second && <> <span class="mean">{second}</span></>}</>}</h1></header>{!scenic && headPicture.value && <Banner {...headPicture.value} />}</>;
}
/** A section: its title stands above, the content sits on the one card style. hero = the page's figure, straight on the page. */
export function Card({ title, aside, hero, cls = '', children, id }: { title?: Kids; aside?: Kids; hero?: boolean; cls?: string; children?: Kids; id?: string }) {
  const hid = useId();
  return <section class={`sec ${hero ? 'hero' : ''}`} aria-labelledby={title ? hid : undefined} id={id}>
    {(title || aside) && <div class="card-h">{title && <h2 id={hid}>{title}</h2>}{aside && <div class="aside">{aside}</div>}</div>}{hero ? children : <div class={`card ${cls}`}>{children}</div>}
  </section>;
}
/** Records under one heading. The first ones show; the last row brings the rest. */
export function Group({ title, aside, rows, first = 5, children, foot }: { title: Kids; aside?: Kids; rows: Kids[]; first?: number; children?: Kids; foot?: Kids }) {
  const [all, setAll] = useState(false), more = rows.length - first; return <Card title={title} aside={aside}>{children}<div class="rows">{(all || more <= 1 ? rows : rows.slice(0, first)).map((r, i) => <div key={i}>{r}</div>)}</div>{more > 1 && <ShowMore n={more} open={all} onToggle={() => setAll(!all)} />}{foot}</Card>;
}
export const ShowMore = ({ n, open, onToggle }: { n: number; open: boolean; onToggle: () => void }) => <button type="button" class="showmore" aria-expanded={open} onClick={onToggle}>{open ? 'Show fewer' : `Show ${n} more`}<Icon name={open ? 'chevron-up' : 'chevron-down'} small /></button>;
const calm = (): boolean => typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function KeyCard({ title, pill, figure, line, link, children, compact }: { compact?: boolean; title: string; pill?: string; figure: string; line: Kids; link?: Kids; children?: Kids }) {
  return <Card hero title={title} aside={pill && <span class={`pill ${pill === 'On track' ? '' : 'over'}`}>{pill}</span>}><div class="big">{figure}</div>{compact ? <div class="lead"><span>{line}</span>{link}</div> : <><p>{line}</p>{children}{link}</>}</Card>;
}
/** One line: a short name and its figure. more = the whole sentence for screen readers. add = the one thing done most often here. */
export function StatCard({ href, value, label, more, add }: { href: string; value: string; label: string; more?: string; add?: Kids }) {
  return <div class="stat"><a href={href}><span>{label}</span><strong>{value}</strong>{more && <span class="vh">. {more}</span>}</a>{add}</div>;
}
/** null = no data: only the empty track, never a false zero. The words beside it always give the figures. */
export function Ring({ value, size = 40, colour = 'var(--accent)', width = 6 }: { value: number | null; size?: number; colour?: string; width?: number }) {
  const r = size / 2 - width / 2 - 1, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value ?? 0));
  return <svg class="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" stroke-width={width} stroke-dasharray={value === null ? '3 5' : undefined} />
    {v > 0 && <circle class="v" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colour} stroke-width={width} stroke-linecap="round" stroke-dasharray={c} stroke-dashoffset={c * (1 - v)} />}
  </svg>;
}
export function ProgressBar({ value, max, label, overText }: { value: number; max: number; label: string; colour?: string; overText?: string }) {
  const over = max > 0 && value > max;
  return <div class="stack-s"><div class={`bar ${over ? 'is-over' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, max > 0 ? value / max : 0) * 100)} aria-valuetext={over && overText ? overText : undefined}>
    <i ref={e => { if (e) { e.style.transform = `scaleX(${max > 0 ? Math.max(0, Math.min(1, value / max)) : 0})`; } }} /></div>
    {over && overText && <span class="tiny over rowx"><Icon name="triangle-alert" small />{overText}</span>}</div>;
}
/** The content policy forbids style attributes in HTML; setting them through the element is allowed. */
export const tint = (c?: string) => (e: HTMLElement | null): void => { e?.style.setProperty('--tc', colourVar(c)); };
/** A small drawing beside words that already say what it is. The files are in public/art/things. */
export const Thing = ({ name }: { name: string }) => <span class="thing"><img src={`${import.meta.env.BASE_URL}art/things/${name}.svg`} alt="" width={30} height={30} draggable={false} /></span>;
export const Tile = ({ icon, colour }: { icon: IconName; colour?: string }) => <span class="tile" ref={tint(colour)}><Icon name={icon} /></span>;

// ---------- buttons ----------
type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'icon'> & { kind?: 'main' | 'soft' | 'danger' | 'quiet'; small?: boolean; wide?: boolean; icon?: IconName; busy?: boolean; disabled?: boolean; type?: 'button' | 'submit'; form?: string };
export function Button({ kind = 'soft', small, wide, icon, busy, children, type = 'button', disabled, ...rest }: BtnProps) {
  return <button {...rest} type={type} disabled={disabled || busy} aria-busy={busy || undefined} class={`btn ${kind} ${small ? 'small' : ''} ${wide ? 'wide' : ''}`}>{icon && <Icon name={icon} small />}{busy ? 'One moment…' : children}</button>;
}
export function IconButton({ label, icon, ...rest }: { label: string; icon: IconName } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'label'>) {
  return <button {...rest} type="button" class="ib" aria-label={label} title={label}><Icon name={icon} /></button>;
}

// ---------- rows ----------
export function TickRow({ done, onToggle, title, detail, right, label }: { done: boolean; onToggle: () => void; title: Kids; detail?: Kids; right?: Kids; label?: string }) {
  return <div class={`tick ${done ? 'done' : ''}`}><button type="button" role="checkbox" aria-checked={done} aria-label={label} class="hit" onClick={onToggle}>
    <span class="box"><Icon name="check" /></span><span class="t"><span>{title}</span>{detail && <small>{detail}</small>}</span></button>{right && <span class="right">{right}</span>}</div>;
}
export interface DotDay { day: string; done: boolean; rest?: boolean; today?: boolean; off?: boolean }
export function HabitRow({ name, detail, done, onToggle, days, onDay }: { name: string; detail: string; done: boolean; onToggle: () => void; days: DotDay[]; onDay?: (day: string) => void }) {
  return <div class="habit"><TickRow done={done} onToggle={onToggle} title={name} detail={detail} />
    <div class="dots7" role="group" aria-label={`${name}, this week`}>{days.map(d => <button type="button" key={d.day} disabled={d.off || !onDay} aria-pressed={d.done} aria-label={`${dateMid(d.day)}: ${d.done ? 'done' : d.rest ? 'paused' : 'not done'}`} class={`${d.done ? 'on' : ''} ${d.rest ? 'rest' : ''} ${d.today ? 'is-today' : ''}`} onClick={() => onDay?.(d.day)}><span aria-hidden="true">{dateMid(d.day)[0]}</span><i /></button>)}</div></div>;
}
/** One place to go: icon, name, how it stands, arrow. */
export const NavRow = ({ href, icon, thing, name, status }: { href: string; icon: IconName; thing?: string; name: string; status?: Kids }) => <a class="navrow" href={href}>{thing ? <Thing name={thing} /> : <Icon name={icon} />}<span class="n">{name}</span>{status && <span class="st">{status}</span>}<Icon name="chevron-right" cls="go" /></a>;
/** A record that can be ticked and opened: the control at the left, the rest of the row opens it. */
export function RecordRow({ check, onCheck, done, after, ...item }: { check?: string; onCheck?: () => void; done?: boolean; after?: Kids } & Parameters<typeof Item>[0]) {
  return <div class={`rec ${check ? '' : 'plain'} ${after ? 'more3' : ''}`}>{check && <button type="button" class="tickb" aria-label={check} title={check} onClick={onCheck}><span class={`box ${done ? 'on' : ''}`}>{done && <Icon name="check" />}</span></button>}<Item cue={after ? 'none' : undefined} {...item} />{after}</div>;
}
/** A row that opens something ends with an arrow, whether it leads to a page or to a form. */
export function Item({ href, onClick, icon, colour, title, detail, value, valueNote, children, thing, cue = href ? 'open' : onClick ? 'edit' : 'none' }: { cue?: 'edit' | 'open' | 'none'; href?: string; onClick?: () => void; icon?: IconName; /** A drawing in place of the icon. */ thing?: string; colour?: string; title: Kids; detail?: Kids; value?: Kids; valueNote?: Kids; children?: Kids }) {
  const inner = <>{thing && <Thing name={thing} />}{icon && !thing && <Tile icon={icon} colour={colour} />}<span class="body">{title}{detail && <small>{detail}</small>}</span>{value && <span class="val">{value}{valueNote && <small>{valueNote}</small>}</span>}{children}{!children && cue !== 'none' && <Icon name="chevron-right" small cls="cue" />}</>;
  return href ? <a class="item" href={href}>{inner}</a> : onClick ? <button type="button" class="item" onClick={onClick}>{inner}</button> : <div class="item">{inner}</div>;
}

// ---------- forms ----------
export interface FieldState { 'aria-required'?: boolean; id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }
export function Field({ label, hint, error, need, opt, children }: { label: string; need?: boolean; opt?: boolean; hint?: Kids; error?: string | null; children: (p: FieldState) => Kids }) {
  const id = useId(), h = `${id}-h`, e = `${id}-e`;
  const p: FieldState = { id }; const d = [hint && h, error && e].filter(Boolean).join(' '); if (d) p['aria-describedby'] = d; if (error) p['aria-invalid'] = true;
  if (need) p['aria-required'] = true;
  return <div class="field"><div class="labline"><label for={id}>{label}</label>{opt && <span class="need">optional</span>}</div>{children(p)}{hint && <span class="hint" id={h}>{hint}</span>}{error && <Err id={e}>{error}</Err>}</div>;
}
export const Err = ({ children, id }: { children: Kids; id?: string }) => <span class="err" id={id} role="alert"><Icon name="triangle-alert" /><span>{children}</span></span>;
type Common = { label: string; hint?: Kids; error?: string | null; /** It can't be left empty. */ need?: boolean; /** Says so beside the label. */ opt?: boolean };
export function TextField({ label, hint, error, need, opt, value, onValue, area, placeholder, auto, type = 'text', inputMode, maxLength, onEnter }: Common & { value: string; onValue: (v: string) => void; area?: boolean; placeholder?: string; auto?: boolean; type?: 'text' | 'url' | 'tel' | 'email' | 'password'; inputMode?: 'text' | 'decimal' | 'numeric' | 'url' | 'tel' | 'email' | 'search'; maxLength?: number; onEnter?: () => void }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => { if (auto) ref.current?.focus(); }, []);
  const on = (e: { currentTarget: { value: string } }): void => onValue(e.currentTarget.value);
  return <Field label={label} hint={hint} error={error} need={need} opt={opt}>{p => area
    ? <textarea {...p} ref={ref} class="in" value={value} placeholder={placeholder} maxLength={maxLength ?? 20000} onInput={on} />
    : <input {...p} ref={ref} class="in" type={type as 'text'} inputMode={inputMode} value={value} placeholder={placeholder} maxLength={maxLength ?? 200} autocomplete="off" onInput={on} onKeyDown={e => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } }} />}</Field>;
}
/** Text to whole paise, or null when it is not an amount. */
export function toPaise(text: string): number | null {
  const t = text.replace(/[,\s₹]/g, ''); if (!/^-?\d+(\.\d{0,2})?$/.test(t)) return null;
  const neg = t.startsWith('-'), [r, p = ''] = t.replace('-', '').split('.'); const v = Number(r) * 100 + Number(p.padEnd(2, '0')); return Number.isSafeInteger(v) ? (neg ? -v : v) : null;
}
export const fromPaise = (p: number | null | undefined): string => (p == null ? '' : `${p < 0 ? '-' : ''}${group(Math.trunc(Math.abs(p) / 100))}${Math.abs(p) % 100 ? '.' + String(Math.abs(p) % 100).padStart(2, '0') : ''}`);
const grouped = (t: string): string => { const m = /^(-?)([\d,]*)(\.\d{0,2})?/.exec(t.replace(/[^\d.,-]/g, '')); if (!m) return ''; const d = m[2]!.replace(/,/g, '').replace(/^0+(?=\d)/, '').slice(0, 11); return `${m[1]}${d ? group(Number(d)) : ''}${m[3] ?? ''}`; };
/** The text of a number field. A new value from outside shows in the same moment, so nothing can be typed behind an old number. */
function useNumberText(value: number | null, read: (t: string) => number | null, write: (v: number | null) => string): [string, (t: string) => void] {
  const [text, setText] = useState(() => write(value)), last = useRef(value); let shown = text;
  if (last.current !== value) { last.current = value; if (read(text) !== value) { shown = write(value); setText(shown); } }
  return [shown, setText];
}
const toNumber = (t: string): number | null => (t === '' || Number.isNaN(Number(t)) ? null : Number(t)), fromNumber = (v: number | null): string => (v == null ? '' : String(v));
export function AmountField({ label, hint, error, need, opt, value, onValue, auto, signed }: Common & { value: number | null; onValue: (v: number | null) => void; auto?: boolean; signed?: boolean }) {
  const [text, setText] = useNumberText(value, toPaise, fromPaise), ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (auto) ref.current?.focus(); }, []);
  return <Field label={label} hint={hint} error={error} need={need} opt={opt}>{p => <div class="money"><span aria-hidden="true">₹</span><input {...p} ref={ref} class="in" inputMode={signed ? 'text' : 'decimal'} autocomplete="off" value={text}
    onInput={e => { const el = e.currentTarget, right = el.value.length - (el.selectionStart ?? el.value.length), t = grouped(signed ? el.value : el.value.replace('-', '')); setText(t); el.value = t; const at = Math.max(0, t.length - right); el.setSelectionRange(at, at); onValue(toPaise(t)); }} /></div>}</Field>;
}
export function NumberField({ label, hint, error, need, opt, value, onValue, step = 1, min, max, unit }: Common & { value: number | null; onValue: (v: number | null) => void; step?: number; min?: number; max?: number; unit?: string }) {
  const [text, setText] = useNumberText(value, toNumber, fromNumber);
  const set = (n: number): void => { const v = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, Math.round(n * 1000) / 1000)); setText(String(v)); onValue(v); };
  return <Field label={unit ? `${label} (${unit})` : label} hint={hint} error={error} need={need} opt={opt}>{p => <div class="step">
    <button type="button" aria-label={`Less ${label.toLowerCase()}`} onClick={() => set((value ?? 0) - step)}><Icon name="minus" /></button>
    <input {...p} class="in" inputMode="decimal" autocomplete="off" value={text} onInput={e => { const t = e.currentTarget.value.replace(',', '.').replace(/[^\d.-]/g, ''); setText(t); onValue(toNumber(t)); }} />
    <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => set((value ?? 0) + step)}><Icon name="plus" /></button></div>}</Field>;
}
export function Select({ label, hint, error, need, opt, value, onValue, options, none }: Common & { value: string; onValue: (v: string) => void; options: [string, string][]; none?: string }) {
  return <Field label={label} hint={hint} error={error} need={need} opt={opt}>{p => <select {...p} class="in" value={value} onChange={e => onValue(e.currentTarget.value)}>{none !== undefined && <option value="">{none}</option>}{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}</Field>;
}
/** Today, Yesterday or any day. past = daily logs only, from 1 January 2027 to today. */
export function DateField({ label, hint, error, need, opt, value, onValue, today, past, clearable }: Common & { value: string | null; onValue: (v: string | null) => void; today: string; past?: boolean; clearable?: boolean }) {
  const quick = ([['Today', today], past ? ['Yesterday', addDays(today, -1)] : ['Tomorrow', addDays(today, 1)]] as [string, string][]).filter(([, d]) => !past || d >= FIRST_DAY || d === today), own = Boolean(value) && !quick.some(([, d]) => d === value), [open, setOpen] = useState(false), ref = useRef<HTMLInputElement>(null);
  const pick = (): void => { setOpen(true); setTimeout(() => { const e = ref.current; e?.focus(); try { e?.showPicker?.(); } catch { /* the field itself is there */ } }, 0); };
  return <Field label={label} hint={hint ?? (past && value && value !== today ? `Logging for ${dateMid(value)}` : undefined)} error={error} need={need} opt={opt}>{p => <div class="datefield" role="group" aria-label={`${label}: which day`}>
    {quick.map(([t, d]) => <button type="button" key={t} class="chip" aria-pressed={value === d} onClick={() => { setOpen(false); onValue(d); }}>{t}</button>)}{clearable && <button type="button" class="chip" aria-pressed={!value} onClick={() => { setOpen(false); onValue(null); }}>No date</button>}
    <button type="button" class="chip" aria-pressed={own} aria-expanded={open} onClick={pick}><Icon name="calendar" small />{own ? dateSay(value!, today) : 'Pick a date'}</button>
    <input {...p} ref={ref} class={`in ${open ? '' : 'vh'}`} type="date" tabIndex={open ? 0 : -1} value={value ?? ''} min={past ? (today < FIRST_DAY ? today : FIRST_DAY) : undefined} max={past ? today : undefined} onChange={e => { const v = e.currentTarget.value; if (isDate(v)) onValue(v); else if (clearable) onValue(null); }} /></div>}</Field>;
}
const dateSay = (d: string, today: string): string => (d.slice(0, 4) === today.slice(0, 4) ? dateMid(d) : dateYear(d));
export function TimeField({ label, hint, error, need, opt, value, onValue }: Common & { value: string; onValue: (v: string) => void }) {
  return <Field label={label} hint={hint} error={error} need={need} opt={opt}>{p => <input {...p} class="in" type="time" value={value} onInput={e => onValue(e.currentTarget.value)} />}</Field>;
}
/** One choice from a few. Arrow keys move, as in any radio group. */
function radioKeys(e: KeyboardEvent): void {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
  const all = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n?.focus(); n?.click();
}
/** When the names do not fit side by side they stand in two columns. A word is never broken. */
export function useFit(n: number) {
  const ref = useRef<HTMLDivElement>(null), [fit, setFit] = useState<'' | 'two' | 'one'>('');
  useLayoutEffect(() => {
    const e = ref.current; if (!e) return; const put = (c: '' | 'two' | 'one'): boolean => { e.classList.remove('two', 'one'); if (c) e.classList.add(c); return ![...e.children].some(b => (b as HTMLElement).scrollWidth > (b as HTMLElement).clientWidth + 1); };
    // Looks again only when the width really changed. A taller control can bring a scroll bar, which must not set it going round and round.
    let at = -1, now: '' | 'two' | 'one' = ''; const look = (): void => { const w = (e.parentElement ?? e).clientWidth; if (w === at || (now && w > at && w < at + 24)) return; at = w; now = put('') ? '' : n > 2 && put('two') ? 'two' : (put('one'), 'one'); setFit(now); };
    look(); const o = new ResizeObserver(() => requestAnimationFrame(look)); o.observe(e.parentElement ?? e); return () => o.disconnect();
  }, [n]); return { ref, fit };
}
export function Segmented<T extends string>({ label, value, onValue, options, showLabel }: { label: string; value: T; onValue: (v: T) => void; options: [T, string][]; showLabel?: boolean }) {
  const { ref, fit } = useFit(options.length);
  return <div class="field">{showLabel && <span class="lab" aria-hidden="true">{label}</span>}<div class={`seg ${fit}`} ref={ref} role="radiogroup" aria-label={label} onKeyDown={radioKeys}>{options.map(([v, t]) => <button type="button" role="radio" key={v} aria-checked={v === value} tabIndex={v === value ? 0 : -1} onClick={() => onValue(v)}>{t}</button>)}</div></div>;
}
/** The views of a section: the same white part on a stone track, as links. */
export const SegNav = ({ label, current, items }: { label: string; current: string; items: [string, string][] }) => { const { ref, fit } = useFit(items.length); return <nav aria-label={label}><div class={`segnav seg ${fit}`} ref={ref}>{items.map(([h, t]) => <a key={h} href={h} aria-current={h === current ? 'page' : undefined}>{t}</a>)}</div></nav>; };
/** One way to change the period: back, its name, forward. */
export const Period = ({ label, onBack, onNext, back = 'Earlier', next = 'Later', now }: { label: string; onBack: (() => void) | null; onNext: (() => void) | null; back?: string; next?: string; now?: { name: string; go: () => void } | null }) => <div class="period" role="group" aria-label="Period"><IconButton label={back} icon="chevron-left" disabled={!onBack} onClick={() => onBack?.()} /><strong aria-live="polite">{label}</strong><IconButton label={next} icon="chevron-right" disabled={!onNext} onClick={() => onNext?.()} />{now && <Button small kind="quiet" onClick={now.go}>{now.name}</Button>}</div>;
/** What is used now and then, behind one button. Escape and a press elsewhere close it. */
export interface MenuRow { label: string; note?: string; href?: string; onClick?: () => void; danger?: boolean }
export function Menu({ label, items, small, icon = 'ellipsis', off }: { label: string; items: MenuRow[]; small?: boolean; icon?: IconName; /** Not now: the press belonged to a drag. */ off?: boolean }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; ref.current?.querySelector<HTMLElement>('.menu a,.menu button')?.focus(); const f = (e: Event): void => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) { if (e instanceof KeyboardEvent) { e.preventDefault(); e.stopPropagation(); ref.current?.querySelector('button')?.focus(); } setOpen(false); } }; document.addEventListener('pointerdown', f); document.addEventListener('keydown', f, true); return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', f, true); }; }, [open]);
  const keys = (e: KeyboardEvent): void => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...(ref.current?.querySelectorAll<HTMLElement>('.menu a,.menu button') ?? [])], n = l.indexOf(document.activeElement as HTMLElement); l[(n + d + l.length) % l.length]?.focus(); };
  const say = (r: MenuRow) => <span>{r.label}{r.note && <small>{r.note}</small>}</span>;
  return <div class={`menuwrap ${small ? 'sm' : ''}`} ref={ref} onKeyDown={keys}><button type="button" class="ib" aria-label={label} title={label} aria-haspopup="true" aria-expanded={open} onClick={() => { if (!off) setOpen(!open); }}><Icon name={icon} /></button>{open && <div class="menu">{items.map(r => (r.href ? <a key={r.label} href={r.href} onClick={() => setOpen(false)}>{say(r)}</a> : <button type="button" key={r.label} class={r.danger ? 'over' : ''} onClick={() => { setOpen(false); r.onClick?.(); }}>{say(r)}</button>))}</div>}</div>;
}
export const FEEL = ['Very low', 'Low', 'Okay', 'Good', 'Very good'];
export function Scale({ label, value, onValue, words = FEEL }: { label: string; value: number | null; onValue: (v: number | null) => void; words?: string[] }) {
  return <div class="field"><span class="lab" aria-hidden="true">{label}</span><div class="scale" role="radiogroup" aria-label={label} onKeyDown={radioKeys}>{words.map((w, i) => <button type="button" role="radio" aria-checked={value === i + 1} tabIndex={value === i + 1 || (value === null && i === 0) ? 0 : -1} onClick={e => onValue(value === i + 1 && e.detail > 0 ? null : i + 1)}><b aria-hidden="true">{i + 1}</b>{w}</button>)}</div></div>;
}
export const Switch = ({ label, detail, value, onValue }: { label: string; detail?: Kids; value: boolean; onValue: (v: boolean) => void }) =>
  <button type="button" role="switch" aria-checked={value} class="switch" onClick={() => onValue(!value)}><span>{label}{detail && <><br /><span class="tiny muted">{detail}</span></>}</span><i aria-hidden="true" /></button>;

export interface Option { id: string; label: string; detail?: string; icon?: IconName; colour?: string }
/** Search box with a list. Recents come first when the caller puts them first. */
export function Picker({ label, options, onPick, onQuery, auto, empty = 'Nothing found.', placeholder = 'Search' }: { label: string; options: Option[]; onPick: (id: string) => void; onQuery?: (q: string) => void; auto?: boolean; empty?: Kids; placeholder?: string }) {
  const [q, setQ] = useState(''), [at, setAt] = useState(0), id = useId(), ref = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null);
  const list = onQuery ? options : options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  useEffect(() => { if (auto) ref.current?.focus(); }, []);
  useEffect(() => { box.current?.children[at]?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return <div class="picker"><input ref={ref} class="in" role="combobox" aria-label={label} aria-expanded="true" aria-controls={id} aria-activedescendant={list[at] ? `${id}-${at}` : undefined} autocomplete="off" placeholder={placeholder} value={q}
    onInput={e => { setQ(e.currentTarget.value); setAt(0); onQuery?.(e.currentTarget.value); }}
    onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(at + 1, list.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(at - 1, 0)); } else if (e.key === 'Enter' && list[at]) { e.preventDefault(); onPick(list[at].id); } }} />
    <div class="options" role="listbox" id={id} aria-label={label} ref={box}>{list.map((o, i) => <div role="option" id={`${id}-${i}`} key={o.id} aria-selected={i === at} onClick={() => onPick(o.id)}>{o.icon && <Tile icon={o.icon} colour={o.colour} />}<span class="grow">{o.label}{o.detail && <><br /><span class="tiny muted">{o.detail}</span></>}</span></div>)}</div>
    {!list.length && <p class="muted small" role="status">{empty}</p>}</div>;
}

// ---------- sheet ----------
/** What was on screen leaves by itself: a picture of it, that can't be pressed or read out. The real one is gone at once, so nothing waits. */
function ghost(d: HTMLElement): void {
  if (calm() || !d.isConnected) return; const g = document.createElement('div'); g.className = `${d.className} ghost`; g.inert = true; g.setAttribute('aria-hidden', 'true'); g.style.cssText = d.style.cssText; g.append(...[...d.childNodes].map(n => n.cloneNode(true))); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  const sheet = d.matches('.sheet'), veil = sheet ? document.createElement('div') : null; if (veil) { veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true'); } const to = sheet ? document.body : d.parentElement!; if (veil) to.append(veil); to.append(g); setTimeout(() => { g.remove(); veil?.remove(); }, 230);
}
/** From below on phones, centred on a laptop. The browser keeps focus inside and gives it back after. */
export function Sheet({ title, onClose, dirty, children, footer, wide, cls = '' }: { cls?: string; title: string; onClose: () => void; dirty?: boolean; children: Kids; footer?: Kids; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), back = useRef<Element | null>(null), [ask, setAsk] = useState(false), id = useId();
  useEffect(() => {
    back.current = document.activeElement; const d = ref.current!; if (!d.open) d.showModal(); openForms.value++;
    const first = d.querySelector<HTMLElement>('[autofocus],.in-sheet input,.in-sheet textarea'); if (!d.contains(document.activeElement) || document.activeElement === d.querySelector('header button')) first?.focus();
    // Back to where the user was, but never away from a field they have moved to already.
    return () => { openForms.value--; ghost(d); const now = document.activeElement as HTMLElement | null, moved = now && now !== document.body && !d.contains(now) && now !== back.current; if (d.open) d.close(); if (!moved) (back.current as HTMLElement | null)?.focus?.(); else if (document.activeElement !== now) now.focus(); };
  }, []);
  const close = (): void => { if (dirty) setAsk(true); else onClose(); };
  // The sheet follows the finger from its top edge. A pull of a third, or a flick, puts it away; anything less lets it settle back.
  const pull = useRef<{ y: number; at: number; t: number } | null>(null), shift = (y: number, ease = ''): void => { const d = ref.current; if (d) { d.style.transition = ease; d.style.transform = y > 0 ? `translateY(${y}px)` : ''; } };
  const down = (e: PointerEvent): void => { if (e.button || innerWidth >= 600 || (e.target as HTMLElement).closest('button,a')) return; pull.current = { y: e.clientY, at: 0, t: e.timeStamp }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const drag = (e: PointerEvent): void => { const p = pull.current; if (p) { p.at = Math.max(0, e.clientY - p.y); shift(p.at); } };
  const drop = (e: PointerEvent): void => { const p = pull.current; pull.current = null; if (!p) return; const fast = p.at > 24 && p.at / Math.max(1, e.timeStamp - p.t) > 0.6; if (p.at > (ref.current?.offsetHeight ?? 600) / 3 || fast) { if (dirty) shift(0, 'transform 240ms cubic-bezier(.22,1,.36,1)'); close(); } else shift(0, 'transform 240ms cubic-bezier(.22,1,.36,1)'); };
  const left = useRef(leaving.value); useEffect(() => { if (left.current !== leaving.value) { left.current = leaving.value; close(); } }, [leaving.value]);
  return <dialog ref={ref} class={`sheet ${wide ? 'wide' : ''} ${cls}`} aria-labelledby={id} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === ref.current) close(); }}>
    <header onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}><h2 id={id}>{title}</h2><IconButton label="Close" icon="x" onClick={close} /></header>
    <div class="in-sheet">{children}</div>
    {ask ? <footer><p class="strong" role="alert" ref={e => { e?.style.setProperty('flex-basis', '100%'); }}>Keep editing or discard?</p><Button onClick={onClose} kind="danger">Discard</Button><Button kind="main" onClick={() => setAsk(false)}>Keep editing</Button></footer> : footer && <footer>{footer}</footer>}
  </dialog>;
}
/** How many forms are open. An update never reloads the app while this is above 0. */
export const openForms = signal(0);
/** Goes up when the page under an open sheet has changed: the sheet closes, or asks first when something typed would be lost. */
export const leaving = signal(0);

// ---------- snackbar ----------
interface Snack { id: number; text: string; undo?: () => Promise<void> | void; action?: string }
const snacks = signal<Snack[]>([]); let snackId = 0;
export function toast(text: string, undo?: Snack['undo'], action = 'Undo'): void { snacks.value = [{ id: ++snackId, text, undo, action }]; }
let shown: HTMLElement | null = null; const leave = (e: HTMLElement | null): void => { if (!e && shown) ghost(shown); shown = e; };
export function Snackbar() {
  const s = snacks.value[0], ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!s) return; const el = ref.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    try { el?.hidePopover?.(); } catch { /* not open yet */ } try { el?.showPopover?.(); } catch { /* old browser: plain positioning is enough */ }
    let left = 8000, last = Date.now(); const t = setInterval(() => { const n = Date.now(); if (!el?.matches(':focus-within,:hover')) left -= n - last; last = n; if (left <= 0) snacks.value = snacks.value.filter(x => x.id !== s.id); }, 250);
    return () => clearInterval(t);
  }, [s?.id]);
  return <div class="snacks" ref={ref} popover="manual"><div role="status" aria-live="polite">{s && <div class="snack" key={s.id} ref={leave}><span class="grow">{s.text}</span>{s.undo && <button type="button" onClick={() => { snacks.value = []; void s.undo!(); }}>{s.action}</button>}</div>}</div></div>;
}

// ---------- states ----------
export function SyncMark({ waiting, attention, phase, last }: { waiting: number; attention: number; phase: string; last: number | null }) {
  const busy = phase === 'working' && !waiting && !attention, [icon, text, warn]: [IconName, string, boolean] = phase === 'deleting' || phase === 'gone' ? ['triangle-alert', 'Deleted elsewhere', true]
    : attention ? ['triangle-alert', `Needs attention (${attention})`, true]
    : waiting ? [phase === 'offline' ? 'cloud-off' : 'cloud-upload', `Saved here · Waiting (${waiting})`, false]
    : phase === 'quota' ? ['cloud-off', 'Daily limit reached', true] : phase === 'refused' ? ['triangle-alert', "Can't reach your records", true]
    : last ? ['cloud-check', 'Synced', false] : ['cloud', 'Saved here', false];
  return <span class={`sync ${warn ? 'warn' : ''} ${busy ? 'busy' : ''}`} role="status"><Icon name={icon} /><span>{text}</span></span>;
}
export const Remind = ({ icon = 'info', children }: { icon?: IconName; children: Kids }) => <p class="remind"><Icon name={icon} /><span>{children}</span></p>;
export const Empty = ({ children, action }: { children: Kids; action?: Kids }) => <div class="empty"><p class="muted">{children}</p>{action}</div>;
/** Shapes appear only after 300 ms, so quick loads never flicker. */
export function Loading({ rows = 3 }: { rows?: number }) {
  const [show, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), 300); return () => clearTimeout(t); }, []);
  return <div class="stack" role="status" aria-label="Loading">{show && Array.from({ length: rows }, (_, i) => <div class={`shape ${i ? 't' : 'b'}`} />)}</div>;
}
export function PromptCard({ icon = 'info', text, action, onSnooze, onDismiss }: { icon?: IconName; text: string; action: Kids; onSnooze: (days: number) => void; onDismiss: () => void }) {
  const [pick, setPick] = useState(false);
  return <div class="card prompt"><div class="rowx"><Icon name={icon} /><p class="grow">{text}</p></div><div class="foot">{pick
    ? <>{([['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]] as [string, number][]).map(([t, d]) => <Button small onClick={() => onSnooze(d)}>{t}</Button>)}</>
    : <>{action}<Button small onClick={() => setPick(true)}>Snooze</Button><Button small onClick={onDismiss}>Dismiss</Button></>}</div></div>;
}
/** One thing that needs attention: the words, the one action, and "Later" in its menu. */
export const PromptRow = ({ icon = 'info', text, action, later }: { icon?: IconName; text: string; action: Kids; later: MenuRow[] }) => <div class="promptrow"><Icon name={icon} /><p>{text}</p><div class="acts2">{action}<Menu small label={`More for: ${text}`} items={later} /></div></div>;
/** Mood and energy: five equal steps, the ends named. A second press takes the answer back. */
export const Feel = ({ name, value, onValue, said }: { name: string; value: number | null; onValue: (v: number | null) => void; /** What was chosen stands in words beside the name. */ said?: boolean }) => <div class={`feel ${said ? 'said' : ''}`}><span class="lab" aria-hidden="true">{name}{said && <small>{value ? FEEL[value - 1] : 'Not logged'}</small>}</span><div role="radiogroup" aria-label={name} onKeyDown={radioKeys}>{FEEL.map((x, i) => <button type="button" key={x} role="radio" aria-checked={value === i + 1} aria-label={`${i + 1}, ${x}`} tabIndex={value === i + 1 || (value === null && i === 0) ? 0 : -1} onClick={e => onValue(value === i + 1 && e.detail > 0 ? null : i + 1)}>{i + 1}</button>)}</div>{!said && <div class="ends" aria-hidden="true"><span>Low</span><span>High</span></div>}</div>;
export const MOODS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const MOUTHS = ['M11 24c3-5 9-5 12 0', 'M12 23c3-3 7-3 10 0', 'M12 22h10', 'M12 20c3 3 7 3 10 0', 'M11 19c3 6 9 6 12 0'];
/** Mood as five faces, each with its word. The one that was chosen can be pressed again to take it back. */
export const Faces = ({ value, onValue }: { value: number | null; onValue: (v: number | null) => void }) => <div class="faces" role="radiogroup" aria-label="Mood" onKeyDown={radioKeys}>{MOODS.map((x, i) => <button type="button" key={x} role="radio" aria-checked={value === i + 1} aria-label={`${i + 1}, ${x}`} tabIndex={value === i + 1 || (value === null && i === 0) ? 0 : -1} onClick={e => onValue(value === i + 1 && e.detail > 0 ? null : i + 1)}><svg viewBox="0 0 34 34" width={30} height={30} fill="none" stroke="currentColor" stroke-width={2.2} stroke-linecap="round" aria-hidden="true"><circle cx={17} cy={17} r={14} /><path d={`M12.5 13v1M21.5 13v1${MOUTHS[i]}`} /></svg><span>{x}</span></button>)}</div>;
export class ErrorBoundary extends Component<{ children: Kids; onError?: (name: string) => void; resetKey?: string }, { err: Error | null }> {
  override state = { err: null as Error | null };
  static override getDerivedStateFromError(err: Error) { return { err }; }
  override componentDidCatch(err: Error) { this.props.onError?.(err.name); }
  override componentDidUpdate(p: { resetKey?: string }) { if (p.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: null }); }
  override render() {
    const { err } = this.state; if (!err) return this.props.children;
    return <Card title="This screen stopped working"><div class="stack"><p>Your entries are safe on this device. The rest of Jarvis still works.</p><div class="actions"><Button kind="main" onClick={() => this.setState({ err: null })}>Try again</Button><a class="btn" href="#/">Go home</a>
      <Button onClick={() => void navigator.clipboard?.writeText(`${err.name} at ${location.hash.split('?')[0]!.replace(/\/[^/]*[_\d][^/]*/g, '/…')} v${__APP_VERSION__}`)}>Copy details</Button></div></div></Card>;
  }
}
/** The four pages of Today, always in the same place. */
export const Tabs = ({ items, current, label }: { items: [string, string][]; current: string; label: string }) => <nav class="tabs" aria-label={label}>{items.map(([h, t]) => <a key={h} href={h} aria-current={h === current ? 'page' : undefined}>{t}</a>)}</nav>;
export const saidDate = (d: string, today: string): string => (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : d === addDays(today, 1) ? 'Tomorrow' : d.slice(0, 4) === today.slice(0, 4) ? dateMid(d) : dateYear(d));
