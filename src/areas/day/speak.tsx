// The panel behind the mic of the phone (5.4, 3): it grows out of the button, listens while it is open, and saves nothing before Add.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button, Err, IconButton, openForms, toast } from '../../design/ui';
import { Icon } from '../../design/icon';
import { href, route } from '../../app/router';
import { speaking } from '../../app/shell';
import { plural } from '../../rules/format';
import { readLocal, writeLocal } from '../../auth/local';
import { setSettings, settings } from '../shared/settings';
import { hasSpeech, listen, type Hearing } from '../shared/speech';
import { DayRows, holdKeyboard, useDayText } from './type-day';

const EXAMPLES = ['Call Sam at 9', 'Buy milk tomorrow', 'Finished the report', 'Note the wifi password changed'], calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const Speak = ({ day }: { day: string }) => (speaking.value ? <Panel day={day} /> : null);
function Panel({ day }: { day: string }) {
  const box = useRef<HTMLDialogElement>(null), field = useRef<HTMLTextAreaElement>(null), ear = useRef<Hearing | null>(null), before = useRef(''), gone = useRef(false), pushed = useRef(false), path = useRef(route.value.path);
  const [on, setOn] = useState(false), [ask, setAsk] = useState(false), [line, setLine] = useState(''), [works, setWorks] = useState(() => hasSpeech() && readLocal<boolean>('micBroken') !== true), [leaving, setLeaving] = useState(false);
  const d = useDayText(day, (said, undo) => { shut(); toast(said, undo); }), { text, list } = d;
  const hush = (): void => { ear.current?.stop(); ear.current = null; setOn(false); }, write = (): void => { field.current?.focus(); };
  const hear = (): void => {
    hush(); if (gone.current || document.hidden) return; setLine(''); before.current = d.latest().trimEnd();
    ear.current = listen({ words: (t, final) => d.type(before.current ? `${before.current}\n${t}` : t, final ? 0 : 150), end: why => { ear.current = null; setOn(false); if (why === 'quiet') setLine('Nothing was heard.'); if (why === 'blocked') { setLine('The microphone is not allowed here. Type instead.'); write(); } if (why === 'broken') { writeLocal('micBroken', true); setWorks(false); write(); } } }); if (ear.current) setOn(true);
  };
  /** Runs backwards into the button, then it is gone. The microphone stops at once. */
  const shut = (back = true): void => { if (gone.current) return; gone.current = true; hush(); if (back && pushed.current) { pushed.current = false; history.back(); } setLeaving(true); setTimeout(() => { box.current?.close(); speaking.value = false; }, calm() ? 0 : 360); };
  useLayoutEffect(() => { const b = box.current!; b.showModal(); openForms.value++; return () => { openForms.value--; ear.current?.stop(); if (b.open) b.close(); document.querySelector<HTMLElement>('.dock .plus')?.focus({ preventScroll: true }); }; }, []);
  useEffect(() => {
    // Back closes the panel and stays on the page.
    history.pushState({ ...(history.state as object | null), panel: true }, ''); pushed.current = true;
    const pop = (): void => { pushed.current = false; shut(false); }, hide = (): void => { if (document.hidden) hush(); }; window.addEventListener('popstate', pop); document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', hush);
    return () => { gone.current = true; ear.current?.stop(); window.removeEventListener('popstate', pop); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', hush); };
  }, []);
  // It listens as soon as the text of last time is there. The first time the notice comes before anything is heard.
  useEffect(() => { if (!d.ready) return; if (!works) write(); else if (settings().micNoticeSeen) hear(); else setAsk(true); }, [d.ready]);
  // On a new device the settings may arrive while the notice is open: who agreed before is not asked again. It listens only at the next press.
  const agreed = Boolean(settings().micNoticeSeen); useEffect(() => { if (ask && agreed) setAsk(false); }, [agreed]);
  useEffect(() => { if (route.value.path !== path.current) shut(false); }, [route.value.path]);
  useLayoutEffect(() => { const e = field.current; if (!e) return; e.style.height = 'auto'; e.style.height = `${Math.min(e.scrollHeight, 224)}px`; if (on) e.scrollTop = e.scrollHeight; }, [text, ask]);
  const agree = (): void => { setAsk(false); void setSettings(s => ({ ...s, micNoticeSeen: true })); hear(); };
  return <dialog ref={box} class={`speak ${leaving ? 'leaving' : ''}`} aria-labelledby="speak-h" onCancel={e => { e.preventDefault(); shut(); }} onClick={e => { if (e.target === box.current) shut(); }} onMouseDown={holdKeyboard}><div class="speak-in">
    <header><h2 id="speak-h">What's on your mind?</h2><IconButton label="Close" icon="x" onClick={() => shut()} /></header>
    {ask ? <div class="speak-ask"><p>Your browser may send your voice to its maker, such as Google or Apple, to turn it into text. Don't say health, money or work details.</p><div class="actions"><Button onClick={() => { setAsk(false); setLine(''); write(); }}>Type instead</Button><Button kind="main" onClick={agree}>I understand</Button></div></div> : <>
      <textarea ref={field} aria-label="Your words" rows={1} maxLength={5000} autocomplete="off" placeholder={on ? 'Say it, or type here' : 'Type here'} value={text} onInput={e => { hush(); d.type(e.currentTarget.value); }} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); hush(); void d.add(); } }} />
      <div class="speak-list"><DayRows d={d} day={day} />{!list.length && <div class="speak-eg"><span>For example</span>{EXAMPLES.map(x => <p key={x}>{x}</p>)}</div>}{d.err && <Err>{d.err}</Err>}{d.out > 0 && <button type="button" class="link" onClick={d.bringBack}>{d.out} left out, bring back</button>}<a class="link how" href={href('settings/words')}>How this works</a></div></>}
    <p class="vh" role="status">{on ? 'Listening' : line || (text.trim() ? `${plural(list.length, 'thing')} found` : '')}</p>
    <footer><span class="speak-say" aria-hidden="true">{ask ? '' : !works ? "Speaking doesn't work here. Your keyboard's own mic does." : on ? 'Listening' : line || (text ? '' : 'Tap to speak')}</span>
      <span class="speak-mic">{on && <><i /><i /></>}{works && !ask && <button type="button" aria-label={on ? 'Stop listening' : 'Speak'} onClick={() => (on ? hush() : hear())}>{on ? <b aria-hidden="true" /> : <Icon name="mic" />}</button>}</span>
      <span class="speak-add">{list.length > 0 && !ask && <button type="button" class="btn dark" disabled={d.busy} onClick={() => { hush(); void d.add(); }}>Add {list.length}<span class="vh"> {list.length === 1 ? 'thing' : 'things'}</span></button>}</span></footer></div></dialog>;
}
