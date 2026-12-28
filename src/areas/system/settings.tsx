// Settings (15-Design-System, section 6) and "More".
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Headline, IconButton, Item, Loading, NumberField, Remind, Segmented, Switch, toast } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { chooseDevice, deviceKind, online, signOut, sync, syncNow, uid } from '../../app/boot';
import { keysOn, setKeys, SyncNow } from '../../app/shell';
import { setTheme, theme, type Theme } from '../../app/theme';
import { offlineReady } from '../../app/update';
import { isInstalled, type DeviceKind } from '../../auth/local';
import type { LogRow } from '../../data/db';
import { save, store, today, useTypes } from '../shared/data';
import { allAreas, areas, newArea, setSettings, settings } from '../shared/settings';
import { FIELD_ON, setPrefs } from '../shared/parts';
import { randomId } from '../../data/store';
import { addDays, localDay, localTime } from '../../rules/dates';
import { clock, dateShort, group, plain, plural } from '../../rules/format';

type Way = [path: string, title: string, icon: IconName];
export const MORE: [string, Way[]][] = [
  ['Every day', [['calendar', 'Calendar', 'calendar'], ['habits', 'Habits', 'repeat'], ['lists', 'Lists', 'list-checks'], ['mind/notes', 'Notes', 'file-text'], ['mind/journal', 'Journal', 'book-open']]],
  ['Life', [['household', 'Household', 'house'], ['travel', 'Travel', 'map'], ['life/people', 'People', 'users'], ['profile/documents', 'Documents', 'id-card'], ['life/timeline', 'Timeline', 'flag']]],
  ['Progress', [['mind/goals', 'Goals', 'target'], ['mind/reviews', 'Reviews', 'chart-line'], ['learn', 'Learning', 'graduation-cap'], ['insights', 'Insights', 'lightbulb'], ['work', 'Work', 'briefcase'], ['views', 'Views', 'image']]],
  ['Records', [['profile', 'Profile', 'user'], ['bin', 'Bin', 'trash-2'], ['backup', 'Backup', 'download']]],
  ['Jarvis', [['settings', 'Settings', 'settings'], ['search', 'Search', 'search'], ['capabilities', 'Capabilities', 'shield-check'], ['handoff', 'Handoff to Claude', 'message-square']]],
];
export const More = () => <><Headline main="More." /><nav aria-label="All areas" class="cols even">{MORE.map(([group, ways]) => <Card key={group} title={group}><div class="rows">{ways.map(([p, t, i]) => <Item key={p} href={`#/${p}`} icon={i} title={t}><Icon name="chevron-right" small cls="faded" /></Item>)}</div></Card>)}</nav></>;

