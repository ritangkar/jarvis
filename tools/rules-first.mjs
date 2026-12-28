// Rules first (19-Build-Plan, section 4): stops a release whose security rules the owner has not published yet.
// After the owner has pasted new rules, run "node tools/rules-first.mjs --published" and commit firebase/rules-status.json.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const F = 'firebase/rules-status.json', hash = createHash('sha256').update(readFileSync('firebase/firestore.rules.template')).digest('hex').slice(0, 16);
const s = JSON.parse(readFileSync(F, 'utf8'));
if (process.argv[2] === '--published') { writeFileSync(F, JSON.stringify({ published: hash, note: s.note }, null, 2) + '\n'); console.log(`marked as published: ${hash}`); }
else if (s.published === hash) console.log(`✓ the published rules match (${hash})`);
else if (s.published === 'first-setup') console.log('✓ first set-up: the app itself shows the rules to publish');
else if (process.env.GITHUB_REF && process.env.GITHUB_REF !== 'refs/heads/main') console.log(`::warning::The security rules changed (${s.published} → ${hash}). The owner must publish them before the next release.`);
else { console.error(`::error::The security rules changed (${s.published} → ${hash}). Publish them in Firebase first (set-up guide, Part C), then mark them as published.`); process.exit(1); }
