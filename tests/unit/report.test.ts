import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const report = JSON.parse(readFileSync('docs/completion-report.json', 'utf8')) as { handoff_id: string; package_id: string; released: boolean; requirements: { id: string; tested: string; deployed: boolean; verified_by_user: boolean; evidence: string[] }[]; real_devices: { confirmed_by_user: boolean }[] };
test('NFR-15 NFR-12 the completion report lists all 121 requirements with evidence, and claims nothing the owner did not say', () => {
  const caps = JSON.parse(readFileSync('public/capabilities.json', 'utf8')) as { id: string }[], ids = report.requirements.map(r => r.id); expect(ids).toEqual([...caps.filter(c => !/^CAP-(ADD|V3)/.test(c.id)).map(c => c.id.replace('CAP-', 'FR-')), ...Array.from({ length: 15 }, (_, i) => `NFR-${String(i + 1).padStart(2, '0')}`)]); expect(new Set(ids).size).toBe(121); expect([report.handoff_id, report.package_id]).toEqual(['JRV-A1-20261228-001', 'JRV-A2-20261228-001']);
  for (const r of report.requirements) { expect(r.evidence.length, r.id).toBeGreaterThan(0); expect(['successfully', 'with_limitations', 'not_tested', 'failed']).toContain(r.tested); expect(r.deployed).toBe(report.released); } const owner = existsSync('docs/owner-checks.json') ? (JSON.parse(readFileSync('docs/owner-checks.json', 'utf8')) as { requirements: string[] }).requirements : []; expect(report.requirements.filter(r => r.verified_by_user).map(r => r.id).sort()).toEqual([...owner].sort());
});
test('V3-22 the report lists every part of version 3 with a test, and calls none deployed before it is', () => {
  const v3 = (JSON.parse(readFileSync('docs/completion-report.json', 'utf8')) as { version_3: { id: string; evidence: string[]; deployed_and_verified: boolean; tested: string }[] }).version_3, list = (JSON.parse(readFileSync('docs/v3/features.json', 'utf8')) as { features: { id: string }[] }).features;
  expect(v3.map(f => f.id)).toEqual(list.map(f => f.id)); for (const f of v3) { expect(f.evidence.length, f.id).toBeGreaterThan(0); expect(f.deployed_and_verified).toBe(report.released); }
});
