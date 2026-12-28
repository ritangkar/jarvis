import { settings } from '../shared/settings';
/** The parts of Today. The owner can hide them and change their order in Settings; the head and the strip always come first. */
export const PARTS: [string, string][] = [['attention', 'Needs attention'], ['plan', 'Plan'], ['checkin', 'Check-in'], ['glance', 'At a glance'], ['beyond', 'Further ahead']];
/** The order before this one. Kept as it was, it means nobody chose it. */
const OLD = 'focus,glance,checkin,attention,plan,beyond';
/** Every part in the owner's order. Nothing is stored until the order is changed, so a stored order is always the owner's own and wins. "focus" was a part of its own before; it is the first group of the plan now. */
export function allParts(): string[] { const all = PARTS.map(x => x[0]), saved = settings().prefs?.order ?? [], own = saved.join() === OLD ? [] : saved.filter(x => all.includes(x)); return [...own, ...all.filter(x => !own.includes(x))]; }
export const partsInOrder = (): string[] => { const off = settings().prefs?.hide ?? []; return allParts().filter(x => !off.includes(x)); };
