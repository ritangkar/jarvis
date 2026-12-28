// Generates, from schema.json only:
//   src/data/schema.gen.ts            types and field lists
//   firebase/firestore.rules.template security rules, with OWNER_UID left in for the set-up screen to fill
// Run "npm run generate". "--check" fails when the files on disk are out of date.
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../' + p, import.meta.url);
const schema = JSON.parse(readFileSync(at('schema.json'), 'utf8'));
const types = Object.entries(schema.types);
const list = a => '[' + a.map(x => `'${x}'`).join(',') + ']';
const kindOf = (t, f) => schema.types[t].kinds?.[f] ?? schema.fieldKinds[f];

// ---------- TypeScript ----------
const TS = { short: 'string', text: 'string', blob: 'string', date: 'string', time: 'string', month: 'string', id: 'string',
  bool: 'boolean', int: 'number', num: 'number', links: 'S.Link[]', strs: 'string[]' };
const tsType = k => TS[k] ?? 'S.' + k;
const cap = s => s[0].toUpperCase() + s.slice(1);
export function makeTypes() {
  let o = '// GENERATED from schema.json by tools/generate.mjs. Do not edit.\nimport type * as S from \'./shapes\';\n\n';
  o += `export const SCHEMA_VERSION = ${schema.schemaVersion};\n\n`;
  for (const [t, d] of types) {
    o += `export interface ${cap(t)}Data {\n`;
    for (const f of d.fields) o += `  ${f}${d.required.includes(f) ? '' : '?'}: ${tsType(kindOf(t, f))};\n`;
    o += '}\n';
  }
  o += '\nexport interface DataOf {\n' + types.map(([t]) => `  ${t}: ${cap(t)}Data;\n`).join('') + '}\n';
  o += 'export type RecType = keyof DataOf;\n\n';
  o += 'export interface TypeInfo { area: string; sensitivity: string; versions: \'none\' | \'year\' | \'forever\'; merge: \'record\' | \'fields\'; required: string[]; kinds: Record<string, string> }\n';
  o += 'export const TYPES: Record<RecType, TypeInfo> = {\n';
  for (const [t, d] of types) o += `  ${t}: ${JSON.stringify({ area: d.area, sensitivity: d.sensitivity, versions: d.versions, merge: d.merge, required: d.required, kinds: Object.fromEntries(d.fields.map(f => [f, kindOf(t, f)])) })},\n`;
  return o + '};\n';
}

