// The colours: they follow the day, the device, or a fixed choice (FR-SYS-11; 5.4, 4). A copy is kept in the browser so the right ones show from the first moment.
import { signal } from '@preact/signals';
import { readLocal, writeLocal } from '../auth/local';
import { choiceOf, isDark, sceneOf, type LookChoice, type SceneName } from '../rules/look';
export type Theme = LookChoice;
export const theme = signal<Theme>('day'), chosen = signal(false);
/** What is on the screen now. */
export const dark = signal(false);
/** The scene is the owner's and goes to every device; a copy here gives the right page colour from the first moment. */
export const scene = signal<SceneName>('river');
const PAGE: Record<SceneName, string> = { river: '#F2F0EA', gulmohar: '#F6EEE3', lotus: '#F5EEEC', monsoon: '#EEF1EE' };
export function setScene(s: SceneName): void { if (scene.value === s && document.documentElement.dataset.scene === s) return; scene.value = s; writeLocal('scene', s); document.documentElement.dataset.scene = s; apply(); }
/** The switch on home: only for looking, until the page is left. */
let glance: boolean | null = null;
const minuteNow = (): number => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const want = (): boolean => glance ?? isDark(theme.value, minuteNow(), matchMedia('(prefers-color-scheme: dark)').matches);
function apply(): void {
  const d = want(); dark.value = d; document.documentElement.dataset.theme = d ? 'dark' : 'light';
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', d ? '#141A2E' : PAGE[scene.value]));
}
/** Never under something that is being typed, or an open sheet: then it waits for the next page. */
const busy = (): boolean => document.querySelector('dialog[open]') !== null || Boolean(document.activeElement?.matches('input,textarea,select'));
const turn = (): void => { if (want() !== dark.value && !busy()) apply(); };
export function setTheme(t: Theme): void { theme.value = t; chosen.value = true; writeLocal('theme', t); apply(); }
export function setGlance(evening: boolean | null): void { if (glance === evening) return; glance = evening; apply(); }
export function startTheme(): void {
  const saved = readLocal<Theme>('theme'); chosen.value = saved !== null && saved !== undefined; theme.value = choiceOf(saved); scene.value = sceneOf(readLocal('scene')); document.documentElement.dataset.scene = scene.value; apply(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', turn);
  setInterval(turn, 20_000); document.addEventListener('visibilitychange', () => { if (!document.hidden) turn(); }); window.addEventListener('hashchange', () => setTimeout(turn, 60));
}
