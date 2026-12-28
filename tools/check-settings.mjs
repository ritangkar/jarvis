// Says which of the five settings look wrong, by name only. Never prints a value.
const shape = {
  VITE_FIREBASE_API_KEY: /^AIza[\w-]{30,}$/, VITE_FIREBASE_AUTH_DOMAIN: /^[a-z0-9-]+\.(firebaseapp\.com|web\.app)$/, VITE_FIREBASE_PROJECT_ID: /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/,
  VITE_FIREBASE_APP_ID: /^1:\d+:web:[0-9a-f]+$/, VITE_GOOGLE_WEB_CLIENT_ID: /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/,
};
let bad = 0;
for (const [n, re] of Object.entries(shape)) {
  const v = process.env[n] ?? '', name = n.replace('VITE_', '');
  if (re.test(v)) { console.log(`looks right  ${name}`); continue; }
  bad++; console.log(`::warning::${name} ${v === '' ? 'is empty' : v !== v.trim() ? 'has a space or a new line around it' : /["',]/.test(v) ? 'has quotes or a comma in it' : 'does not have the usual form'}`);
}
// Project number inside both IDs must match, or sign-in would use another project.
const a = /^1:(\d+):/.exec(process.env.VITE_FIREBASE_APP_ID ?? '')?.[1], c = /^(\d+)-/.exec(process.env.VITE_GOOGLE_WEB_CLIENT_ID ?? '')?.[1];
if (a && c && a !== c) { bad++; console.log('::warning::GOOGLE_WEB_CLIENT_ID and FIREBASE_APP_ID belong to different projects'); }
if (bad && process.env.GITHUB_REF === 'refs/heads/main') { console.log('::error::Correct the settings before publishing.'); process.exit(1); }
