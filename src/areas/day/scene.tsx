// The river at the top of home (5.0, 2.1). It stands still: the boat is placed when the page opens, and at most once a minute after that.
import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { theme } from '../../app/theme';
import { boatAt, sceneAt, type SceneTime } from '../../rules/home';
import { ART } from '../shared/art';

const SAYS: Record<SceneTime, string> = { morning: 'in the first light', day: 'under a high sun', evening: 'at sunset', night: 'by moonlight' };
export const isDark = (): boolean => document.documentElement.dataset.theme === 'dark';
export function Scene({ minute, date, main, second, actions }: { minute: number; date: ComponentChildren; main: string; second?: string; actions: ComponentChildren }) {
  void theme.value; const at = sceneAt(minute, isDark()), boat = useRef<HTMLImageElement>(null), p = boatAt(minute); useEffect(() => { boat.current?.style.setProperty('--at', String(p)); }, [p, at]);
  return <header class="scene" data-time={at}><div class="scene-pic" role="img" aria-label={`A wooden boat on a river ${SAYS[at]}, further across as the day goes on`}><picture><source media="(min-width:440px)" srcset={`${ART}river/${at}-wide.svg`} /><img class="land" src={`${ART}river/${at}.svg`} alt="" width={390} height={330} draggable={false} /></picture><img class="boat" ref={boat} src={`${ART}river/${at}-boat.svg`} alt="" width={120} height={60} draggable={false} /></div>
    <div class="scene-top"><div class="date">{date}</div><div class="acts">{actions}</div></div><h1 tabIndex={-1}>{main}{second && <> <span>{second}</span></>}</h1></header>;
}
