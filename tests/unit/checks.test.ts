import { expect, test } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// @ts-expect-error plain script
import { problems } from '../../tools/check-source.mjs';
const rules = (p: string, t: string): string[] => problems(p, t).map((x: [string, number]) => x[0]);

test('NFR-01: the build check catches a planted AI library, address and key', () => {
  for (const bad of ["import OpenAI from 'openai'", "import x from '@anthropic-ai/sdk'", "fetch('https://api.openai.com/v1')", "import { getAI } from 'firebase/ai'", "fetch('https://generativelanguage.googleapis.com')"]) expect(rules('src/x.ts', bad), bad).toContain('AI library or address');
  expect(rules('src/x.ts', "const label = 'Prepare a prompt for Claude'")).toEqual([]);
});
test('NFR-03: planted secrets and personal data are caught', () => {
  const fake = ['-----BEGIN PRIVATE KEY-----', 'GOCSPX-' + 'a'.repeat(20), 'AIza' + 'b'.repeat(35), '"private_key": "x"', 'someone' + '@' + 'gmail.com'];
  for (const s of fake) expect(rules('docs/x.md', s), s).toContain('secret or personal data');
});
test('D-103 18 s2: other sites\' storage, HTML from data and Firebase in screens are caught', () => {
  expect(rules('src/a.ts', 'localStorage.clear()')).toHaveLength(1); expect(rules('src/a.tsx', 'el.innerHTML = note')).toHaveLength(1);
  expect(rules('src/areas/a.tsx', "import x from 'firebase/auth'")).toHaveLength(1); expect(rules('src/rules/a.ts', 'const t = Date.now()')).toHaveLength(1);
});
test('NFR-11: generated files match schema.json, and the README exists', () => {
  expect(spawnSync('node', ['tools/generate.mjs', '--check']).status).toBe(0); expect(existsSync('README.md')).toBe(true);
  for (const f of readdirSync('src/rules')) expect(problems(`src/rules/${f}`, readFileSync(`src/rules/${f}`, 'utf8')), f).toEqual([]);
});
