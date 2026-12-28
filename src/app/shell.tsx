// The frame around every screen: rail on laptops, dock on phones, keys, update bar, snackbar.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Icon, type IconName } from '../design/icon';
import { Button, ErrorBoundary, IconButton, openForms, Sheet, Snackbar, SyncMark, toast } from '../design/ui';
import { route, href, go } from './router';
import { connected, needsSignIn, online, store, sync } from './boot';
import { LockWarning, SignInParts } from './system';
import { updateReady, useUpdate } from './update';
import { logEvent } from '../data/log';
import { readLocal, writeLocal } from '../auth/local';

export type NavItem = [path: string, label: string, icon: IconName];
export const TABS: NavItem[] = [['', 'Today', 'sun'], ['money', 'Money', 'wallet'], ['body', 'Body', 'heart-pulse'], ['more', 'More', 'layout-grid']];
/** The letter after G opens the page. */
export const RAIL: [...NavItem, key: string][] = [['', 'Today', 'sun', 'T'], ['calendar', 'Calendar', 'calendar', 'C'], ['habits', 'Habits', 'repeat', 'H'], ['money', 'Money', 'wallet', 'M'], ['body', 'Body', 'heart-pulse', 'B'], ['mind', 'Mind', 'notebook-pen', 'I'], ['learn', 'Learning', 'graduation-cap', 'L'], ['work', 'Work', 'briefcase', 'W'], ['life', 'Life', 'house', 'F'], ['views', 'Views', 'image', 'V'], ['profile', 'Profile', 'user', 'P']];
export const RAIL_END: [...NavItem, key: string][] = [['insights', 'Insights', 'lightbulb', 'N'], ['search', 'Search', 'search', '/'], ['settings', 'Settings', 'settings', 'S']];
export interface QuickAction { key: string; label: string; icon: IconName; run: () => void; shown?: boolean }
/** Filled by the areas that have something to log. */
export const quick = signal<QuickAction[]>([]);
export const keysOn = signal(readLocal<boolean>('keys') ?? true);
export const setKeys = (v: boolean): void => { keysOn.value = v; writeLocal('keys', v); };
const keyList = signal(false);

const isOn = (path: string, now: string): boolean => (path === '' ? now === '' || now === 'focus' : now === path || now.startsWith(path + '/') || (path === 'life' && /^(household|travel)(\/|$)/.test(now)));
const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform), CMD = mac ? '⌘K' : 'Ctrl K';

/** Add or find: one sheet for everything. It is fetched when first asked for, and soon after the start. */
export const finding = signal(false);
export const openFind = (): void => { finding.value = true; void import('../areas/shared/command').then(m => m.openCommand(), () => { finding.value = false; toast('Connect to the internet once, then try again.'); }); };
let afterG = 0; const inSheet = (): boolean => document.querySelector('dialog[open]') !== null;
function onKey(e: KeyboardEvent): void {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { if (!inSheet()) { e.preventDefault(); openFind(); } return; }
  if (!keysOn.value || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || inSheet() || (e.target as HTMLElement).closest('input,textarea,select,[contenteditable],[role=application]')) return;
  const k = e.key.toLowerCase(); if (Date.now() - afterG < 1200) { afterG = 0; const to = [...RAIL, ...RAIL_END].find(n => n[3].toLowerCase() === k); if (to) { e.preventDefault(); go(to[0]); return; } }
  if (k === 'g') { afterG = Date.now(); return; } if (e.key === '/') { e.preventDefault(); go('search'); return; } if (e.key === '?') { keyList.value = true; return; }
  const a = quick.value.find(q => q.key.toLowerCase() === k); if (a) { e.preventDefault(); a.run(); }
}
export function SyncNow() {
  void connected.value; return <SyncMark waiting={store.waiting.value} attention={store.attention.value} phase={online.value ? sync?.phase.value ?? 'never' : 'offline'} last={sync?.lastDone.value ?? null} />;
}
export const HeadActions = () => <><span class="phone-only"><IconButton label="Search" icon="search" onClick={() => go('search')} /></span></>;