/** From the cost sheet: 455 for checks and repeats, and every record once per laptop sign-in. */
const readsADay = (records: number): number => 455 + 2 * records;
const KINDS: [DeviceKind, string][] = [['phone', 'Phone'], ['tablet', 'Tablet'], ['laptop', 'Laptop']];
export function Settings() {
  const ready = useTypes(['settings', 'day']), [glass, setGlass] = useState<number | null>(null), [size, setSize] = useState<{ n: number; mb: number } | null>(null), [log, setLog] = useState<LogRow[] | null>(null);
  useEffect(() => { void store.size().then(setSize); }, []);
  if (!ready) return <Loading />;
  const s = settings(), g = glass ?? s.glassMl ?? 250, opened = (n: number): number => store.all('day').filter(d => d.data.opened && d.day! > addDays(today.value, -n) && d.day! <= today.value).length;
  const kind = deviceKind.value ?? 'phone';
  return <><Headline main="Settings." /><div class="cols even">
    <div class="stack"><Card title="Look"><Segmented<Theme> label="Colours" value={theme.value} onValue={setTheme} options={[['device', 'Device'], ['light', 'Light'], ['dark', 'Dark']]} /></Card>
      <Card title="Water"><NumberField label="Glass size" unit="ml" value={g} step={50} min={50} max={2000} onValue={v => { setGlass(v); if (v && v >= 50 && v <= 2000) void setSettings(d => ({ ...d, glassMl: Math.round(v) })); }} hint="The Water button adds this much." /></Card>
      <AreaEditor /><TodayParts /><OwnFields /></div>
    <div class="stack"><Card title="This device"><div class="stack"><Segmented label="This device is a" showLabel value={kind} onValue={k => chooseDevice(k)} options={KINDS} /><p class="small muted">{kind === 'laptop' ? 'Locks after 2 hours without use and removes your records from this device.' : 'Stays signed in. Your screen lock protects Jarvis.'}</p>
        {!isInstalled() && <InstallHelp />}<Switch label="Single-key shortcuts" detail="On a keyboard. Press ? for the list" value={keysOn.value} onValue={setKeys} /></div></Card>
      <Card title="Sync" aside={<SyncNow />}><div class="stack-s"><p class="small muted">{sync?.lastDone.value ? `Last synced at ${clock(localTime(new Date(sync.lastDone.value)))}` : 'Not synced since Jarvis was opened'}</p><Item href="#/insights/status" icon="activity" title="System" detail="Storage, sync, version" /><Item href="#/sync" icon="cloud-upload" title="Waiting entries" detail={store.attention.value ? `${store.attention.value} need attention` : plural(store.waiting.value, 'entry', 'entries')} />
        <div class="actions"><Button small icon="refresh-cw" onClick={() => void syncNow().then(() => toast(sync?.phase.value === 'idle' ? 'Synced.' : "Couldn't sync now. Your entries are saved here."))}>Sync now</Button><Button small icon="log-out" onClick={() => void signOut()}>Sign out</Button></div></div></Card>
      <Card title="Use"><div class="rows"><Item icon="calendar-days" title={`${opened(7)} of the last 7 days`} detail={`${opened(30)} of the last 30. Days you opened Jarvis, shown only to you`} /><Item icon="layout-grid" title={size ? plural(size.n, 'record') : 'Counting…'} detail={size ? `About ${plain(size.mb, 1)} MB of the free 1,024 MB, with earlier versions` : ''} />{size && <Item icon="cloud" title={`About ${group(readsADay(size.n))} reads a day`} detail={`${Math.round(readsADay(size.n) / 500)}% of the 50,000 that Google gives free each day. An estimate, with two laptop sign-ins a day`} />}</div>{size && size.n >= 15000 && <Remind>There are more than 15,000 records. In a year or two the laptop would need to load only recent years, or the free daily reads run out. That change is not in this version: see the notes for later in the project's documents.</Remind>}</Card></div>
    <div class="stack"><Card title="Set-up check"><SetupCheck /></Card>
      <Card title="Your data"><div class="rows"><Item href="#/backup" icon="download" title="Backup and restore" detail="A file you keep" /><Item href="#/erase" icon="trash-2" title="Delete account and data" detail="Removes everything, after a backup" /></div></Card>
      <Card title="Privacy"><ul class="stack-s small">{PRIVACY.map(t => <li>{t}</li>)}</ul></Card>
      <Card title="About"><div class="stack-s small"><p>Version {__APP_VERSION__} ({__COMMIT__}), {dateShort(localDay(new Date(__BUILT_AT__)))} {__BUILT_AT__.slice(0, 4)}</p><p>Food values are typical or estimated. Labels, recipes and brands differ.</p><p>Includes Instrument Sans (SIL Open Font Licence) and Lucide icons (ISC licence).</p>
        <button type="button" class="link" onClick={() => void store.events().then(setLog)}>Technical list</button>{log && <><p class="muted">The last {log.length} technical events. Codes only, no records.</p><textarea class="in" readOnly rows={8} aria-label="Technical list" value={log.map(l => `${new Date(l.at).toISOString()} ${l.app} ${l.screen || 'home'} ${l.code}`).join('\n')} /><Button small icon="copy" onClick={() => void navigator.clipboard?.writeText(log.map(l => `${new Date(l.at).toISOString()} ${l.app} ${l.screen || 'home'} ${l.code}`).join('\n')).then(() => toast('Copied.'))}>Copy</Button></>}</div></Card></div>
  </div></>;
}
const PRIVACY = ['Records are kept in your own Firebase project in Mumbai, behind your Google sign-in. Google holds them under its own terms. Jarvis does not encrypt them separately.', 'Other sites on ritangkar.github.io share this address. A fault in one of them could expose records saved on this device.', 'Backup files are not encrypted.', 'No analytics, ads or trackers.', "GitHub sees that the app's files were opened, as with any website. It gets no records."];
export const InstallHelp = () => { const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); return <Remind icon="smartphone">{ios ? 'To add Jarvis to your Home Screen: in Safari press Share, then Add to Home Screen.' : 'To install Jarvis: open the browser menu, then Install app or Add to Home screen.'}</Remind>; };

