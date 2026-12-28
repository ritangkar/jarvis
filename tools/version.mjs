// Writes dist/version.json, so the workflow can see which version is live.
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('dist/version.json', JSON.stringify({ commit: (process.env.GITHUB_SHA ?? 'local').slice(0, 7), version: JSON.parse(readFileSync('package.json', 'utf8')).version }));
