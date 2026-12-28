// Backup, restore, going back, and deleting everything (FR-SYS-06, 07, 08, 10).
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Err, Headline, Loading, ProgressBar, Remind, Sheet, TextField, toast } from '../../design/ui';
import type { RecType } from '../../data/schema.gen';
import type { AnyRec } from '../../data/db';
import { CloudError, type Cloud } from '../../data/cloud';
import { DATED } from '../../data/validate';
import { checkFile, countBy, makeBackup, MAX_FILE, TYPE_ORDER, type Backup } from '../../data/backup';
import { before, begin, carryOn, eraseCloud, giveUp, goBack, pending, RestoreError, type Job } from '../../data/restore';
import { confirmOwner, connected, freshSignIn, online, store, sync, syncNow, today, uid, wipeDevice } from '../../app/boot';
import { authPort } from '../../auth/session';
import { readLocal, writeLocal } from '../../auth/local';
import { localDay } from '../../rules/dates';
import { dateYear, plural } from '../../rules/format';
import { closeSheet, openSheet } from '../shared/sheets';
import { sayError, useTypes } from '../shared/data';
import { KINDS } from '../shared/names';
import { lastBackup } from './backup-due';

const cloud = async (): Promise<Cloud> => (await authPort()).cloud(uid.value!);
const say = (e: unknown): string => (e instanceof RestoreError ? e.message : e instanceof CloudError ? ({ offline: "You're offline. It goes on when you are connected and press Continue.", quota: "Google's free daily limit is used up. Continue tomorrow: what is done so far is kept.", refused: 'The database refused this. Open the set-up check in Settings.' } as Record<string, string>)[e.code] ?? 'The database did not answer. Try again.' : sayError(e));
export function saveFile(name: string, text: string): void { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120_000); }
/** Sends what is waiting first, then puts everything in one file. */
async function download(kind: 'jarvis-backup' | 'jarvis-before-restore'): Promise<string> {
  if (online.value) await syncNow().catch(() => {}); const m = await makeBackup(store, online.value ? await cloud() : null), day = today.value, name = `${kind}-${day}.json`; saveFile(name, JSON.stringify(m.backup));
  await store.commit([{ put: { type: 'backupLog', day: DATED.has('backupLog') ? day : null, data: { formatVersion: m.backup.formatVersion, records: m.backup.records.length, fileName: name } } }]);
  return [m.waiting ? `${plural(m.waiting, 'change')} in it ${m.waiting === 1 ? 'has' : 'have'} not reached the cloud yet.` : '', m.partial ? 'Earlier versions that only the cloud has are not in it. Make one while connected for all of them.' : ''].filter(Boolean).join(' ');
}
const PRIVATE = 'This file is private and not encrypted. Keep it somewhere safe.';

