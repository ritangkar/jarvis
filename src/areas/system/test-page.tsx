// The plain page for the real-phone test (19-Build-Plan, Part 2). Replaced by the finished app in Part 11.
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Headline, Item, Remind, TextField, toast } from '../../design/ui';
import { connected, deviceKind, lock, online, signOut, store, sync, syncNow, today } from '../../app/boot';
import { SyncNow } from '../../app/shell';
import { offlineReady } from '../../app/update';
import { isInstalled } from '../../auth/local';
import { dateLong, plural } from '../../rules/format';
import { localTime } from '../../rules/dates';

const TITLE = 'Test entry';
export function TestPage() {
  const [ready, setReady] = useState(store.isLoaded(['note'])), [text, setText] = useState(''), [bad, setBad] = useState('');
  useEffect(() => { void store.load(['note']).then(() => setReady(true)); }, []); void connected.value;
  const list = ready ? store.all('note').filter(n => n.data.title === TITLE).sort((a, b) => b.createdAt - a.createdAt) : [];
  const add = async (): Promise<void> => {
    try { const d = await store.add('note', { title: TITLE, text: text.trim() || 'A test', kind: 'note' }); setText(''); setBad(''); toast('Saved on this device.', d.undo); } catch (e) { setBad((e as Error).message); }
  };
  const phase = sync?.phase.value ?? 'never', last = sync?.lastDone.value;
  return <><Headline date={dateLong(today.value)} main="Test page." second="Let's check your phones." /><div class="g2">
    <Card title="Is it working?" aside={<SyncNow />}><div class="rows">
      <Item icon={phase === 'idle' ? 'circle-check' : 'info'} title={phase === 'idle' ? 'Connected' : phase === 'refused' ? 'The database refused this account' : phase === 'offline' || !online.value ? 'Offline' : phase === 'quota' ? 'Daily limit reached' : 'Checking…'} detail={last ? `Last synced at ${localTime(new Date(last))}` : 'Not synced yet on this device'} />
      <Item icon="smartphone" title={isInstalled() ? 'Opened from the icon' : 'Opened in the browser'} detail={`Set as ${deviceKind.value}. Sign-in: ${isInstalled() ? 'full-page visit to Google' : 'Google window'}`} />
      <Item icon="download" title={offlineReady.value ? 'Ready to open offline' : 'Getting ready for offline use…'} detail={`Version ${__APP_VERSION__} (${__COMMIT__})`} /></div>
      <div class="actions"><Button small icon="refresh-cw" onClick={() => void syncNow()}>Sync now</Button><Button small onClick={() => void signOut()}>Sign out</Button>{deviceKind.value === 'laptop' && <Button small onClick={() => void lock()}>Lock</Button>}</div></Card>
    <Card title="Test entries" aside={plural(list.length, 'entry', 'entries')}><div class="stack"><TextField label="Write anything" value={text} onValue={setText} onEnter={() => void add()} error={bad} hint="Please use a made-up sentence." /><Button kind="main" wide onClick={() => void add()}>Add test entry</Button>
      <ul class="rows" aria-label="Test entries">{list.map(n => <li class="item" key={n.id}><span class="body">{n.data.text}<small>{store.unsynced.value.has(n.id) ? 'Saved here, waiting to sync' : 'Synced'} · {n.editedBy === store.env.deviceId ? 'this device' : 'another device'} · {localTime(new Date(n.createdAt))}</small></span></li>)}</ul>
      {list.length > 0 && <Button small onClick={() => void store.commit(list.slice(0, 100).map(n => ({ bin: n.id }))).then(d => toast('Test entries removed.', d.undo))}>Remove test entries</Button>}</div></Card>
  </div><Remind>This page is only for the test. The finished app replaces it.</Remind></>;
}
