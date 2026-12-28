// The Jarvis moment: once a day, under a second, and a press skips it. The app is ready behind it, so it never makes anyone wait.
import { useEffect, useState } from 'preact/hooks';
import { readLocal, writeLocal } from '../auth/local';
import { today } from './boot';
const due = (): boolean => readLocal<string>('hello') !== today.value && !matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Opening() {
  const [on, set] = useState(due); useEffect(() => { if (!on) return; writeLocal('hello', today.value); const t = setTimeout(() => set(false), 1020); return () => clearTimeout(t); }, []);
  if (!on) return null; const h = new Date().getHours(), words = `Good ${h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}`.split(' ');
  return <div class="opening" aria-hidden="true" onPointerDown={() => set(false)}><p>{words.map((w, n) => <><span style={{ '--n': n }}>{w}</span> </>)}</p>
    <div>{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ '--n': Math.abs(i - 20), '--h': `${Math.round(10 + 78 * Math.abs(Math.sin(i * 0.42) * Math.sin(i * 0.13 + 0.6)))}px`, '--k': (0.35 + 0.5 * Math.abs(Math.sin(i * 1.7))).toFixed(2) }} />)}</div></div>;
}