export function BackupPage() {
  const ready = useTypes(['backupLog']), [busy, setBusy] = useState(''), [said, setSaid] = useState(''), [err, setErr] = useState<string | null>(null), [job, setJob] = useState<Job | undefined>(), [old, setOld] = useState<{ set: string; until: number } | null>(null), [share, setShare] = useState(0), last = lastBackup();
  const look = async (): Promise<void> => { setJob(await pending(store)); if (online.value && sync) setOld(await before(store, await cloud()).catch(() => null)); }; useEffect(() => { void look(); }, [connected.value, online.value]);
  if (!ready) return <Loading />;
  const act = async (name: string, f: () => Promise<void>): Promise<void> => { setBusy(name); setErr(null); try { await f(); } catch (e) { setErr(say(e)); } setBusy(''); await look(); };
  const run = (): Promise<void> => act('restore', async () => { await carryOn(store, await cloud(), sync, s => setShare(s)); setSaid('The backup is restored.'); toast('The backup is restored.'); });
  const start = async (b: Backup): Promise<void> => { await act('restore', async () => { await download('jarvis-before-restore'); await begin(store, await cloud(), b); }); if (await pending(store)) await run(); };
  const choose = async (f: File | undefined): Promise<void> => { if (!f) return; setErr(null); setSaid(''); if (f.size > MAX_FILE) { setErr('This file is too large for a Jarvis backup.'); return; } setBusy('check'); const c = await checkFile(await f.text()); setBusy(''); if (!c.ok) { setErr(c.why); return; } const mine = countBy((await store.db.records.toArray()) as AnyRec[]); openSheet(() => <Preview b={c.backup} now={mine} onGo={() => { closeSheet(); void start(c.backup); }} />); };
  return <><Headline main="Backup and restore." second={last ? `Last one ${dateYear(last)}.` : 'None yet.'} />{err && <Err>{err}</Err>}{said && <p class="note-line" role="status">{said}</p>}<div class="cols even">
    <Card title="Backup"><div class="stack-s"><p>Everything in one file: all records, the bin, earlier versions and picture copies.</p><Remind icon="lock">{PRIVATE}</Remind><Button kind="main" icon="download" busy={busy === 'backup'} disabled={Boolean(busy)} onClick={() => void act('backup', async () => { const more = await download('jarvis-backup'); setSaid(`Download started. Check that the file is there. ${more}`); })}>Download a backup</Button><p class="small muted">{last ? `The last download was started on ${dateYear(last)}.` : 'No backup was downloaded yet.'} Jarvis can't see whether you kept the file.</p></div></Card>
    <Card title="Restore">{job ? <div class="stack-s"><p>A restore was begun and is not finished. Your present records are untouched until it is.</p><ProgressBar label="Written so far" value={busy === 'restore' ? share : job.done / Math.max(1, job.backup.records.length + job.backup.versions.length)} max={1} /><div class="actions"><Button kind="main" busy={busy === 'restore'} disabled={Boolean(busy) || !online.value} onClick={() => void run()}>Continue</Button><Button disabled={Boolean(busy)} onClick={() => void act('stop', async () => { await giveUp(store); setSaid('Stopped. Nothing was changed.'); })}>Stop it</Button></div></div>
      : <div class="stack-s"><p>Puts back a backup file. It is checked and shown to you first, and a safety copy of what you have now is downloaded before.</p><label class={`btn filebtn ${busy || !online.value ? 'off' : ''}`}>{busy === 'check' ? 'Checking the file…' : 'Choose a backup file'}<input type="file" accept=".json,application/json" class="vh" disabled={Boolean(busy) || !online.value} onChange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void choose(f); }} /></label>{!online.value && <p class="small muted">This needs the internet.</p>}</div>}
      {old && !job && <div class="gap stack-s"><p class="small">Until {dateYear(localDay(new Date(old.until)))} you can go back to the records from before the last restore. What was added since then will not be there.</p><Button small disabled={Boolean(busy)} onClick={() => openSheet(() => <Sheet title="Go back?" onClose={closeSheet} footer={<><Button onClick={closeSheet}>Cancel</Button><Button kind="main" onClick={() => { closeSheet(); void act('back', async () => { await goBack(store, await cloud(), sync); setSaid('These are the records from before the restore.'); }); }}>Go back to before</Button></>}><p>All devices will show the records from before the last restore.</p></Sheet>)}>Go back to before the restore</Button></div>}</Card>
    <Card title="Delete everything"><p class="small">Removes all records, earlier versions and pictures from the database, and your sign-in account for Jarvis. Your Google account stays.</p><div class="actions foot"><a class="btn" href="#/erase">Delete account and data</a></div></Card></div></>;
}
function Preview({ b, now, onGo }: { b: Backup; now: Record<string, number>; onGo: () => void }) {
  const [word, setWord] = useState(''), days = b.records.flatMap(r => (r.day ? [r.day] : [])).sort(), types = TYPE_ORDER.filter(t => now[t] || b.counts[t]), sum = (c: Record<string, number>): number => Object.values(c).reduce((s, n) => s + n, 0);
  return <Sheet wide title="Restore this backup?" onClose={closeSheet} footer={<><Button onClick={closeSheet}>Cancel</Button><Button kind="danger" disabled={word.trim() !== 'RESTORE'} onClick={onGo}>Restore</Button></>}><p>Made on <strong>{dateYear(b.createdAt.slice(0, 10))}</strong> at {b.createdAt.slice(11, 16)}. {plural(b.records.length, 'record')}{days.length ? `, with days from ${dateYear(days[0]!)} to ${dateYear(days[days.length - 1]!)}` : ''}. The file is complete and undamaged.</p><p>All your devices will show this backup in place of what is there now. A safety copy of the present records is downloaded first.</p>
    <div class="scrollx" tabIndex={0} role="region" aria-label="Records now and after"><table class="data"><thead><tr><th>Kind</th><th>Now</th><th>After</th></tr></thead><tbody>{types.map(t => <tr key={t}><th scope="row">{KINDS[t as RecType].name}</th><td>{now[t] ?? 0}</td><td>{b.counts[t] ?? 0}</td></tr>)}<tr><th scope="row"><strong>All</strong></th><td><strong>{sum(now)}</strong></td><td><strong>{sum(b.counts)}</strong></td></tr></tbody></table></div><TextField label="Type RESTORE to go on" value={word} onValue={setWord} /></Sheet>;
}

