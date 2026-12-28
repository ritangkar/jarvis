// The state of the system (V3-14.7, V3-14.8). Counted on this device; what Google counts itself can't be read from here, and the page says so.
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Item, Loading, ProgressBar, Remind } from '../../design/ui';
import { TYPES, type RecType } from '../../data/schema.gen';
import type { Version } from '../../data/db';
import { online, store, sync, syncNow, today } from '../../app/boot';
import { href } from '../../app/router';
import { SyncNow } from '../../app/shell';
import { clock, dateYear, group, plain, plural } from '../../rules/format';
import { addDays, localDay, localTime } from '../../rules/dates';
import { useTypes } from '../shared/data';
import { KINDS } from '../shared/names';
import { lastBackup } from '../system/backup-due';
import { Page } from './index';

const ALL = Object.keys(TYPES) as RecType[], when = (ms: number): string => `${dateYear(localDay(new Date(ms)))}, ${clock(localTime(new Date(ms)))}`;
const PHASE: Record<string, string> = { idle: 'Working', working: 'Syncing now', never: 'Not synced since Jarvis was opened', offline: 'Offline', quota: "Google's free daily limit is used up. It goes on after the reset", refused: 'The database refused this account', update: 'A newer Jarvis is needed first', deleting: 'Records are being deleted', gone: 'Records were deleted elsewhere', other: 'The last try did not work' };
const opened = (n: number): number => store.all('day').filter(d => d.data.opened && d.day! > addDays(today.value, -n) && d.day! <= today.value).length;
export function Status() {
  const ready = useTypes(ALL), [size, setSize] = useState<{ n: number; mb: number } | null>(null), [conf, setConf] = useState<Version[]>([]), [room, setRoom] = useState<{ used: number; all: number } | null>(null);
  useEffect(() => { void store.size().then(setSize); void store.lastVersions(1000).then(v => setConf(v.filter(x => x.reason === 'conflict'))); void navigator.storage?.estimate?.().then(e => setRoom(e.quota ? { used: e.usage ?? 0, all: e.quota } : null), () => {}); }, [sync?.lastDone.value]); if (!ready) return <Loading />;
  const files = store.all('image'), mb = files.reduce((s, f) => s + f.data.b64.length, 0) / 1048576, reads = size ? 455 + 2 * size.n : 0, last = lastBackup(), counts = ALL.map(t => [t, store.withBin(t).length] as const).filter(([, n]) => n).sort((a, b) => b[1] - a[1]), phase = online.value ? sync?.phase.value ?? 'never' : 'offline', wait = store.waiting.value, stuck = store.attention.value;
  return <Page at="insights/status" main={stuck ? `${plural(stuck, 'entry', 'entries')} need a look.` : wait ? `${plural(wait, 'entry', 'entries')} waiting to sync.` : phase === 'idle' ? 'Everything is in order.' : `${PHASE[phase] ?? PHASE.other}.`}><div class="cols even">
    <Card title="Sync" aside={<SyncNow />}><dl class="facts"><div><dt>State</dt><dd>{PHASE[phase] ?? PHASE.other}</dd></div><div><dt>Last synced</dt><dd>{sync?.lastDone.value ? when(sync.lastDone.value) : 'Not since Jarvis was opened'}</dd></div><div><dt>Waiting here</dt><dd>{wait}</dd></div><div><dt>Need attention</dt><dd>{stuck}</dd></div></dl><div class="actions foot"><Button small icon="refresh-cw" disabled={!online.value} onClick={() => void syncNow()}>Sync now</Button>{wait + stuck > 0 && <a class="btn small" href={href('sync')}>See them</a>}</div></Card>
    <Card title="Changed on two devices" aside={conf.length ? String(conf.length) : undefined}>{conf.length ? <><p>The later change was kept. The other one is not lost: open it to compare, or bring it back.</p><div class="rows">{conf.slice(0, 20).map(v => <Item key={v.opId} href={href(`history/${v.recId}`)} icon={KINDS[v.type].icon} title={v.before ? KINDS[v.type].title(v.before.data as never, v.before.day) : KINDS[v.type].name} detail={when(v.editedAt)} />)}</div></> : <p class="muted">None on this device. Changes to different parts of a day, a list or a board are joined.</p>}</Card>
    <Card title="Free database"><div class="stack-s">{size ? <><p>{plural(size.n, 'record')}, about {plain(size.mb, 1)} MB with earlier versions.</p><ProgressBar label="Room used" value={size.mb} max={1024} /><p class="small muted">Of 1,024 MB. {plural(files.length, 'copy', 'copies')} of pictures and PDFs take {plain(mb * 0.75, 1)} MB of it.</p><p>About {group(reads)} reads a day.</p><ProgressBar label="Reads a day" value={reads} max={50000} /><p class="small muted">Of 50,000. An estimate with two laptop sign-ins a day.</p></> : <p class="muted">Counting…</p>}</div></Card>
    <Card title="This device"><dl class="facts"><div><dt>Connection</dt><dd>{online.value ? 'Online' : 'Offline. Everything you log is saved here'}</dd></div><div><dt>Browser room</dt><dd>{room ? `${plain(room.used / 1048576, 1)} MB used of about ${group(Math.round(room.all / 1048576))} MB` : 'The browser does not say'}</dd></div><div><dt>Last backup</dt><dd>{last ? dateYear(last) : 'None yet'}</dd></div><div><dt>Days used</dt><dd>{opened(7)} of the last 7, {opened(30)} of the last 30. Only you see this</dd></div><div><dt>Version</dt><dd>{__APP_VERSION__} ({__COMMIT__})</dd></div></dl><div class="actions foot"><a class="btn small" href={href('backup')}>Backup</a></div></Card>
    <Card title="Records by kind"><table class="data"><tbody>{counts.map(([t, n]) => <tr key={t}><th scope="row">{KINDS[t].name}</th><td>{group(n)}</td></tr>)}</tbody></table></Card></div>
    <div class="gap"><Remind>Jarvis counts these on this device. The exact figures of Google are in the Firebase console under Firestore, Usage.</Remind></div></Page>;
}
