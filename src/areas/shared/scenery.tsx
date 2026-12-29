// The scene of the app behind the top of Money, Body and Mind (5.4.1). Decoration: nothing is said by it alone.
import { useEffect, useRef } from 'preact/hooks';
import { nowMs } from '../../app/boot';
import { dark, scene } from '../../app/theme';
import { localTime, minutes } from '../../rules/dates';
import { boatAt } from '../../rules/home';
import { sceneLook } from '../../rules/look';
import { ART } from './art';
/** The pages that have it: the first of each of the three areas. Lists, forms and records keep their small pictures. */
export const SCENIC = new Set(['money', 'body', 'mind/goals', 'mind/breathe', 'mind/tree']);
export function Scenery() {
  const now = minutes(localTime(new Date(nowMs.value))), look = sceneLook(scene.value, now, dark.value), at = scene.value === 'river' ? boatAt(now) : null, boat = useRef<HTMLImageElement>(null); useEffect(() => { boat.current?.style.setProperty('--at', String(at ?? 0)); }, [at, look]);
  const file = `${ART}scenes/${scene.value}-${look}`; return <div class="scenery" aria-hidden="true" data-light={look === 'evening' || look === 'sunset' ? 'low' : 'high'}><img src={`${file}.svg`} alt="" draggable={false} />{at !== null && <img class="sail" ref={boat} src={`${file}-boat.svg`} alt="" draggable={false} />}</div>;
}
