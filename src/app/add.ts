// What the + adds first on the page that is open. A page says it once; its own button shows only while there is nothing yet.
import { signal } from '@preact/signals';
import type { IconName } from '../design/icon';
export interface AddRow { label: string; icon?: IconName; run: () => void }
export const pageAdd = signal<AddRow[]>([]);
