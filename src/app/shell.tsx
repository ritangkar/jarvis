// The frame around every screen: rail on laptops, dock on phones, keys, update bar, snackbar.
import { setScene } from './theme';
import { useTypes } from '../areas/shared/data';
import { sceneOf } from '../rules/look';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Icon, type IconName } from '../design/icon';
import { Button, ErrorBoundary, IconButton, openForms, Sheet, Snackbar, SyncMark, toast } from '../design/ui';
import { route, href, go } from './router';
import { KEYS, MODULES, pageName, placeOf, type Module } from './map';
import { connected, needsSignIn, online, store, sync } from './boot';
import { LockWarning, SignInParts } from './system';
import { updateReady, useUpdate } from './update';
import { logEvent } from '../data/log';
import { readLocal, writeLocal } from '../auth/local';

export type NavItem = [path: string, label: string, icon: IconName];
/** The phone's dock: the three areas used all day, and everything else behind one door. */
export const TABS: NavItem[] = [['', 'Today', 'sun'], ['money', 'Money', 'wallet'], ['body', 'Body', 'heart-pulse'], ['more', 'More', 'layout-grid']];
export interface QuickAction { key: string; label: string; icon: IconName; run: () => void; shown?: boolean }
/** Filled by the areas that have something to log. */
export const quick = signal<QuickAction[]>([]);
export const keysOn = signal(readLocal<boolean>('keys') ?? true);
export const setKeys = (v: boolean): void => { keysOn.value = v; writeLocal('keys', v); };
const keyList = signal(false);

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform), CMD = mac ? '⌘K' : 'Ctrl K';

/** Add or find: one sheet for everything. It is fetched when first asked for, and soon after the start. */
export const finding = signal(false);
export const openFind = (): void => { finding.value = true; void import('../areas/shared/command').then(m => m.openCommand(), () => { finding.value = false; toast('Connect to the internet once, then try again.'); }); };
/** The panel for speaking or typing the day. Home opens it, so it can only listen there. */
export const speaking = signal(false), canSpeak = signal(true);
let afterG = 0; const inSheet = (): boolean => document.querySelector('dialog[open]') !== null;
function onKey(e: KeyboardEvent): void {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { if (!inSheet()) { e.preventDefault(); openFind(); } return; }
  if (!keysOn.value || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || inSheet() || (e.target as HTMLElement).closest('input,textarea,select,[contenteditable],[role=application]')) return;
  const k = e.key.toLowerCase(); if (Date.now() - afterG < 1200) { afterG = 0; const to = KEYS.find(n => n[0].toLowerCase() === k); if (to) { e.preventDefault(); go(to[1]); return; } }
  if (k === 'g') { afterG = Date.now(); return; } if (e.key === '/') { e.preventDefault(); go('search'); return; } if (e.key === '?') { keyList.value = true; return; }
  const a = quick.value.find(q => q.key.toLowerCase() === k); if (a) { e.preventDefault(); a.run(); }
}
/** quiet = on Today: nothing is said while everything is in order. */
export function SyncNow({ quiet }: { quiet?: boolean }) {
  void connected.value; const phase = online.value ? sync?.phase.value ?? 'never' : 'offline'; if (quiet && !store.waiting.value && !store.attention.value && ['idle', 'never', 'working'].includes(phase)) return null;
  return <SyncMark waiting={store.waiting.value} attention={store.attention.value} phase={phase} last={sync?.lastDone.value ?? null} />;
}
export const HeadActions = () => <span class="phone-only"><IconButton label="Search" icon="search" onClick={() => go('search')} /></span>;