// ---------- security rules ----------
// Extra checks beyond the field lists. Money is whole paise; sizes are bounded.
const EXTRA = {
  account: 'd.opening is int && d.everyday is bool',
  txn: "d.amount is int && (d.kind == 'adjustment' || d.amount > 0)",
  budget: 'd.limit is int && d.limit >= 0',
  allocation: 'd.amount is int && d.amount > 0',
  valuation: 'd.value is int',
  image: 'd.b64.size() <= 280000',
  capability: "d.status in ['proposed','planned','implemented','tested','deployed','verified_operational','failed','retired']",
  bill: 'd.amount is int && d.amount >= 0',
  savingsGoal: 'd.target is int && d.target > 0',
  debt: 'd.original is int && d.opening is int && d.opening >= 0',
  purchase: 'd.amount is int && d.amount > 0',
};
const AREAS = ['Day', 'Habits', 'Body', 'Money', 'Mind', 'Work', 'Profile', 'Views', 'System', 'Household', 'Travel', 'Learning', 'Insights'];
export function makeRules() {
  const inArea = a => types.filter(([, d]) => d.area === a);
  const fn = a => `    function fields${a}(t, d) {\n      return ${inArea(a).map(([t, d]) =>
    `(t == '${t}' && has(d, ${list(d.required)}, ${list(d.fields)})${EXTRA[t] ? ' && ' + EXTRA[t] : ''})`).join('\n        || ')};\n    }\n`;
  const env = list(schema.envelope);
  return `rules_version = '2';
// Jarvis security rules. GENERATED from schema.json: do not edit by hand.
// OWNER_UID is replaced with the owner's Firebase user ID on the app's set-up screen, then pasted into the console.
// Everything not listed here is refused.
service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid && uid == 'OWNER_UID';
    }
    function shortText(v, n) { return v is string && v.size() > 0 && v.size() <= n; }
    function dayOk(v) { return v == null || (v is string && v.matches('^20[0-9]{2}-[01][0-9]-[0-3][0-9]$')); }
    function has(d, required, allowed) { return d.keys().hasAll(required) && d.keys().hasOnly(allowed); }

${AREAS.map(fn).join('')}    function dataOk(t, d) {
      return d is map && (${AREAS.map(a => `(t in ${list(inArea(a).map(([t]) => t))} && fields${a}(t, d))`).join('\n        || ')});
    }
    // The envelope is the same for every record.
    function envelopeOk(n, id) {
      return n.keys().hasOnly(${env})
        && n.keys().hasAll(${env})
        && n.id == id && shortText(id, 80) && n.v is int && n.v > 0 && dayOk(n.day)
        && n.createdAt is int && n.editedAt is int && n.editedAt < request.time.toMillis() + 86400000
        && shortText(n.editedBy, 40) && shortText(n.opId, 80)
        && n.syncedAt == request.time
        && (n.deletedAt == null || n.deletedAt is int)
        && dataOk(n.type, n.data);
    }

    match /owners/{uid} {
      function state() { return get(/databases/$(database)/documents/owners/$(uid)/meta/state).data; }

      allow read, write: if false;

      match /meta/state {
        allow read: if isOwner(uid);
        allow create, update: if isOwner(uid)
          && request.resource.data.keys().hasOnly(['schema','activeSet','changedAt','deleting'])
          && request.resource.data.schema is int && shortText(request.resource.data.activeSet, 40)
          && request.resource.data.deleting is bool && request.resource.data.changedAt == request.time;
        allow delete: if isOwner(uid) && resource.data.deleting == true;
      }
      match /sets/{setId}/records/{id} {
        allow read: if isOwner(uid);
        allow create: if isOwner(uid) && envelopeOk(request.resource.data, id);
        allow update: if isOwner(uid) && envelopeOk(request.resource.data, id)
          && request.resource.data.type == resource.data.type
          && request.resource.data.createdAt == resource.data.createdAt;
        // Only binned records can be removed for good, except in an old set or during account deletion.
        allow delete: if isOwner(uid)
          && (resource.data.deletedAt != null || state().activeSet != setId || state().deleting == true);
      }
      match /sets/{setId}/versions/{opId} {
        allow read: if isOwner(uid);
        allow create: if isOwner(uid)
          && request.resource.data.keys().hasOnly(['opId','recId','type','editedAt','editedBy','syncedAt','reason','before'])
          && request.resource.data.opId == opId && shortText(request.resource.data.recId, 80)
          && request.resource.data.type in ${list(types.map(([t]) => t))}
          && request.resource.data.editedAt is int && request.resource.data.syncedAt == request.time
          && request.resource.data.reason in ['edit','conflict','delete','restore','import','undo']
          && (request.resource.data.before == null || request.resource.data.before is map);
        allow update: if false;
        allow delete: if isOwner(uid)
          && (state().activeSet != setId || state().deleting == true
              || resource.data.editedAt < request.time.toMillis() - 31536000000);
      }
    }
  }
}
`;
}

const OUT = [['src/data/schema.gen.ts', makeTypes], ['firebase/firestore.rules.template', makeRules]];
if (process.argv[1]?.endsWith('generate.mjs')) {
  let stale = 0;
  for (const [p, make] of OUT) {
    const want = make(); let have = ''; try { have = readFileSync(at(p), 'utf8'); } catch { /* first run */ }
    if (have === want) continue;
    if (process.argv.includes('--check')) { console.error(`${p} is out of date. Run: npm run generate`); stale = 1; } else { writeFileSync(at(p), want); console.log('wrote', p); }
  }
  process.exit(stale);
}
