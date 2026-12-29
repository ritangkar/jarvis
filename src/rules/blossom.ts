// The blossom tree. Same tree every time; only its growth changes. Drawn in a 322 by 300 box, from the owner's design.
export const PINK = ['#E88FA8', '#F2AFC0', '#F8D3DC', '#FBE6EA'], GREEN = ['#7FB08A', '#5E9670', '#A5C99A'];
export interface TreeDrawing { wood: { d: string; w: string }[]; leaves: { d: string; c: string }[] }
const rnd = (id: number, n: number): number => { const x = Math.sin(id * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, clamp = (x: number): number => Math.max(0, Math.min(1, x)), f1 = (x: number): string => x.toFixed(1);
const blob = (x: number, y: number, rx: number, ry: number): string => `M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0`;
const LENGTH = [56, 40, 31, 24, 18, 14, 10], WIDTH = [15, 10.5, 7.5, 5, 3.4, 2.4, 1.7];
/** g runs from 0 (a seed) to 1 (full blossom). */
export function drawTree(g: number): TreeDrawing {
  const wood = Array<string>(7).fill(''), green = GREEN.map(() => ''), pink = PINK.map(() => ''), open = clamp((g - 0.62) / 0.36), leafy = clamp((g - 0.12) / 0.4);
  const go = (x: number, y: number, a: number, d: number, id: number): void => {
    const f = clamp(g * 9.5 - d * 1.05); if (f <= 0) return; const len = LENGTH[d]! * f * (0.62 + 0.38 * g) * (0.85 + 0.3 * rnd(id, 1)), x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len, k = (rnd(id, 2) - 0.5) * len * 0.3;
    wood[d] += `M${f1(x)} ${f1(y)}Q${f1((x + x2) / 2 + k)} ${f1((y + y2) / 2)} ${f1(x2)} ${f1(y2)}`;
    if (d >= 3 || g < 0.45) for (let i = 0; i < (d >= 5 ? 3 : 2); i++) { const r = rnd(id, 10 + i), px = x2 + (rnd(id, 20 + i) - 0.5) * 20 * f, py = y2 + (rnd(id, 30 + i) - 0.5) * 16 * f; if (rnd(id, 40 + i) < open * 0.86) pink[Math.floor(r * 4)] += blob(px, py, 5 + 4 * r, 4.5 + 3 * r); else if (rnd(id, 50 + i) < 0.35 + leafy) green[Math.floor(r * 3)] += blob(px, py, (3.5 + 4 * r) * (0.6 + 0.4 * f), (3 + 2.5 * r) * (0.6 + 0.4 * f)); }
    if (d < 6 && f > 0.55) { const n = d > 0 && rnd(id, 3) > 0.72 ? 3 : 2, w = d === 0 ? 0.62 : 0.5; for (let i = 0; i < n; i++) go(x2, y2, a * 0.92 + (i / (n - 1) - 0.5) * 2 * w * (0.8 + 0.4 * rnd(id, 5 + i)), d + 1, id * 3 + i + 1); }
  };
  if (g > 0.012) go(158, 270, -0.03, 0, 1);
  return { wood: wood.map((d, i) => ({ d: d || 'M0 0', w: f1(WIDTH[i]! * (0.25 + 0.75 * g)) })), leaves: [...green.map((d, i) => ({ d: d || 'M0 0', c: GREEN[i]! })), ...pink.map((d, i) => ({ d: d || 'M0 0', c: PINK[i]! }))] };
}
