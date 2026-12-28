// What was typed in the request box, carried to a new prompt. In memory only: it never goes into an address.
import { signal } from '@preact/signals';
export const askFor = signal('');
