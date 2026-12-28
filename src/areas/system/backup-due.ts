// When a backup is due (FR-SYS-08): 30 days after the last download was started, or after the first entry.
import { store } from '../../app/boot';
import { diffDays, localDay } from '../../rules/dates';
export const lastBackup = (): string | null => store.all('backupLog').map(b => localDay(new Date(b.createdAt))).sort().at(-1) ?? null;
export function backupDue(today: string): { last: string | null; round: number } | null {
  const last = lastBackup(), from = last ?? store.all('day').map(d => d.day!).sort()[0]; if (!from) return null; const n = diffDays(from, today); return n >= 30 ? { last, round: Math.floor(n / 30) } : null;
}