const TODAY: [string, string][] = [['habits', 'Habits'], ['meds', 'Medicines and supplements'], ['checkin', 'Check-in'], ['journal', 'Journal'], ['focus', 'What should I focus on?']];
function TodayParts() { const off = settings().prefs?.hide ?? []; return <Card title="On Today"><p class="small muted">The plan, the figures and reminders always show.</p>{TODAY.map(([k, n]) => <Switch key={k} label={n} value={!off.includes(k)} onValue={v => void save(setPrefs(p => ({ ...p, hide: v ? off.filter(x => x !== k) : [...off, k] })), v ? `${n}: shown on Today.` : `${n}: hidden on Today. The page stays.`)} />)}</Card>; }
/** Fields the owner adds to documents, things and projects. Text only, so nothing else can break. */
function OwnFields() {
  const l = settings().prefs?.fields ?? [], [on, setOn] = useState('document'), [name, setName] = useState('');
  return <Card title="Your own fields" aside={l.length ? String(l.length) : undefined}><p class="small muted">They appear under More when you add or edit a record.</p>{l.length > 0 && <div class="rows">{l.map(f => <Item key={f.id} title={f.label} detail={FIELD_ON.find(x => x[0] === f.on)?.[1]}><IconButton label={`Remove ${f.label}`} icon="x" onClick={() => void save(setPrefs(p => ({ ...p, fields: (p.fields ?? []).filter(x => x.id !== f.id) })), `${f.label} removed. What was typed stays in the records.`)} /></Item>)}</div>}
    <form class="stack-s" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n || l.some(f => f.on === on && f.label.toLowerCase() === n.toLowerCase()) || l.length >= 30) return; void save(setPrefs(p => ({ ...p, fields: [...(p.fields ?? []), { id: `f${randomId(6)}`, on, label: n }] })), `${n} added.`); setName(''); }}><Segmented label="For" value={on} onValue={setOn} options={FIELD_ON} /><div class="rowx"><input class="in grow" aria-label="New field" placeholder="Colour" value={name} maxLength={40} onInput={e => setName(e.currentTarget.value)} /><Button type="submit">Add the field</Button></div></form></Card>;
}
function AreaEditor() {
  const [name, setName] = useState(''), [edit, setEdit] = useState<{ id: string; name: string } | null>(null), list = areas();
  const put = (f: (a: ReturnType<typeof allAreas>) => ReturnType<typeof allAreas>, said: string): Promise<unknown> => save(setSettings(s => ({ ...s, areas: f(structuredClone(allAreas())) })), said);
  const add = (): void => { const n = name.trim(); if (!n) return; if (allAreas().some(a => a.name.toLowerCase() === n.toLowerCase() && !a.archived)) { toast('You already have that area.'); return; } void put(a => [...a, newArea(n, Math.max(-1, ...a.map(x => x.order)) + 1)], `${n} added.`); setName(''); };
  const move = (id: string, by: number): void => { const ids = list.map(a => a.id), i = ids.indexOf(id), j = i + by; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j]!, ids[i]!]; void put(a => a.map(x => (ids.includes(x.id) ? { ...x, order: ids.indexOf(x.id) } : x)), 'Moved.'); };
  return <Card title="Life areas" aside={String(list.length)}><p class="small muted">Used for goals, habits and the balance wheel.</p><ul class="rows">{list.map((a, i) => <li class="item" key={a.id}>{edit?.id === a.id
    ? <form class="rowx grow" onSubmit={e => { e.preventDefault(); const n = edit.name.trim(); if (n) void put(x => x.map(y => (y.id === a.id ? { ...y, name: n } : y)), 'Renamed.'); setEdit(null); }}><input class="in grow" aria-label={`New name for ${a.name}`} value={edit.name} maxLength={40} onInput={e => setEdit({ id: a.id, name: e.currentTarget.value })} ref={e => { if (e && document.activeElement !== e) e.focus(); }} /><Button small type="submit">Save</Button></form>
    : <><span class="body">{a.name}</span>{i > 0 && <IconButton label={`Move ${a.name} up`} icon="arrow-up" onClick={() => move(a.id, -1)} />}<IconButton label={`Rename ${a.name}`} icon="pen-line" onClick={() => setEdit({ id: a.id, name: a.name })} /><IconButton label={`Remove ${a.name}`} icon="x" onClick={() => void put(x => x.map(y => (y.id === a.id ? { ...y, archived: true } : y)), `${a.name} removed. Its goals and habits stay.`)} /></>}</li>)}</ul>
    <form class="rowx" onSubmit={e => { e.preventDefault(); add(); }}><input class="in grow" aria-label="New area" placeholder="New area" value={name} maxLength={40} onInput={e => setName(e.currentTarget.value)} /><Button type="submit">Add</Button></form></Card>;
}
function SetupCheck() {
  const [kept, setKept] = useState<boolean | null>(null); useEffect(() => { void navigator.storage?.persisted?.().then(setKept, () => {}); }, []);
  const p = sync?.phase.value ?? 'never', ms = sync?.clockGap.value ?? null, gap = ms === null ? null : Math.round(Math.abs(ms) / 60000);
  const rows: [boolean | null, string, string][] = [
    [uid.value ? true : false, 'Signed in', 'With your Google account'], [p === 'idle' ? true : p === 'refused' ? false : null, 'Database', p === 'idle' ? 'Reachable, and only for you' : p === 'refused' ? 'It refused this account. Repeat Part C of the set-up guide' : online.value ? 'Not checked yet' : 'Offline now'],
    [offlineReady.value || null, 'Opens without internet', offlineReady.value ? 'Yes' : 'Getting ready'], [kept, 'Kept by this browser', kept ? 'Yes' : 'The browser may clear it when space runs low. Installing Jarvis helps'], [gap === null ? null : gap <= 5, 'Clock', gap === null ? 'Compared with Google when the next entry syncs' : gap <= 5 ? 'Right, compared with Google' : `About ${group(gap)} minutes off. Correct the time on this device`],
  ];
  return <div class="rows">{rows.map(([ok, t, d]) => <Item icon={ok ? 'circle-check' : ok === false ? 'triangle-alert' : 'info'} title={t} detail={d} />)}</div>;
}
