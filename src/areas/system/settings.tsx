// Settings (15-Design-System, section 6) and "More".
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Card, Headline, IconButton, Item, Loading, Menu, NavRow, NumberField, Remind, Segmented, Sheet, Switch, TextField, toast } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { chooseDevice, deviceKind, online, signOut, sync, syncNow, uid } from '../../app/boot';
import { HeadActions, keysOn, setKeys, SyncNow } from '../../app/shell';
import { backOf } from '../../app/map';
import { href } from '../../app/router';
import { dark, scene, setScene, setTheme, theme, type Theme } from '../../app/theme';
import { SCENES, type SceneName } from '../../rules/look';
import { offlineReady } from '../../app/update';
import { isInstalled, type DeviceKind } from '../../auth/local';
import type { LogRow } from '../../data/db';
import { save, store, useTypes } from '../shared/data';
import { allAreas, areas, newArea, setSettings, settings } from '../shared/settings';
import { closeSheet, openSheet } from '../shared/sheets';
import { FIELD_ON, setPrefs } from '../shared/parts';
import { HOME_FIXED, HOME_PARTS, homeHidden, homeOrder } from '../../rules/home';
import { ACTIONS, VISITS, type DayKind } from '../../rules/day';
import { randomId } from '../../data/store';
import { localDay, localTime } from '../../rules/dates';
import { clock, dateShort, group, plural } from '../../rules/format';
import { lastBackup } from './backup-due';

const KINDS: [DeviceKind, string][] = [['phone', 'Phone'], ['tablet', 'Tablet'], ['laptop', 'Laptop']];
const PAGES: [id: string, name: string, icon: IconName, say: () => string][] = [
  ['appearance', 'Appearance', 'palette', () => ({ day: 'Follows the day', device: 'As the device', light: 'Light', dark: 'Dark' })[theme.value]], ['today', 'Today screen', 'sun', () => { const n = settings().prefs?.hide?.length ?? 0; return n ? `${n} hidden` : ''; }], ['words', 'Words Jarvis knows', 'list-checks', () => { const n = Object.keys(settings().prefs?.dayWords ?? {}).length; return n ? `${n} of your own` : ''; }], ['tracking', 'Tracking', 'ruler', () => ''],
  ['device', 'Device and sync', 'smartphone', () => (store.waiting.value ? `${plural(store.waiting.value, 'entry', 'entries')} waiting` : sync?.phase.value === 'idle' ? 'Synced' : '')], ['data', 'Data and backup', 'download', () => ''], ['privacy', 'Privacy', 'lock', () => ''], ['about', 'About', 'info', () => `Version ${__APP_VERSION__}`],
];
/** An index of groups, each on a page of its own. */
export function Settings({ parts }: { parts: string[] }) {
  const ready = useTypes(['settings', 'day', 'goal', 'habit']), at = PAGES.find(p => p[0] === parts[0]); if (!ready) return <Loading />;
  if (!at) return <><Headline date="Settings" main="" back={backTo('settings')} actions={<HeadActions />} /><Card><nav aria-label="Settings">{PAGES.map(([id, name, icon, say]) => <NavRow key={id} href={href(`settings/${id}`)} icon={icon} name={name} status={say() || undefined} />)}</nav></Card></>;
  const body = { appearance: <Look />, today: <TodayParts />, words: <Words />, tracking: <Tracking />, device: <Device />, data: <Data />, privacy: <Privacy />, about: <About /> }[at[0]]; return <><Headline date={at[1]} main="" back={backTo(`settings/${at[0]}`)} actions={<HeadActions />} /><div class="narrow stack">{body}</div></>;
}
export const backTo = (path: string) => { const b = backOf(path); return b && { href: href(b.path), name: b.name, up: b.up }; };
const LOOKS: [Theme, string, string][] = [['day', 'Follows the day', 'Light until 6 pm, evening colours until 4 am'], ['device', 'Same as the device', 'As your phone or laptop is set'], ['light', 'Light', 'At every hour'], ['dark', 'Dark', 'Evening colours at every hour']];
const SCENE_SAY: Record<SceneName, string> = { river: 'Green water, a boat that crosses during the day', gulmohar: 'Red blossom on a warm sky', lotus: 'Pink flowers on a still pond', monsoon: 'Rain over green fields' };
const Look = () => <><Card title="Colours"><div class="rows" role="radiogroup" aria-label="Colours">{LOOKS.map(([k, n, d]) => <button type="button" role="radio" key={k} class="radio" aria-checked={theme.value === k} onClick={() => setTheme(k)}><i aria-hidden="true" /><span>{n}<small>{d}</small></span></button>)}</div></Card>
  <Card title="Scene"><p class="small muted">Behind the top of Money, Body and Mind, with its own colours for the main cards. On all your devices.</p><div class="scenes" role="radiogroup" aria-label="Scene">{SCENES.map(([k, n]) => <button type="button" role="radio" key={k} aria-checked={scene.value === k} onClick={() => { const was = scene.value; setScene(k); void save(setPrefs(p => ({ ...p, scene: k })), `Scene: ${n}.`).catch(() => setScene(was)); }}><img src={`${import.meta.env.BASE_URL}art/scenes/${k}-${dark.value ? 'evening' : 'day'}.svg`} alt="" width={160} height={96} draggable={false} /><b>{n}</b><small>{SCENE_SAY[k]}</small></button>)}</div></Card></>;
