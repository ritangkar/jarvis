// Device, light or dark (FR-SYS-11). A copy is kept in the browser so the right colours show from the first moment.
import { signal } from '@preact/signals';
import { readLocal, writeLocal } from '../auth/local';
export type Theme = 'device' | 'light' | 'dark';
export const theme = signal<Theme>('device');
const dark = (): boolean => theme.value === 'dark' || (theme.value === 'device' && matchMedia('(prefers-color-scheme: dark)').matches);
function apply(): void {
  const d = dark(); document.documentElement.dataset.theme = d ? 'dark' : 'light';
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', d ? '#161412' : '#ECE9E3'));
}
export function setTheme(t: Theme): void { theme.value = t; writeLocal('theme', t); apply(); }
export function startTheme(): void { theme.value = readLocal<Theme>('theme') ?? 'device'; apply(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply); }
