// Light or evening colours, and which picture home shows (5.4, 4). The clock decides, unless the owner chose otherwise.
import { isEvening } from './home';
/** day: light until 18:00 and evening colours until 04:00. */
export type LookChoice = 'day' | 'device' | 'light' | 'dark';
export const isDark = (choice: LookChoice, minute: number, deviceDark: boolean): boolean => (choice === 'day' ? isEvening(minute) : choice === 'device' ? deviceDark : choice === 'dark');
/** Someone who never chose follows the day. A choice that was made stays, "as the device" too. */
export const choiceOf = (saved: unknown): LookChoice => (['day', 'device', 'light', 'dark'].includes(saved as string) ? (saved as LookChoice) : 'day');
