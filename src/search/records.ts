// One index over all records, in memory only (10-Architecture, section 9). It is brought up to date by differences, never written anywhere.
import MiniSearch from 'minisearch';
export interface Doc { id: string; type: string; area: string; title: string; text: string; tags: string[]; date: string; stamp: string }
export interface Query { words: string; area?: string; tag?: string; from?: string; to?: string }
export class RecordIndex {
  private ms = new MiniSearch<Doc>({ fields: ['title', 'text', 'tags'], extractField: (d, f) => (f === 'tags' ? d.tags.join(' ') : (d as unknown as Record<string, string>)[f]!), searchOptions: { prefix: true, fuzzy: t => (t.length >= 5 ? 1 : false), combineWith: 'AND', boost: { title: 3, tags: 2 }, weights: { fuzzy: 0.4, prefix: 0.8 } } });
  private docs = new Map<string, Doc>();
  get size(): number { return this.docs.size; }
  /** Adds what is new, replaces what changed, drops what is gone. */
  update(all: Doc[]): number {
    const seen = new Set<string>(); let n = 0; for (const d of all) { seen.add(d.id); const old = this.docs.get(d.id); if (old?.stamp === d.stamp) continue; if (old) this.ms.remove(old); this.ms.add(d); this.docs.set(d.id, d); n++; }
    for (const [id, d] of this.docs) if (!seen.has(id)) { this.ms.remove(d); this.docs.delete(id); n++; } return n;
  }
  tags(): string[] { return [...new Set([...this.docs.values()].flatMap(d => d.tags))].sort(); }
  find(q: Query): Doc[] {
    const ok = (d: Doc): boolean => (!q.area || d.area === q.area) && (!q.tag || d.tags.includes(q.tag)) && (!q.from || d.date >= q.from) && (!q.to || d.date <= q.to), w = q.words.trim();
    if (!w) return q.tag || q.from || q.to ? [...this.docs.values()].filter(ok).sort((a, b) => b.date.localeCompare(a.date)) : [];
    const exact = [...w.matchAll(/"([^"]+)"/g)].map(m => m[1]!.toLowerCase().trim()).filter(Boolean), plain = w.replace(/"/g, ' ').trim(), has = (d: Doc): boolean => exact.every(e => `${d.title} ${d.text} ${d.tags.join(' ')}`.toLowerCase().includes(e));
    return this.ms.search(plain).map(r => ({ d: this.docs.get(String(r.id))!, s: Math.round(r.score) })).filter(x => ok(x.d) && has(x.d)).sort((a, b) => b.s - a.s || b.d.date.localeCompare(a.d.date)).map(x => x.d);
  }
}