function Tracking() {
  const [glass, setGlass] = useState<number | null>(null), g = glass ?? settings().glassMl ?? 250;
  return <><Card title="Water"><NumberField label="Glass size" unit="ml" value={g} step={50} min={50} max={2000} onValue={v => { setGlass(v); if (v && v >= 50 && v <= 2000) void setSettings(d => ({ ...d, glassMl: Math.round(v) })); }} hint="Every water button adds this much." /></Card><AreaEditor /><OwnFields /></>;
}
function Device() {
  const kind = deviceKind.value ?? 'phone', [ask, setAsk] = useState(false), wait = store.waiting.value;
  return <><Card title="This device"><div class="stack"><Segmented label="This device is a" showLabel value={kind} onValue={k => chooseDevice(k)} options={KINDS} /><p class="small muted">{kind === 'laptop' ? 'Locks after 2 hours without use and removes your records from this device.' : 'Stays signed in. Your screen lock protects Jarvis.'}</p>
      {!isInstalled() && <InstallHelp />}<Switch label="Single-key shortcuts" detail="On a keyboard. Press ? for the list" value={keysOn.value} onValue={setKeys} /></div></Card>
    <Card title="Sync" aside={<SyncNow />}><p class="small muted">{sync?.lastDone.value ? `Last synced at ${clock(localTime(new Date(sync.lastDone.value)))}` : 'Not synced since Jarvis was opened'}</p><NavRow href={href('sync')} icon="cloud-upload" name="Waiting entries" status={store.attention.value ? `${store.attention.value} need attention` : String(wait)} /><div class="actions foot"><Button small icon="refresh-cw" onClick={() => void syncNow().then(() => toast(sync?.phase.value === 'idle' ? 'Synced.' : "Couldn't sync now. Your entries are saved here."))}>Sync now</Button></div></Card>
    <Card title="Set-up check"><SetupCheck /></Card>
    <Card title="Sign out">{ask ? <div class="stack"><p role="alert">{plural(wait, 'entry is', 'entries are')} still waiting to sync. Sync first, or {wait === 1 ? 'it goes' : 'they go'} only when you sign in here again.</p><div class="actions"><Button onClick={() => setAsk(false)}>Stay signed in</Button><Button kind="danger" onClick={() => void signOut()}>Sign out anyway</Button></div></div> : <Button icon="log-out" onClick={() => (wait ? setAsk(true) : void signOut())}>Sign out</Button>}</Card></>;
}
const Data = () => <><Card title="Backup"><NavRow href={href('backup')} icon="download" name="Backup and restore" status={lastBackup() ? `Last on ${dateShort(lastBackup()!)}` : 'None yet'} /></Card>
  <Card title="Delete everything"><p class="small">Removes your sign-in and every record: money, health, notes, pictures and earlier versions, in the database and on all your devices. You are asked for a backup, a new sign-in and a word before anything is removed.</p><a class="btn danger foot" href={href('erase')}><Icon name="triangle-alert" small />Delete account and data</a></Card></>;