export function Shell({ nav, children }: { nav: { rail: typeof RAIL; end: typeof RAIL_END; tabs: NavItem[] }; children: ComponentChildren }) {
  const path = route.value.path, [typing, setTyping] = useState(false), [signing, setSigning] = useState(false);
  const area = nav.tabs.slice(0, -1).some(([p]) => isOn(p, path)) ? path.split('/')[0]! : 'more';
  useEffect(() => {
    let t = 0; // The dock comes back only after the press that ended the typing: otherwise it slides under the finger and takes the tap.
    const f = (e: FocusEvent): void => { clearTimeout(t); if (e.type === 'focusin' && (e.target as HTMLElement).matches('input,textarea,select') && !(e.target as HTMLElement).closest('dialog')) setTyping(true); else t = window.setTimeout(() => { if (!document.activeElement?.matches('input,textarea,select')) setTyping(false); }, 400); };
    // What the keyboard covers, so sheets and their buttons stay above it.
    const vv = window.visualViewport, kb = (): void => { const h = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; document.documentElement.style.setProperty('--kb', `${h > 80 ? Math.round(h) : 0}px`); }; vv?.addEventListener('resize', kb); vv?.addEventListener('scroll', kb);
    document.addEventListener('focusin', f); document.addEventListener('focusout', f); document.addEventListener('keydown', onKey);
    return () => { vv?.removeEventListener('resize', kb); vv?.removeEventListener('scroll', kb); document.removeEventListener('focusin', f); document.removeEventListener('focusout', f); document.removeEventListener('keydown', onKey); };
  }, []);
  // Safari says nothing when a field that was being typed in is taken away with its page.
  useEffect(() => { if (typing && !document.activeElement?.matches('input,textarea,select')) setTyping(false); });
  const link = ([p, t, i]: NavItem, on: boolean, key?: string) => <a key={p} href={href(p)} aria-current={on ? 'page' : undefined}><Icon name={i} />{t}{key && keysOn.value && <kbd aria-hidden="true">{key.length === 1 && key !== '/' ? `G ${key}` : key}</kbd>}</a>;
  return <div class={`app ${typing ? 'typing' : ''}`}>
    <button type="button" class="skip" onClick={() => document.querySelector<HTMLElement>('main')?.focus()}>Skip to the page</button>
    <nav class="rail" aria-label="Areas"><b><img src="/jarvis/icon.svg" alt="" width={28} height={28} />Jarvis</b><button type="button" class="find" aria-haspopup="dialog" onClick={openFind}><Icon name="search" />Add or find<kbd aria-hidden="true">{CMD}</kbd></button>{nav.rail.map(n => link([n[0], n[1], n[2]], isOn(n[0], path), n[3]))}<div class="end">{nav.end.map(n => link([n[0], n[1], n[2]], isOn(n[0], path), n[3]))}</div></nav>
    <div><main tabIndex={-1}>
      {updateReady.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>Update ready.</span><Button small kind="main" disabled={openForms.value > 0 || readLocal<boolean>('workout') === true} onClick={useUpdate}>Use it now</Button></div></div>}
      <LockWarning />
      {needsSignIn.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>You're signed out. What you add stays on this device until you sign in.</span><Button small onClick={() => setSigning(true)}>Sign in</Button></div></div>}
      <ErrorBoundary resetKey={path} onError={n => logEvent(`screen ${n}`)}>{children}</ErrorBoundary></main></div>
    <div class="dock"><nav class="tabsbar" aria-label="Main">{nav.tabs.map(n => link(n, n[0] === 'more' ? area === 'more' : isOn(n[0], path)))}</nav>
      <button type="button" class="plus" aria-label="Add or find" aria-haspopup="dialog" aria-expanded={finding.value} onClick={openFind}><Icon name="plus" /></button></div>
    <Snackbar />
    {signing && needsSignIn.value && <Sheet title="Sign in again" onClose={() => setSigning(false)}><SignInParts /></Sheet>}
    {keyList.value && <Sheet title="Keys" onClose={() => { keyList.value = false; }}><table class="data"><thead><tr><th>Action</th><th>Key</th></tr></thead><tbody>{[...quick.value.map(q => [q.label, q.key]), ['Add or find', CMD], ['Search', '/'], ['Open a page', 'G, then its letter'], ['This list', '?']].map(([a, b]) => <tr><td>{a}</td><td><kbd>{b}</kbd></td></tr>)}</tbody></table></Sheet>}
  </div>;
}
