// Named shapes used inside records. Referred to by schema.json; keep them small and plain.
export interface Link { label: string; url: string; drive?: boolean }
export interface Step { id: string; text: string; done?: boolean }
export interface SourceRef { type: string; id: string; item?: string }
export interface Rule { freq: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'; days?: number[]; dayOfMonth?: number }
export interface Exception { status?: 'done' | 'skipped' | 'dropped'; doneAt?: number; movedTo?: string; override?: Record<string, unknown> }
export type Exceptions = Record<string, Exception>;
export interface ListItem { text: string; qty?: string; done?: boolean; order?: number }
export type ListItems = Record<string, ListItem>;
export interface Pause { from: string; to: string | null }
export interface Sleep { bed?: string; wake?: string; minutes?: number; quality?: number }
export type NumMap = Record<string, number>;
export type BoolMap = Record<string, boolean>;
export type Journal = Record<string, { q: string; text: string }>;
export interface Allowance { allowance: number; parts: Record<string, number>; at: number }
export type PromptMap = Record<string, { until?: string; dismissed?: boolean; at?: number }>;
export interface MealItem {
  meal: string; foodId?: string; name: string; qty: number; unit: string; grams?: number;
  kcal?: number; protein?: number; carbs?: number; fat?: number; fiber?: number; confidence?: string; at: number;
}
export type MealItems = Record<string, MealItem>;
export type Satisfied = Record<string, { date: string; txnId: string }>;
export interface CheckEntry { account: string; expected: number; actual: number; txnId?: string; note?: string }
export interface Per { amount: number; unit: string }
export interface Nutrition { kcal: number; protein?: number; carbs?: number; fat?: number; fiber?: number }
export interface Serving { id: string; label: string; amount: number }
export interface Ingredient { foodId?: string; name: string; grams: number; kcal?: number; protein?: number; carbs?: number; fat?: number }
export interface WorkoutSet { reps?: number; weightG?: number; seconds?: number; done?: boolean }
export interface WorkoutItem { exerciseId: string; name: string; kind: string; sets: WorkoutSet[]; skipped?: boolean }
export interface Metric { savingsGoalId?: string; habitId?: string; count?: 'workouts' | 'habit'; startValue?: number; targetValue?: number; start?: string }
export interface Milestone { id: string; text: string; done?: boolean; date?: string }
export type FollowUps = Record<string, { text: string; taskId?: string; done?: boolean }>;
export type Json = Record<string, unknown>;
export interface ProjectResult { handoffId: string; reportId: string; summary: string; links: Link[]; date: string }
export interface EvidenceRef { type: string; id: string }
export interface Requirement { id: string; text: string; state: 'met' | 'progress' | 'gap'; skillId?: string }
export interface PlanStep { id: string; text: string; date?: string; goalId?: string; taskId?: string }
export interface BoardItem {
  kind: 'text' | 'note' | 'colour' | 'picture' | 'link'; x: number; y: number; w: number; h: number; z: number;
  text?: string; colour?: string; imageId?: string; url?: string;
}
export type BoardItems = Record<string, BoardItem>;
export interface CapEvent { at: number; status: string; by: string; note?: string }
export interface Included { type: string; id: string; label: string }
export interface Area { id: string; name: string; order: number; archived?: boolean }
/** Paid in another currency. amount in hundredths of it, rate = rupees for one unit. */
export interface Fx { amount: number; currency: string; rate: number; source?: string }
export type TextMap = Record<string, string>;
export type Talks = Record<string, { date: string; text?: string }>;
export type UpkeepLog = Record<string, { date: string; cost?: number; note?: string; txnId?: string }>;
export interface Lesson { id: string; text: string; done?: boolean; date?: string; url?: string }
export interface Module { id: string; name: string; lessons: Lesson[] }
export interface CustomField { id: string; on: string; label: string }
/** Choices that need no field of their own. */
/** The tree (5.4.2): what was used of the waterings, and the finished trees. How many there are is counted from the habits. */
export interface TreeData { since: string; used: number; grove: { from: string; to: string }[] }
export interface Prefs { /** The tree that grows with the habits. */ tree?: TreeData; fields?: CustomField[]; docKinds?: string[]; revise?: { hard: number; good: number; easy: number }; essential?: string[]; /** Parts of Today the owner does not want to see. */ hide?: string[]; /** Their order, first to last. */ order?: string[]; /** The scene of the app (5.4.1). */ scene?: string; /** The owner's own goal of steps a day. */ stepGoal?: number; /** The picture the owner chose for a habit: one of the app's, or an image record of their own. */ habitPics?: Record<string, HabitPicture>; /** The owner's own words for the box on home. */ dayWords?: Record<string, 'task' | 'appointment' | 'note'>; /** Rest between two sets; 0 is off. */ restSeconds?: number }
export interface HabitPicture { pic?: string; image?: string }