const PRIVACY: [string, string[]][] = [['Where records are kept', ['Records are kept in your own Firebase project in Mumbai, behind your Google sign-in. Google holds them under its own terms. Jarvis does not encrypt them separately.']], ['This device', ['Other sites on ritangkar.github.io share this address. A fault in one of them could expose records saved on this device.']], ['Backups', ['Backup files are not encrypted.']], ['Speech', ['The microphone button uses the speech service of your browser. Its maker, for example Google or Apple, may receive the sound to turn it into text. Jarvis keeps only the text.']], ['Tracking', ['No analytics, ads or trackers.', "GitHub sees that the app's files were opened, as with any website. It gets no records."]]];
const Privacy = () => <Card>{PRIVACY.map(([h, l]) => <section class="grp" key={h}><h2 class="grp-h">{h}</h2>{l.map(t => <p key={t}>{t}</p>)}</section>)}</Card>;
function About() {
  const [log, setLog] = useState<LogRow[] | null>(null), text = (log ?? []).map(l => `${new Date(l.at).toISOString()} ${l.app} ${l.screen || 'home'} ${l.code}`).join('\n');
  return <><Card title="This version"><p>Version {__APP_VERSION__} ({__COMMIT__}), {dateShort(localDay(new Date(__BUILT_AT__)))} {__BUILT_AT__.slice(0, 4)}</p><p class="small muted">Food values are typical or estimated. Labels, recipes and brands differ.</p><p class="small muted">Includes Instrument Sans (SIL Open Font Licence) and Lucide icons (ISC licence). The scenes, the flowers and lamps, the jug, the habits, the plates and the banners are original work for Jarvis.</p></Card>
    <Card title="For finding faults"><button type="button" class="link" onClick={() => void store.events().then(setLog)}>Technical list</button>{log && <div class="stack-s"><p class="muted">The last {log.length} technical events. Codes only, no records.</p><textarea class="in" readOnly rows={8} aria-label="Technical list" value={text} /><Button small icon="copy" onClick={() => void navigator.clipboard?.writeText(text).then(() => toast('Copied.'))}>Copy</Button></div>}</Card></>;
}
export const InstallHelp = () => { const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); return <Remind icon="smartphone">{ios ? 'To add Jarvis to your Home Screen: in Safari press Share, then Add to Home Screen.' : 'To install Jarvis: open the browser menu, then Install app or Add to Home screen.'}</Remind>; };

