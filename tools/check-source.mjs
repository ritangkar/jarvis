// Fails the build when the repository holds an AI library or address (NFR-01), a secret or personal data (NFR-03, NFR-04),
// a rule broken in the code structure (NFR-11), or stale generated files.
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

export const AI = /\b(openai|anthropic-ai|langchain|ollama|cohere-ai|mistralai|groq-sdk|replicate|huggingface|transformers\.js|web-?llm|onnxruntime|tensorflow|llamaindex|firebase\/(ai|vertexai)|generative-ai)\b|api\.(openai|anthropic|mistral|cohere|groq)\.|generativelanguage\.googleapis|aiplatform\.googleapis/i;
export const SECRET = /-----BEGIN [A-Z ]*PRIVATE KEY|GOCSPX-[\w-]{10,}|AIza[\w-]{30,}|"private_key"\s*:|client_secret["']?\s*[:=]\s*["'][\w-]{8,}|gh[pousr]_[A-Za-z0-9]{30,}|[\w.+-]+@(gmail|googlemail|yahoo|outlook|hotmail)\.com/i;
/** What is wrong with one file, as [rule, line] pairs. */
export function problems(path, text) {
  const out = [], lines = text.split('\n');
  const isSource = /^(src|public|index\.html|vite\.config)/.test(path), isSeed = path === 'public/work-seed.json';
  lines.forEach((l, i) => {
    if (SECRET.test(l)) out.push(['secret or personal data', i + 1]);
    if (((isSource && !isSeed) || path === 'package.json') && AI.test(l)) out.push(['AI library or address', i + 1]);
    if (path.startsWith('src/')) {
      if (/dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\(|new Function\(/.test(l)) out.push(['HTML or code from data', i + 1]);
      if (/localStorage\.clear\(|sessionStorage\.clear\(|indexedDB\.databases\(/.test(l)) out.push(['touches other sites\' storage', i + 1]);
      if (/(from|import\()\s*['"]firebase/.test(l) && !/^src\/(auth|data\/firestore)/.test(path)) out.push(['Firebase outside auth and data', i + 1]);
      if (path.startsWith('src/rules/') && (/from '\.\.\/(?!data\/(shapes|schema\.gen)')/.test(l) || /Date\.now\(|new Date\(\)/.test(l))) out.push(['rules must be pure', i + 1]);
      if (/^src\/(areas|app|design)\//.test(path) && /from ['"]dexie|JarvisDb/.test(l) && !path.startsWith('src/app/boot')) out.push(['screens must use services', i + 1]);
    }
  });
  return out;
}
if (process.argv[1]?.endsWith('check-source.mjs')) {
  const files = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n').filter(f => f && existsSync(f) && !/\.(png|woff2|ico|webp|jpg)$/.test(f) && f !== 'package-lock.json' && !/^tests\/unit\/checks/.test(f) && f !== 'tools/check-source.mjs');
  let bad = 0; const say = m => { console.error('✗ ' + m); bad++; };
  for (const f of files) for (const [rule, line] of problems(f, readFileSync(f, 'utf8'))) say(`${f}:${line}: ${rule}`);
  for (const f of execSync('git ls-files', { encoding: 'utf8' }).split('\n')) if (/^\.handoff|Screenshots-|jarvis-backup-|serviceAccount|(^|\/)\.env(\.(?!example)|$)|\.zip$/.test(f)) say(`${f} must not be committed`);
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  for (const p of Object.keys(lock.packages)) if (AI.test(p) && !p.includes('@firebase/ai')) say(`AI package installed: ${p}`);
  const allowed = new Set(['preact', '@preact/signals', 'dexie', 'firebase', 'minisearch', 'workbox-window']);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const [n, v] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) if (!/^\d/.test(v)) say(`${n} is not pinned to an exact version`);
  for (const n of Object.keys(pkg.dependencies)) if (!allowed.has(n)) say(`${n} is a new runtime library: write the reason in docs/decisions.md and allow it here`);
  const hist = spawnSync('git', ['log', '--all', '-p', '--no-color', '--', '.', ':!package-lock.json', ':!tests/unit/checks.test.ts', ':!tools/check-source.mjs'], { encoding: 'utf8', maxBuffer: 1 << 29 }).stdout ?? '';
  if (hist.split('\n').some(l => l.startsWith('+') && SECRET.test(l))) say('a secret or personal data is in the history');
  if (spawnSync('node', ['tools/generate.mjs', '--check'], { stdio: 'inherit' }).status) bad++;
  console.log(bad ? `${bad} problem(s)` : `✓ ${files.length} files checked: no AI, no secrets, structure and generated files fine`);
  process.exit(bad ? 1 : 0);
}
