import type { ComponentChildren } from 'preact';
/** A share as a ring, from the top. Nothing at all draws no round end. */
export function Ring({ share, size, w, colour, children }: { share: number | null; size: number; w: number; colour: string; children?: ComponentChildren }) {
  const r = 90 - w / 2 - 5, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, share ?? 0));
  return <span class="share"><svg width={size} height={size} viewBox="0 0 180 180" aria-hidden="true"><circle cx={90} cy={90} r={r} fill="none" class="share-t" stroke-width={w} />{v > 0 && <circle cx={90} cy={90} r={r} fill="none" class={colour} stroke-width={w} stroke-linecap="round" stroke-dasharray={`${Math.max(0.1, v * c)} ${c}`} transform="rotate(-90 90 90)" />}</svg>{children}</span>;
}
