import { settings } from '../shared/settings';
/** The parts of Today. The owner can hide them and change their order in Settings; the head and the strip always come first. */
export const PARTS: [string, string][] = [['focus', 'Focus'], ['glance', 'At a glance'], ['checkin', 'Daily check-in'], ['attention', 'Attention'], ['plan', 'Plan'], ['beyond', 'Further ahead']];
export function partsInOrder(): string[] { const p = settings().prefs, all = PARTS.map(x => x[0]), order = [...(p?.order ?? []).filter(x => all.includes(x)), ...all.filter(x => !p?.order?.includes(x))]; return order.filter(x => !p?.hide?.includes(x)); }
