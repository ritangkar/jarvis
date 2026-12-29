// Light or evening colours, and which picture home shows (5.4, 4). The clock decides, unless the owner chose otherwise.
import { isEvening } from './home';
/** day: light until 18:00 and evening colours until 04:00. */
export type LookChoice = 'day' | 'device' | 'light' | 'dark';
export const isDark = (choice: LookChoice, minute: number, deviceDark: boolean): boolean => (choice === 'day' ? isEvening(minute) : choice === 'device' ? deviceDark : choice === 'dark');
/** Someone who never chose follows the day. A choice that was made stays, "as the device" too. */
export const choiceOf = (saved: unknown): LookChoice => (['day', 'device', 'light', 'dark'].includes(saved as string) ? (saved as LookChoice) : 'day');
/** The scenes of 5.4.1. River is the first choice; what was saved by a newer version and is not known here shows the river too. */
export const SCENES = [['river', 'River'], ['gulmohar', 'Gulmohar'], ['lotus', 'Lotus pond'], ['monsoon', 'Monsoon']] as const;
export type SceneName = (typeof SCENES)[number][0];
export const sceneOf = (saved: unknown): SceneName => SCENES.find(s => s[0] === saved)?.[0] ?? 'river';
/** Which of its pictures a scene shows. Only the river has a morning and a sunset. */
export const sceneLook = (scene: SceneName, minute: number, dark: boolean): 'morning' | 'day' | 'sunset' | 'evening' => (dark ? 'evening' : scene !== 'river' ? 'day' : minute >= 240 && minute < 660 ? 'morning' : minute >= 1020 && minute < 1080 ? 'sunset' : 'day');
