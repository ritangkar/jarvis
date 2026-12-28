// One form at a time, opened from anywhere: a button, a key or another screen.
import type { VNode } from 'preact';
import { signal } from '@preact/signals';
const open = signal<{ n: number; view: () => VNode } | null>(null); let n = 0;
export const openSheet = (view: () => VNode): void => { open.value = { n: ++n, view }; };
export const closeSheet = (): void => { open.value = null; };
export const SheetHost = () => (open.value ? <div key={open.value.n}>{open.value.view()}</div> : null);
