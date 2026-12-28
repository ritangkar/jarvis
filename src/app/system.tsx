// Screens before and around the app itself: sign-in, set-up, wrong account, lock, device question.
import { useEffect, useState } from 'preact/hooks';
import template from '../../firebase/firestore.rules.template?raw';
import { authPort } from '../auth/session';
import { fillRules } from '../auth/rules-text';
import { guessKind, isInstalled, readLocal, type DeviceKind } from '../auth/local';
import { Button, Err, Remind, Segmented } from '../design/ui';
import { busy, chooseDevice, lock, lockState, lockWarning, online, signIn, signInError, signOut, stay, store, sync, syncNow, today, uid } from './boot';
import { plural } from '../rules/format';

const Mark = () => <img class="mark" src="/jarvis/icon.svg" alt="" width={56} height={56} />;
const Solo = ({ children }: { children: preact.ComponentChildren }) => <main class="solo"><div>{children}</div></main>;

export function SignInParts() {
  const [ready, setReady] = useState<boolean | null>(null);
  // Firebase is fetched before the tap: phones block a window that opens too late after it.
  useEffect(() => { let on = true; void authPort().then(p => on && setReady(p.configured), () => on && setReady(null)); return () => { on = false; }; }, [online.value]);
  const installed = isInstalled();
  return <div class="stack">
    <Button kind="main" wide busy={busy.value} disabled={ready === false} onClick={() => void signIn()}>Continue with Google</Button>
    {signInError.value && <Err>{signInError.value}</Err>}
    {ready === false && <Err>Firebase is not connected to this copy of the app yet.</Err>}
    {!online.value && <Remind icon="wifi">You're offline. Signing in needs the internet.</Remind>}
    {signInError.value && <Button small onClick={() => void signIn(installed ? 'popup' : 'visit')}>Try another way</Button>}
  </div>;
}
const BYE: Record<string, string> = { all: 'Everything was deleted: your records, your sign-in account for Jarvis, and what was on this device.', account: 'Your records are deleted. Your sign-in account for Jarvis could not be removed: delete it in the Firebase console, under Authentication.', elsewhere: 'This device is cleared.' };
export const SignIn = () => <Solo><Mark />{readLocal<string>('farewell') && <p class="note-line" role="status">{BYE[readLocal<string>('farewell')!]} To start again later, sign in and publish the security rules once more.</p>}<h1>Jarvis <em>Your day, in one place.</em></h1><p class="muted">Private to one person. Sign in with your own Google account.</p><SignInParts /></Solo>;

export function Refused() {
  const [said, setSaid] = useState(''), [checking, setChecking] = useState(false), [open, setOpen] = useState(false);
  const copy = async (): Promise<void> => { try { await navigator.clipboard.writeText(fillRules(template, uid.value!)); setSaid('Copied. Now paste them in Firebase.'); } catch { setSaid('Your browser did not allow copying. Open the box below and copy the text yourself.'); setOpen(true); } };
  const again = async (): Promise<void> => { setChecking(true); await syncNow(); setChecking(false); const p = sync?.phase.value; if (p !== 'idle') setSaid(p === 'offline' ? "You're offline. Connect and check again." : 'Not connected yet. It can take a minute after you press Publish.'); };
  return <Solo><Mark /><h1>Finish set-up. <em>Lock the database to you.</em></h1>
    <p>You are signed in, but the database does not let this account in.</p>
    <section class="card stack-l" aria-label="If this Jarvis is yours"><h2>If this Jarvis is yours</h2>
      <ol class="steps"><li><div class="stack-s"><span>Copy your rules. They now hold your own user ID, so only you can get in.</span><Button kind="main" icon="copy" onClick={() => void copy()}>Copy my security rules</Button></div></li>
        <li><span>In the Firebase console open <strong>Firestore → Rules</strong>. Delete everything in the box and paste. The text <strong>OWNER_UID</strong> must not appear.</span></li>
        <li><span>Click <strong>Publish</strong>.</span></li><li><div class="stack-s"><span>Come back here.</span><Button icon="refresh-cw" busy={checking} onClick={() => void again()}>Check again</Button></div></li></ol>
      <p role="status" class="small strong">{said}</p>
      <p class="tiny muted">Your user ID: {uid.value}. It stays on your device and in your own rules.</p>
      <details open={open} onToggle={e => setOpen(e.currentTarget.open)}><summary class="link">Show the rules</summary>{open && <textarea class="in" readOnly aria-label="Security rules" rows={8} value={fillRules(template, uid.value!)} onFocus={e => e.currentTarget.select()} />}</details></section>
    <section class="card stack" aria-label="If it is not yours"><h2>If it is not yours</h2><p>This Jarvis belongs to someone else. You can't see or save anything in it.</p><Button onClick={() => void signOut()}>Sign out</Button></section>
  </Solo>;
}

/** Entries that could not be sent, as a private file. */
export async function saveStuck(): Promise<void> {
  const rows = (await store.waitingItems()).filter(i => i.state === 'attention').map(i => ({ why: i.error, entry: i.doc }));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })); a.download = `jarvis-waiting-entries-${today.value}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
export function Locked() {
  const s = lockState.value, waiting = s && s !== 'cleared' ? store?.waiting.value ?? 0 : 0;
  return <Solo><Mark /><h1>Jarvis is locked. <em>Sign in to carry on.</em></h1>
    {s === null && <p role="status">Locking…</p>}
    {s === 'cleared' && <p class="muted">Your records were removed from this device. They are safe in the cloud and come back when you sign in.</p>}
    {s === 'waiting' && <p role="status">{plural(waiting, 'entry', 'entries')} still waiting to sync, so your records stay on this device until they are sent. {online.value ? 'Trying to send now.' : 'Connect to the internet to finish.'}</p>}
    {s === 'attention' && <p role="status">Some entries need your attention before they can sync. Sign in and open Settings to see them. Nothing has been removed.</p>}
    {s === 'attention' && <Button icon="download" onClick={() => void saveStuck()}>Download these entries</Button>}
    <SignInParts /></Solo>;
}
export const Framed = () => <Solo><Mark /><h1>Jarvis can't open here.</h1><p>For your safety it does not run inside another page.</p><a class="btn main" href="https://ritangkar.github.io/jarvis/" target="_top" rel="noreferrer">Open Jarvis</a></Solo>;

const KINDS: [DeviceKind, string][] = [['phone', 'Phone'], ['tablet', 'Tablet'], ['laptop', 'Laptop']];
export function WhichDevice() {
  const [k, set] = useState<DeviceKind>(guessKind());
  return <Solo><Mark /><h1>Welcome. <em>What is this device?</em></h1><Segmented label="This device" value={k} onValue={set} options={KINDS} />
    <p class="muted">{k === 'laptop' ? 'On a laptop, Jarvis locks after 2 hours without use.' : 'On phones and tablets you stay signed in. Your screen lock protects Jarvis.'}</p>
    <Button kind="main" wide onClick={() => chooseDevice(k)}>Continue</Button></Solo>;
}
export function LockWarning() {
  return lockWarning.value ? <div class="card prompt" role="alertdialog" aria-label="Jarvis will lock in one minute"><p>Jarvis will lock in one minute.</p><div class="actions"><Button kind="main" onClick={stay}>Stay signed in</Button><Button onClick={() => void lock()}>Lock now</Button></div></div> : null;
}

