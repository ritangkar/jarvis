// Starts Google's Firestore emulator, runs a command, stops the emulator. Needs Java 25. Uses invented data and a demo project only.
// JAVA25 can point at a Java 25 binary; FIRESTORE_JAR at an already downloaded emulator.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const VERSION = '1.23.0', PORT = 8085;
const dir = join(homedir(), '.cache', 'jarvis-emulator'), jar = process.env.FIRESTORE_JAR ?? join(dir, `cloud-firestore-emulator-v${VERSION}.jar`);
if (!existsSync(jar)) {
  console.log('Downloading the Firestore emulator…'); mkdirSync(dir, { recursive: true });
  const r = await fetch(`https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v${VERSION}.jar`);
  if (!r.ok) { console.error('Download failed', r.status); process.exit(1); }
  writeFileSync(jar + '.part', Buffer.from(await r.arrayBuffer())); renameSync(jar + '.part', jar);
}
const java = process.env.JAVA25 ?? ['/usr/lib/jvm/java-25-openjdk-amd64/bin/java'].find(existsSync) ?? 'java';
const emu = spawn(java, ['-jar', jar, '--host', '127.0.0.1', '--port', String(PORT)], { stdio: ['ignore', 'ignore', 'pipe'] });
let err = ''; emu.stderr.on('data', d => { err = (err + d).slice(-4000); });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; !(await up()); i++) { if (i > 120 || emu.exitCode !== null) { console.error('The emulator did not start.\n' + err); emu.kill(); process.exit(1); } await new Promise(r => setTimeout(r, 250)); }
const [cmd, ...args] = process.argv.slice(2);
const child = spawn('npx', [cmd, ...args], { stdio: 'inherit', env: { ...process.env, FIRESTORE_EMULATOR_HOST: `127.0.0.1:${PORT}`, GCLOUD_PROJECT: 'demo-jarvis' } });
child.on('exit', code => { emu.kill(); process.exit(code ?? 1); });