// ---------- delete everything ----------
const FRESH = 10 * 60_000;
export function Erase() {
  const [word, setWord] = useState(''), [busy, setBusy] = useState(''), [err, setErr] = useState<string | null>(null), [gone, setGone] = useState(0), [saved, setSaved] = useState(false), fresh = freshSignIn.value !== null && Date.now() - freshSignIn.value < FRESH, asked = readLocal<number>('erase');
  const confirm = async (): Promise<void> => { setErr(null); setBusy('sign'); try { writeLocal('erase', Date.now()); await confirmOwner(); } catch (e) { setErr((await authPort()).message(e)); } setBusy(''); };
  const erase = async (): Promise<void> => {
    setErr(null); setBusy('erase'); try { await eraseCloud(await cloud(), setGone); } catch (e) { setErr(`${say(e)} Not everything is deleted yet.`); setBusy(''); return; }
    writeLocal('erase', null); let kept = false; try { await (await authPort()).deleteAccount(); } catch { kept = true; } await wipeDevice(kept ? 'account' : 'all');
  };
  const steps: [string, ComponentChildren][] = [['Keep a copy', <><p class="small">{PRIVATE}</p><Button icon="download" busy={busy === 'save'} onClick={() => { setBusy('save'); void download('jarvis-backup').then(() => setSaved(true), e => setErr(say(e))).finally(() => setBusy('')); }}>Download a backup</Button>{saved && <p class="small" role="status">Download started. Check that the file is there.</p>}</>],
    ['Sign in again', <><p class="small">Google asks once more who you are, so nobody else can do this on your device.</p>{fresh ? <p role="status"><strong>Confirmed.</strong></p> : <Button busy={busy === 'sign'} disabled={!online.value} onClick={() => void confirm()}>Continue with Google</Button>}</>],
    ['Delete', <><TextField label="Type DELETE to go on" value={word} onValue={setWord} /><Button kind="danger" busy={busy === 'erase'} disabled={!fresh || word.trim() !== 'DELETE' || !online.value || Boolean(busy && busy !== 'erase')} onClick={() => void erase()}>Delete everything for good</Button>{busy === 'erase' && <p class="small" role="status">{gone ? `${plural(gone, 'item')} removed…` : 'Working…'}</p>}</>]];
  return <><Headline date={<a href="#/backup">Backup and restore</a>} main="Delete everything." second="It can't be undone." /><Card><p>All records, earlier versions and pictures are removed from the database, then your sign-in account for Jarvis, then this device. Other devices stop showing your records the next time they connect.</p></Card>{err && <Err>{err}</Err>}{asked && fresh && !busy && <p class="note-line">You are signed in again. One step is left.</p>}<ol class="steps gap">{steps.map(([t, b]) => <li key={t}><Card title={t}><div class="stack-s">{b}</div></Card></li>)}</ol>{!online.value && <p class="small muted">This needs the internet.</p>}<p class="small muted">The free Firebase project itself stays. You can delete it in the Firebase console.</p></>;
}