const INSIDE: [string, string, string][] = [['goal', 'Top goal', 'Under Last 7 days'], ['journal', 'Journal line', 'In How was today?'], ['focus', 'Focus', 'First group of the whole plan']], WHEN: Record<string, string> = { feel: 'From 6 pm', tomorrow: 'From 6 pm', changed: 'Until 6 pm', attention: 'Late bills and sync problems stand above the habits' };
/** Which parts Today has, and in what order. A choice made before version 5 is read under the new names, and written that way with the next change. */
function TodayParts() {
  const off = homeHidden(settings().prefs?.hide), all = homeOrder(settings().prefs?.order), name = (k: string): string => HOME_PARTS.find(p => p[0] === k)![1];
  const flip = (k: string, n: string, v: boolean): void => void save(setPrefs(p => ({ ...p, hide: ((now: string[]) => (v ? now.filter(x => x !== k) : [...new Set([...now, k])]))(homeHidden(p.hide)) })), v ? `${n}: shown on Today.` : `${n}: hidden on Today. The page stays.`), move = (from: number, to: number): void => { const l = [...all], [x] = l.splice(from, 1); l.splice(to, 0, x!); void save(setPrefs(p => ({ ...p, order: l })), `${name(x!)} moved.`); };
  return <><Card title="At the top"><p class="small muted">These always come first, in this order. Without the picture Today has a plain heading.</p>{HOME_FIXED.map(([k, n]) => <Switch key={k} label={n} value={!off.includes(k)} onValue={v => flip(k, n, v)} />)}</Card>
    <Card title="Parts and their order"><p class="small muted">On a wide screen the parts share two columns, in this order.</p><Sortable items={all.map(k => ({ id: k, name: name(k), row: <Switch label={name(k)} detail={WHEN[k]} value={!off.includes(k)} onValue={v => flip(k, name(k), v)} /> }))} onMove={move} /></Card>
    <Card title="Optional parts">{INSIDE.map(([k, n, d]) => <Switch key={k} label={n} detail={d} value={!off.includes(k)} onValue={v => flip(k, n, v)} />)}</Card></>;
}
const WORD_KINDS: [DayKind, string][] = [['task', 'Task'], ['appointment', 'Appointment'], ['note', 'Note']];
/** How the box on home reads, and the owner's own words for it. */
function Words() {
  const own = settings().prefs?.dayWords ?? {}, list = Object.entries(own).sort(([a], [b]) => a.localeCompare(b)), [word, setWord] = useState(''), [kind, setKind] = useState<DayKind>('task'), [err, setErr] = useState<string | null>(null);
  const add = (): void => { const w = word.trim().toLowerCase().replace(/\s+/g, ' '); if (!w) { setErr('Type a word first.'); return; } if (!(w in own) && list.length >= 200) { setErr('You have 200 words. Remove one first.'); return; } void save(setPrefs(p => ({ ...p, dayWords: { ...p.dayWords, [w]: kind } })), `"${w}" is ${kind === 'appointment' ? 'an' : 'a'} ${kind} now.`); setWord(''); setErr(null); };
  return <><Card title="How this works"><div class="stack-s"><p>Type or say your day in the box on Today, as you would tell a friend. Commas, new lines and "and" start the next thing. You check each one, and nothing is saved until you press Add.</p>
      <ul class="plainlist"><li>"call Sam at 9" is a task for today. An hour without am or pm is a guess with a question mark: press it to switch.</li><li>"dentist Friday 4 pm" is an appointment.</li><li>"call mom in the evening" is for that part of the day. "in 2 hours" counts from now.</li><li>"half past six", "quarter to ten" and "10:30 to 11:30" are times too.</li><li>"finished the report" ticks the open task or habit that fits.</li><li>"paid electricity bill" ticks only a task about paying it. No payment is recorded, and the bill in Money stays as it is.</li><li>"idea for a new app" is a note.</li><li>"note the wifi password changed" is a note.</li><li>"urgent", "asap" and "important" give a task high priority.</li></ul>
      <p class="small muted">It works with rules on this device, without AI. Money, food, water and sleep are not logged from here: "spent 250 on auto" stays a note.</p></div></Card>
    <Card title="Your own words" aside={list.length ? String(list.length) : undefined}><p class="small muted">What starts with one of these is always read this way.</p>{list.length > 0 && <div class="rows">{list.map(([w, k]) => <Item key={w} title={w} detail={WORD_KINDS.find(x => x[0] === k)?.[1]}><IconButton label={`Remove ${w}`} icon="x" onClick={() => void save(setPrefs(p => { const d = { ...p.dayWords }; delete d[w]; return { ...p, dayWords: d }; }), `"${w}" removed.`)} /></Item>)}</div>}
      <form class="stack-s foot" onSubmit={e => { e.preventDefault(); add(); }}><TextField label="Word" value={word} onValue={v => { setWord(v.slice(0, 40)); setErr(null); }} placeholder="For example: standup" error={err} /><Segmented label="Is always a" showLabel value={kind} onValue={setKind} options={WORD_KINDS} /><div><Button type="submit">Add the word</Button></div></form></Card>
    <Card title="Words that start a task"><p class="wordlist">{ACTIONS.join(', ')}</p></Card><Card title="Words that make an appointment"><p class="wordlist">{VISITS.join(', ')}</p><p class="small muted">With a time. Without one it is a task.</p></Card></>;
}
/** Rows that can be dragged by their handle. A press on the handle, or Enter, offers the same without dragging. */
export function Sortable({ items, onMove }: { items: { id: string; name: string; row: ComponentChildren }[]; onMove: (from: number, to: number) => void }) {
  const box = useRef<HTMLUListElement>(null), [drag, setDrag] = useState<{ from: number; to: number; y: number } | null>(null), start = useRef(0);
  const at = (y: number): number => { const l = [...(box.current?.children ?? [])]; const n = l.findIndex(e => { const r = e.getBoundingClientRect(); return y < r.top + r.height / 2; }); return n < 0 ? l.length - 1 : n; };
  return <ul class="sortable" ref={box}>{items.map((x, i) => <li key={x.id} class={drag?.from === i ? 'moving' : drag && drag.to === i ? 'spot' : ''}><span class="handle" onPointerDown={e => { if (e.button) return; start.current = e.clientY; }} onPointerMove={e => { if (!start.current || (!drag && Math.abs(e.clientY - start.current) < 6)) return; e.preventDefault(); /* Only a real drag takes the pointer: a plain press belongs to the menu. */ if (!drag) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDrag({ from: i, to: at(e.clientY), y: e.clientY }); }} onPointerUp={() => { start.current = 0; if (drag && drag.to !== drag.from) onMove(drag.from, drag.to); setDrag(null); }} onPointerLeave={() => { if (!drag) start.current = 0; }} onPointerCancel={() => { start.current = 0; setDrag(null); }}><Menu label={`Move ${x.name}`} icon="grip-vertical" off={Boolean(drag)} items={[...(i > 0 ? [{ label: 'Move up', onClick: () => onMove(i, i - 1) }] : []), ...(i < items.length - 1 ? [{ label: 'Move down', onClick: () => onMove(i, i + 1) }] : [])]} /></span><div class="grow">{x.row}</div></li>)}</ul>;
}
/** Fields the owner adds to documents, things and projects. Text only, so nothing else can break. */
function OwnFields() {
  const l = settings().prefs?.fields ?? [], [on, setOn] = useState('document'), [name, setName] = useState('');
  return <Card title="Your own fields" aside={l.length ? String(l.length) : undefined}><p class="small muted">They appear under More when you add or edit a record.</p>{l.length > 0 && <div class="rows">{l.map(f => <Item key={f.id} title={f.label} detail={FIELD_ON.find(x => x[0] === f.on)?.[1]}><IconButton label={`Remove ${f.label}`} icon="x" onClick={() => void save(setPrefs(p => ({ ...p, fields: (p.fields ?? []).filter(x => x.id !== f.id) })), `${f.label} removed. What was typed stays in the records.`)} /></Item>)}</div>}
    <form class="stack-s" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n || l.some(f => f.on === on && f.label.toLowerCase() === n.toLowerCase()) || l.length >= 30) return; void save(setPrefs(p => ({ ...p, fields: [...(p.fields ?? []), { id: `f${randomId(6)}`, on, label: n }] })), `${n} added.`); setName(''); }}><Segmented label="For" value={on} onValue={setOn} options={FIELD_ON} /><div class="rowx"><input class="in grow" aria-label="New field" placeholder="For example: Colour" value={name} maxLength={40} onInput={e => setName(e.currentTarget.value)} /><Button type="submit">Add the field</Button></div></form></Card>;
}
function AreaEditor() {
  const [name, setName] = useState(''), list = areas();
  const put = (f: (a: ReturnType<typeof allAreas>) => ReturnType<typeof allAreas>, said: string): Promise<unknown> => save(setSettings(s => ({ ...s, areas: f(structuredClone(allAreas())) })), said);
  const add = (): void => { const n = name.trim(); if (!n) return; if (allAreas().some(a => a.name.toLowerCase() === n.toLowerCase() && !a.archived)) { toast('You already have that area.'); return; } void put(a => [...a, newArea(n, Math.max(-1, ...a.map(x => x.order)) + 1)], `${n} added.`); setName(''); };
  const move = (from: number, to: number): void => { const ids = list.map(a => a.id), [x] = ids.splice(from, 1); ids.splice(to, 0, x!); void put(a => a.map(y => (ids.includes(y.id) ? { ...y, order: ids.indexOf(y.id) } : y)), 'Moved.'); };
  return <Card title="Life areas"><p class="small muted">Used for goals, habits and the balance wheel. Press one to change it.</p><Sortable items={list.map(a => ({ id: a.id, name: a.name, row: <Item onClick={() => openSheet(() => <AreaForm id={a.id} was={a.name} put={put} />)} title={a.name} /> }))} onMove={move} />
    <form class="rowx foot" onSubmit={e => { e.preventDefault(); add(); }}><input class="in grow" aria-label="New area" placeholder="New area" value={name} maxLength={40} onInput={e => setName(e.currentTarget.value)} /><Button type="submit">Add</Button></form></Card>;
}
function AreaForm({ id, was, put }: { id: string; was: string; put: (f: (a: ReturnType<typeof allAreas>) => ReturnType<typeof allAreas>, said: string) => Promise<unknown> }) {
  const [name, setName] = useState(was), g = store.all('goal').filter(x => x.data.area === id).length, h = store.all('habit').filter(x => x.data.area === id).length, used = [g ? plural(g, 'goal') : '', h ? plural(h, 'habit') : ''].filter(Boolean).join(' and ');
  const ok = (): void => { const n = name.trim(); if (n) void put(x => x.map(y => (y.id === id ? { ...y, name: n } : y)), 'Renamed.'); closeSheet(); };
  return <Sheet title="Life area" dirty={name !== was} onClose={closeSheet} footer={<><Button kind="danger" onClick={() => { void put(x => x.map(y => (y.id === id ? { ...y, archived: true } : y)), `${was} removed.${used ? ` Its ${used} stay.` : ''}`); closeSheet(); }}>Delete</Button><Button kind="main" onClick={ok}>Save</Button></>}><TextField label="Name" auto value={name} onValue={setName} onEnter={ok} /><p class="small muted">{used ? `${used[0]!.toUpperCase()}${used.slice(1)} use this area. They stay if you delete it, and show under Other.` : 'Nothing uses this area.'}</p></Sheet>;
}
function SetupCheck() {
  const [kept, setKept] = useState<boolean | null>(null); useEffect(() => { void navigator.storage?.persisted?.().then(setKept, () => {}); }, []);
  const p = sync?.phase.value ?? 'never', ms = sync?.clockGap.value ?? null, gap = ms === null ? null : Math.round(Math.abs(ms) / 60000);
  const rows: [boolean | null, string, string][] = [
    [uid.value ? true : false, 'Signed in', 'With your Google account'], [p === 'idle' ? true : p === 'refused' ? false : null, 'Database', p === 'idle' ? 'Reachable, and only for you' : p === 'refused' ? 'It refused this account. Repeat Part C of the set-up guide' : online.value ? 'Not checked yet' : 'Offline now'],
    [offlineReady.value || null, 'Opens without internet', offlineReady.value ? 'Yes' : 'Getting ready'], [kept, 'Kept by this browser', kept ? 'Yes' : 'The browser may clear it when space runs low. Installing Jarvis helps'], [gap === null ? null : gap <= 5, 'Clock', gap === null ? 'Compared with Google when the next entry syncs' : gap <= 5 ? 'Right, compared with Google' : `About ${group(gap)} minutes off. Correct the time on this device`],
  ], bad = rows.filter(r => r[0] === false), good = rows.filter(r => r[0]).length, [open, setOpen] = useState(false), show = (l: typeof rows) => <div class="rows">{l.map(([ok, t, d]) => <Item key={t} icon={ok ? 'circle-check' : ok === false ? 'triangle-alert' : 'info'} title={t} detail={d} />)}</div>;
  return <>{bad.length > 0 && show(bad)}<button type="button" class="showmore" aria-expanded={open} onClick={() => setOpen(!open)}><span class="rowx"><Icon name={bad.length ? 'triangle-alert' : 'circle-check'} small />{good === rows.length ? `All ${rows.length} checks passed` : `${good} of ${rows.length} checks passed`}</span><Icon name={open ? 'chevron-up' : 'chevron-down'} small /></button>{open && show(rows.filter(r => r[0] !== false))}</>;
}
