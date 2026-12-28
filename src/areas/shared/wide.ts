import { signal } from '@preact/signals';
const m = typeof matchMedia === 'undefined' ? null : matchMedia('(min-width: 1024px)');
/** Laptop layout: the rail and timelines. */
export const wide = signal(m?.matches ?? false); m?.addEventListener('change', e => { wide.value = e.matches; });
