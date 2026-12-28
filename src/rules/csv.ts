// Records as a table for a spreadsheet (V3-14.6). Money is written in rupees. Text that a spreadsheet could run as a formula is made harmless.
import type { DataOf, RecType } from '../data/schema.gen';
export interface CsvRec { id: string; type: RecType; day: string | null; createdAt: number; data: DataOf[RecType] }
export const cell = (v: unknown): string => { if (v === undefined || v === null) return ''; let s = typeof v === 'object' ? JSON.stringify(v) : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(list: CsvRec[], isMoney: (f: string) => boolean, name: (f: string, v: unknown) => string | undefined): string {
  const fields = [...new Set(list.flatMap(r => Object.keys(r.data)))], lines = [['id', 'day', ...fields.map(f => (isMoney(f) ? `${f} (rupees)` : f))].map(cell).join(',')];
  for (const r of [...list].sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '') || a.createdAt - b.createdAt)) { const d = r.data as unknown as Record<string, unknown>; lines.push([r.id, r.day ?? '', ...fields.map(f => { const v = d[f]; return isMoney(f) && typeof v === 'number' ? v / 100 : name(f, v) ?? v; })].map(cell).join(',')); }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
