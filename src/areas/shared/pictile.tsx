// The picture tile: a press opens the page, its button does the everyday thing at once. Home, Body, Money and Life share it.
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, type IconName } from '../../design/icon';
import { href } from '../../app/router';
import { thingOf } from '../../app/pictures';
import type { Group } from '../../app/map';
import { ART } from './art';

/** A figure stays on one line: where it does not fit it gets smaller, never cut and never in two rows. */
export function useOneLine(figure: string | undefined) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const e = ref.current, box = e?.parentElement; if (!e || !box) return; let at = '';
    const look = (): void => { const now = `${box.clientWidth}/${getComputedStyle(document.documentElement).fontSize}`; if (now === at) return; at = now; e.style.setProperty('--fit', '1'); const room = e.clientWidth, need = e.scrollWidth; if (need > room) e.style.setProperty('--fit', String(Math.max(0.4, Math.floor((room / need) * 100) / 100))); };
    look(); const o = new ResizeObserver(() => requestAnimationFrame(look)); o.observe(box); return () => o.disconnect();
  }, [figure]); return ref;
}
export function PicTile({ to, name, figure, under, icon, press, act, art, thing, empty, warn, level }: { to: string; name: string; figure?: string; under: string; icon?: IconName; press?: string; act?: () => void; /** One of the three drawn for home, or one of the things. */ art?: string; thing?: string; empty?: boolean; warn?: boolean; level?: number | null }) {
  const fig = useOneLine(empty ? undefined : figure), fill = useRef<HTMLSpanElement>(null); useEffect(() => { fill.current?.style.setProperty('--level', String(level ?? 0)); }, [level]);
  return <div class={`htile ${level === undefined ? '' : 'wet'} ${figure === undefined ? 'door' : ''}`}>{typeof level === 'number' && <span class="lvl" ref={fill} aria-hidden="true"><svg viewBox="0 0 174 12" preserveAspectRatio="none"><path d="M0 12V7c22-9 44-9 66-2s44 7 66 0 30-5 42-1v8z" /></svg></span>}{art && <img class={`tileart ${art}`} src={`${ART}tiles/${art}.svg`} alt="" width={104} height={art === 'food' ? 104 : 84} draggable={false} />}{thing && <img class="tileart thingart" src={`${ART}things/${thing}.svg`} alt="" width={84} height={84} draggable={false} />}
    <a class="tl-in" href={href(to)}><span class="nm">{name}</span>{figure !== undefined && <span ref={fig} class={`fig ${empty ? 'none' : ''}`}>{warn && <Icon name="triangle-alert" small />}{figure}</span>}<span class="un">{under}</span></a>{act && icon && <button type="button" class="tilebtn" aria-label={press} title={press} onClick={act}><Icon name={icon} /></button>}</div>;
}
/** The sections of an area as tiles, each with how it stands. */
export const Doors = ({ groups, say, acts = {} }: { groups: Group[]; say: Record<string, () => string>; acts?: Record<string, [label: string, run: () => void]> }) => <div class="tilebox"><div class="tiles4 doors">{groups.map(g => { const path = g.pages[0]![0], a = acts[path]; return <PicTile key={path} to={path} name={g.name} thing={thingOf(path)} under={say[path]?.() ?? ''} {...(a ? { icon: 'plus' as const, press: a[0], act: a[1] } : {})} />; })}</div></div>;