export function Shell({ children }: { children: ComponentChildren }) {
  const path = route.value.path, [typing, setTyping] = useState(false), [signing, setSigning] = useState(false);
  const place = placeOf(path), here = place?.module.id ?? '', dock = ['today', 'money', 'body'].includes(here) ? here : 'more';
  useEffect(() => {
    let t = 0; // The dock comes back only after the press that ended the typing: otherwise it slides under the finger and takes the tap.
    const f = (e: FocusEvent): void => { clearTimeout(t); if (e.type === 'focusin' && (e.target as HTMLElement).matches('input,textarea,select') && !(e.target as HTMLElement).closest('dialog')) setTyping(true); else t = window.setTimeout(() => { if (!document.activeElement?.matches('input,textarea,select')) setTyping(false); }, 400); };
    // What the keyboard covers, so sheets and their buttons stay above it.
    const vv = window.visualViewport, kb = (): void => { const h = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; document.documentElement.style.setProperty('--kb', `${h > 80 ? Math.round(h) : 0}px`); }; vv?.addEventListener('resize', kb); vv?.addEventListener('scroll', kb);
    document.addEventListener('focusin', f); document.addEventListener('focusout', f); document.addEventListener('keydown', onKey);
    return () => { vv?.removeEventListener('resize', kb); vv?.removeEventListener('scroll', kb); document.removeEventListener('focusin', f); document.removeEventListener('focusout', f); document.removeEventListener('keydown', onKey); };
  }, []);
  // Safari says nothing when a field that was being typed in is taken away with its page.
  // The tab says which page is open. A record's own name never goes there: it would stay in the browser's history.
  useEffect(() => { const n = path === 'more' ? 'More' : pageName(path); document.title = n && n !== 'Today' ? `${n} - Jarvis` : 'Jarvis'; }, [path]);
  useEffect(() => { if (typing && !document.activeElement?.matches('input,textarea,select')) setTyping(false); });
  const Key = ({ k }: { k: string }) => (keysOn.value ? <kbd aria-hidden="true">{k}</kbd> : null), end: [string, string, IconName, string][] = [['search', 'Search', 'search', '/'], ['settings', 'Settings', 'settings', 'G S']];
  // Only the area you are in is opened; the others are one line each.
  const inside = (m: Module) => m.groups.filter(g => !['Overview', m.name].includes(g.name));
  const tab = ([p, t, i]: NavItem) => <a key={p} href={href(p)} aria-current={dock === (p || 'today') ? (path === p ? 'page' : 'true') : undefined}><Icon name={i} />{t}</a>;
  // The scene the owner chose, as soon as the settings are there.
  useTypes(['settings']); const mine = store.find('settings', 'settings'); useEffect(() => { if (mine) setScene(sceneOf(mine.data.prefs?.scene)); }, [mine?.data.prefs?.scene, Boolean(mine)]);
  return <div class={`app ${typing ? 'typing' : ''}`}>
    <button type="button" class="skip" onClick={() => document.querySelector<HTMLElement>('main')?.focus()}>Skip to the page</button>
    <nav class="rail" aria-label="Areas"><b><img src="/jarvis/icon.svg" alt="" width={28} height={28} />Jarvis</b><button type="button" class="btn main addbtn" aria-haspopup="dialog" onClick={openFind}><Icon name="plus" small />Add<span class="vh"> or find</span>{keysOn.value && <kbd aria-hidden="true">{CMD}</kbd>}</button>{MODULES.map(m => <div key={m.id} class={`mod ${here === m.id ? 'open' : ''}`}><a href={href(m.path)} title={m.say} aria-current={path === m.path ? 'page' : here === m.id ? 'true' : undefined}><Icon name={m.icon} />{m.name}<Key k={`G ${m.key}`} /></a>{here === m.id && inside(m).length > 0 && <div class="kids" role="group" aria-label={`In ${m.name}`}>{inside(m).map(g => <a key={g.name} href={href(g.pages[0]![0])} aria-current={place!.group === g ? (path === g.pages[0]![0] ? 'page' : 'true') : undefined}>{g.name}</a>)}</div>}</div>)}<div class="end">{end.map(([p, t, i, k]) => <a key={p} href={href(p)} aria-current={path === p ? 'page' : undefined}><Icon name={i} />{t}<Key k={k} /></a>)}</div></nav>
    <div><main tabIndex={-1}>
      {updateReady.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>Update ready.</span><Button small kind="main" disabled={openForms.value > 0 || readLocal<boolean>('workout') === true} onClick={useUpdate}>Use it now</Button></div></div>}
      <LockWarning />
      {needsSignIn.value && <div class="card prompt" role="status"><div class="rowx wrap between"><span>You're signed out. What you add stays on this device until you sign in.</span><Button small onClick={() => setSigning(true)}>Sign in</Button></div></div>}
      <ErrorBoundary resetKey={path} onError={n => logEvent(`screen ${n}`)}><div class="page">{children}</div></ErrorBoundary></main></div>
    <div class="dock"><nav class="tabsbar" aria-label="Main">{TABS.slice(0, 2).map(tab)}<span aria-hidden="true" />{TABS.slice(2).map(tab)}</nav>
      {path === '' && canSpeak.value ? <button type="button" class="plus" aria-label="Speak or type your day" aria-haspopup="dialog" aria-expanded={speaking.value} onClick={() => { speaking.value = true; }}><Icon name="mic" /></button> : <button type="button" class="plus" aria-label="Add or find" aria-haspopup="dialog" aria-expanded={finding.value} onClick={openFind}><Icon name="plus" /></button>}</div>
    <Snackbar />
    {signing && needsSignIn.value && <Sheet title="Sign in again" onClose={() => setSigning(false)}><SignInParts /></Sheet>}
    {keyList.value && <Sheet title="Keys" onClose={() => { keyList.value = false; }}><table class="data"><thead><tr><th>Action</th><th>Key</th></tr></thead><tbody>{[...quick.value.map(q => [q.label, q.key]), ['Add or find', CMD], ['Search', '/'], ...KEYS.map(([k, , n]) => [`Open ${n}`, `G ${k}`]), ['This list', '?']].map(([a, b]) => <tr><td>{a}</td><td><kbd>{b}</kbd></td></tr>)}</tbody></table></Sheet>}
  </div>;
}
