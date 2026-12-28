// The frame around every screen: rail on laptops, dock on phones, keys, update bar, snackbar.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Icon, type IconName } from '../design/icon';
import { Button, ErrorBoundary, IconButton, openForms, Sheet, Snackbar, SyncMark } from '../design/ui';
import { route, href, go } from './router';
import { connected, needsSignIn, online, store, sync } from './boot';
import { LockWarning, SignInParts } from './system';
import { updateReady, useUpdate } from './update';
import { logEvent } from '../data/log';
import { readLocal, writeLocal } from '../auth/local';

export type NavItem = [path: string, label: string, icon: IconName];
export const TABS: NavItem[] = [['', 'Today', 'sun'], ['money', 'Money', 'wallet'], ['body', 'Body', 'heart-pulse'], ['more', 'More', 'layout-grid']];
export const RAIL: NavItem[] = [['', 'Today', 'sun'], ['calendar', 'Calendar', 'calendar'], ['habits', 'Habits', 'repeat'], ['money', 'Money', 'wallet'], ['body', 'Body', 'heart-pulse'], ['mind', 'Mind', 'notebook-pen'], ['work', 'Work', 'briefcase'], ['views', 'Views', 'image'], ['profile', 'Profile', 'user']];
export const RAIL_END: NavItem[] = [['search', 'Search', 'search'], ['settings', 'Settings', 'settings']];
export interface QuickAction { key: string; label: string; icon: IconName; run: () => void; shown?: boolean }
/** Filled by the areas that have something to log. */
export const quick = signal<QuickAction[]>([]);
export const keysOn = signal(readLocal<boolean>('keys') ?? true);
export const setKeys = (v: boolean): void => { keysOn.value = v; writeLocal('keys', v); };
const keyList = signal(false);

const isOn = (path: string, now: string): boolean => (path === '' ? now === '' : now === path || now.startsWith(path + '/'));
const LOG_ON = ['', 'money', 'body'];

function onKey(e: KeyboardEvent): void {
  if (!keysOn.value || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || openForms.value || (e.target as HTMLElement).closest('input,textarea,select,[contenteditable],[role=application]')) return;
  if (e.key === '/') { e.preventDefault(); go('search'); return; } if (e.key === '?') { keyList.value = true; return; }
  const a = quick.value.find(q => q.key.toLowerCase() === e.key.toLowerCase()); if (a) { e.preventDefault(); a.run(); }
}
export function SyncNow() {
  void connected.value; return <SyncMark waiting={store.waiting.value} attention={store.attention.value} phase={online.value ? sync?.phase.value ?? 'never' : 'offline'} last={sync?.lastDone.value ?? null} />;
}
export const HeadActions = () => <><span class="phone-only"><IconButton label="Search" icon="search" onClick={() => go('search')} /></span></>;

export function Shell({ nav, children }: { nav: { rail: NavItem[]; end: NavItem[]; tabs: NavItem[] }; children: ComponentChildren }) {
  const path = route.value.path, [typing, setTyping] = useState(false), [signing, setSigning] = useState(false);
  const area = nav.tabs.slice(0, -1).some(([p]) => isOn(p, path)) ? path.split('/')[0]! : 'more', logs = quick.value.length > 0 && LOG_ON.includes(path.split('/')[0]!);
  useEffect(() => {
    let t = 0; // The dock comes back only after the press that ended the typing: otherwise it slides under the finger and takes the tap.
    const f = (e: FocusEvent): void => { clearTimeout(t); if (e.type === 'focusin' && (e.target as HTMLElement).matches('input,textarea,select')) setTyping(true); else t = window.setTimeout(() => { if (!document.activeElement?.matches('input,textarea,select')) setTyping(false); }, 400); };
    document.addEventListener('focusin', f); document.addEventListener('focusout', f); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('focusin', f); document.removeEventListener('focusout', f); document.removeEventListener('keydown', onKey); };
  }, []);
  const link = ([p, t, i]: NavItem, on: boolean) => <a key={p} href={href(p)} aria-current={on ? 'page' : undefined}><Icon name={i} />{t}</a>;
  return <div class={`app ${typing ? 'typing' : ''} ${logs ? '' : 'no-log'}`}>
    <button type="button" class="skip" onClick={() => document.querySelector<HTMLElement>('main')?.focus()}>Skip to the page</button>
    <nav class="rail" aria-label="Areas"><b>Jarvis</b>{nav.rail.map(n => link(n, isOn(n[0], path)))}<div class="end">{nav.end.map(n => link(n, isOn(n[0], path)))}</div></nav>
    <div><main tabIndex={-1}>
      {updateReady.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>Update ready.</span><Button small kind="main" disabled={openForms.value > 0 || readLocal<boolean>('workout') === true} onClick={useUpdate}>Use it now</Button></div></div>}
      <LockWarning />
      {needsSignIn.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>You're signed out. What you add stays on this device until you sign in.</span><Button small onClick={() => setSigning(true)}>Sign in</Button></div></div>}
      <ErrorBoundary resetKey={path} onError={n => logEvent(`screen ${n}`)}>{children}</ErrorBoundary></main></div>
    <div class="dock">{logs && <div class="quick" role="group" aria-label="Quick log">{quick.value.filter(q => q.shown !== false).map(q => <button type="button" key={q.key} onClick={q.run}>{q.label}</button>)}</div>}
      <nav class="tabsbar" aria-label="Main">{nav.tabs.map(n => link(n, n[0] === 'more' ? area === 'more' : isOn(n[0], path)))}</nav></div>
    <Snackbar />
    {signing && needsSignIn.value && <Sheet title="Sign in again" onClose={() => setSigning(false)}><SignInParts /></Sheet>}
    {keyList.value && <Sheet title="Keys" onClose={() => { keyList.value = false; }}><table class="data"><thead><tr><th>Action</th><th>Key</th></tr></thead><tbody>{[...quick.value.map(q => [q.label, q.key]), ['Search', '/'], ['This list', '?']].map(([a, b]) => <tr><td>{a}</td><td><kbd>{b}</kbd></td></tr>)}</tbody></table></Sheet>}
  </div>;
}
