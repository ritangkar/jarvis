// Goal progress and the balance wheel (FR-MND-02, FR-VIS-04). null means "no data yet", which is not 0.
export type GoalFacts =
  | { method: 'savings'; saved: number; target: number }
  | { method: 'weight'; startValue: number; targetValue: number; current: number | null }
  | { method: 'count' | 'habit'; count: number; targetValue: number }
  | { method: 'milestones'; milestones?: { done?: boolean }[] };

const clamp = (x: number): number => Math.max(0, Math.min(1, x));

export function goalProgress(g: GoalFacts): number | null {
  switch (g.method) {
    case 'savings': return g.target > 0 ? clamp(g.saved / g.target) : null;
    case 'weight': return g.current == null || g.startValue === g.targetValue ? null : clamp((g.current - g.startValue) / (g.targetValue - g.startValue));
    case 'count': case 'habit': return g.targetValue > 0 ? clamp(g.count / g.targetValue) : null;
    default: return g.milestones?.length ? g.milestones.filter(m => m.done).length / g.milestones.length : null;
  }
}
/** Half goals, half habits; one alone if the other has no data (D-106). */
export function wheelScore(goalValues: (number | null)[], habitValues: (number | null)[]): number | null {
  const avg = (a: (number | null)[]): number | null => { const v = a.filter((x): x is number => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const g = avg(goalValues), h = avg(habitValues);
  return g == null ? h : h == null ? g : (g + h) / 2;
}
