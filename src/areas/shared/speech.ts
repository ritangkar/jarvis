// The browser's own speech service, for the panel on home (5.4, 3). Jarvis keeps only the words, never the sound.
interface Result { isFinal?: boolean; 0: { transcript: string } }
interface Engine { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort?(): void; onresult: ((e: { results: ArrayLike<Result> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const Make = (): (new () => Engine) | undefined => { const w = window as unknown as Record<string, new () => Engine>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const hasSpeech = (): boolean => Boolean(Make());
export interface Hearing { stop: () => void }
export interface Ears { /** Everything heard so far, and whether it may still change. */ words: (text: string, final: boolean) => void; /** quiet: nobody spoke. blocked: not allowed. broken: it does not work here. */ end: (why: 'done' | 'quiet' | 'blocked' | 'broken') => void }
/** Listens until a pause or until stop. After stop nothing more is taken in, whatever the service still sends. */
export function listen(ears: Ears): Hearing | null {
  const M = Make(); if (!M) return null; let over = false, heard = false; const finish = (why: 'done' | 'quiet' | 'blocked' | 'broken'): void => { if (over) return; over = true; ears.end(why); };
  try {
    const r = new M(); r.lang = 'en-IN'; r.interimResults = true; r.continuous = false;
    r.onresult = e => { if (over) return; const l = Array.from(e.results), t = l.map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); if (t) { heard = true; ears.words(t, l.every(x => x.isFinal !== false)); } };
    r.onerror = e => finish(['not-allowed', 'permission-denied'].includes(e.error) ? 'blocked' : ['no-speech', 'aborted'].includes(e.error) ? 'quiet' : heard ? 'done' : 'broken'); r.onend = () => finish(heard ? 'done' : 'quiet'); r.start();
    return { stop: () => { over = true; try { if (r.abort) r.abort(); else r.stop(); } catch { /* it had ended already */ } } };
  } catch { finish('broken'); return null; }
}
