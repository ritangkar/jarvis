// GENERATED from schema.json by tools/generate.mjs. Do not edit.
import type * as S from './shapes';

export const SCHEMA_VERSION = 1;

export interface TaskData {
  title: string;
  date?: string;
  time?: string;
  part?: string;
  duration?: number;
  area?: string;
  priority?: number;
  top?: boolean;
  notes?: string;
  links?: S.Link[];
  steps?: S.Step[];
  status?: string;
  doneAt?: number;
  goalId?: string;
  sourceRef?: S.SourceRef;
  projectId?: string;
  milestoneId?: string;
  tripId?: string;
  contactId?: string;
  itemId?: string;
  needs?: string[];
  stage?: string;
  spent?: number;
  who?: string;
  moved?: number;
  chore?: boolean;
}
export interface TaskSeriesData {
  title: string;
  rule: S.Rule;
  start: string;
  end?: string;
  time?: string;
  part?: string;
  duration?: number;
  area?: string;
  priority?: number;
  notes?: string;
  links?: S.Link[];
  steps?: S.Step[];
  goalId?: string;
  exceptions?: S.Exceptions;
  projectId?: string;
  contactId?: string;
  itemId?: string;
  who?: string;
  chore?: boolean;
}
export interface AppointmentData {
  title: string;
  date: string;
  time: string;
  duration?: number;
  place?: string;
  notes?: string;
  links?: S.Link[];
  sourceRef?: S.SourceRef;
  contactId?: string;
  tripId?: string;
  projectId?: string;
  kind?: string;
  questions?: string;
}
export interface ListData {
  name: string;
  items?: S.ListItems;
  order?: number;
  archived?: boolean;
  tripId?: string;
  kind?: string;
}
export interface HabitData {
  name: string;
  icon?: string;
  area: string;
  cadence: string;
  target: number;
  start: string;
  pauses?: S.Pause[];
  archived?: boolean;
  order?: number;
  goalId?: string;
}
export interface DayData {
  sleep?: S.Sleep;
  mood?: number;
  energy?: number;
  weightG?: number;
  steps?: number;
  water?: S.NumMap;
  habits?: S.BoolMap;
  meds?: S.BoolMap;
  journal?: S.Journal;
  planned?: boolean;
  top?: S.BoolMap;
  allowance?: S.Allowance;
  prompts?: S.PromptMap;
  opened?: boolean;
  stress?: number;
  recovery?: number;
  wins?: string;
  challenges?: string;
  lesson?: string;
  rank?: S.NumMap;
}
export interface MealDayData {
  items?: S.MealItems;
}
export interface AccountData {
  name: string;
  type: string;
  everyday: boolean;
  opening: number;
  openingDate: string;
  isDefault?: boolean;
  statementDay?: number;
  dueDay?: number;
  order?: number;
  archived?: boolean;
}
export interface TxnData {
  kind: string;
  amount: number;
  from?: string;
  to?: string;
  category?: string;
  note?: string;
  shared?: boolean;
  links?: S.Link[];
  billId?: string;
  billDue?: string;
  debtId?: string;
  principal?: number;
  interest?: number;
  assetId?: string;
  goalId?: string;
  refundOf?: string;
  emiPlan?: string;
  settles?: boolean;
  checkId?: string;
  projectId?: string;
  tripId?: string;
  itemId?: string;
  fx?: S.Fx;
}
export interface CategoryData {
  name: string;
  parent?: string;
  icon?: string;
  color?: string;
  keywords?: string[];
  order?: number;
  archived?: boolean;
}
export interface BudgetData {
  category: string;
  month: string;
  limit: number;
  onlyMonth?: boolean;
}
export interface BillData {
  name: string;
  amount: number;
  rule: S.Rule;
  start: string;
  end?: string;
  account?: string;
  category?: string;
  variable?: boolean;
  subscription?: boolean;
  notes?: string;
  archived?: boolean;
  kind?: string;
  home?: string;
  itemId?: string;
}
export interface IncomePlanData {
  name: string;
  dayOfMonth: number;
  amount?: number;
  account?: string;
  start: string;
  end?: string;
  satisfied?: S.Satisfied;
  nextOverride?: string;
}
export interface SavingsGoalData {
  name: string;
  target: number;
  date?: string;
  planned?: number;
  icon?: string;
  status?: string;
}
export interface AllocationData {
  goalId: string;
  amount: number;
  kind: string;
  account?: string;
  txnId?: string;
  note?: string;
}
export interface DebtData {
  name: string;
  kind: string;
  original: number;
  opening: number;
  openingDate: string;
  monthly?: number;
  rateBp?: number;
  start?: string;
  dueDay?: number;
  account?: string;
  card?: string;
  instalments?: number;
  instalmentsLeft?: number;
  status?: string;
  notes?: string;
}
export interface AssetData {
  name: string;
  kind: string;
  notes?: string;
  archived?: boolean;
}
export interface ValuationData {
  assetId: string;
  value: number;
  invested?: number;
}
export interface BalanceCheckData {
  entries: S.CheckEntry[];
}
export interface FoodData {
  name: string;
  aliases?: string[];
  per: S.Per;
  nutrition: S.Nutrition;
  servings?: S.Serving[];
  defaultServing?: string;
  baseId?: string;
  favourite?: boolean;
  hidden?: boolean;
  confidence?: string;
}
export interface RecipeData {
  name: string;
  ingredients: S.Ingredient[];
  servingsMade: number;
  notes?: string;
  favourite?: boolean;
  hidden?: boolean;
}
export interface FoodTargetData {
  from: string;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  waterMl?: number;
}
export interface ExerciseData {
  name: string;
  aliases?: string[];
  kind: string;
  muscles?: string[];
  unit?: string;
  baseId?: string;
  hidden?: boolean;
  notes?: string;
}
export interface RoutineData {
  name: string;
  items: S.WorkoutItem[];
  notes?: string;
  order?: number;
  archived?: boolean;
}
export interface SessionData {
  routineId?: string;
  name: string;
  items: S.WorkoutItem[];
  startedAt?: number;
  endedAt?: number;
  notes?: string;
  effort?: number;
}
export interface MeasurementData {
  kind: string;
  value: number;
  unit: string;
  time?: string;
}
export interface ReadingData {
  kind: string;
  values: S.NumMap;
  unit: string;
  time?: string;
  notes?: string;
}
export interface MedicineData {
  name: string;
  kind: string;
  doseText?: string;
  schedule?: string;
  start?: string;
  end?: string;
  tick?: boolean;
  notes?: string;
  doctor?: string;
  contactId?: string;
  visitId?: string;
  instructions?: string;
  times?: string[];
  refillOn?: string;
  left?: number;
  perDay?: number;
  paused?: boolean;
}
export interface AllergyData {
  name: string;
  reaction?: string;
  notes?: string;
}
export interface VisitData {
  doctor?: string;
  reason: string;
  notes?: string;
  followUp?: string;
  links?: S.Link[];
  contactId?: string;
  appointmentId?: string;
  questions?: string;
}
export interface TestResultData {
  name: string;
  value: string;
  unit?: string;
  labRange?: string;
  visitId?: string;
  links?: S.Link[];
  notes?: string;
}
export interface GoalData {
  title: string;
  area: string;
  targetDate?: string;
  status: string;
  method: string;
  metric?: S.Metric;
  milestones?: S.Milestone[];
  notes?: string;
  links?: S.Link[];
  order?: number;
}
export interface NoteData {
  title?: string;
  text: string;
  kind: string;
  tags?: string[];
  links?: S.Link[];
  person?: string;
  followUps?: S.FollowUps;
  archived?: boolean;
  category?: string;
  source?: string;
  pinned?: boolean;
}
export interface ReviewData {
  period: string;
  start: string;
  figures?: S.Json;
  thoughts?: string;
  letter?: S.Json;
}
export interface ReviewPeriodData {
  name: string;
  start: string;
  end: string;
}
export interface WorkTargetData {
  title: string;
  periodId?: string;
  measure?: string;
  targetValue?: number;
  currentValue?: number;
  milestones?: S.Milestone[];
  status?: string;
  notes?: string;
}
export interface AchievementData {
  title: string;
  situation?: string;
  action?: string;
  result?: string;
  targetId?: string;
  projectId?: string;
  skills?: string[];
  links?: S.Link[];
}
export interface ProjectData {
  title: string;
  kind: string;
  status: string;
  summary?: string;
  role?: string;
  start?: string;
  end?: string;
  skills?: string[];
  links?: S.Link[];
  results?: S.ProjectResult[];
  objective?: string;
  deadline?: string;
  budget?: number;
  goalId?: string;
  milestones?: S.Milestone[];
  itemId?: string;
  tripId?: string;
  extra?: S.TextMap;
  archived?: boolean;
}
export interface CareerEntryData {
  role: string;
  organisation: string;
  start: string;
  end?: string;
  summary?: string;
}
export interface SkillData {
  name: string;
  level?: number;
  evidence?: S.EvidenceRef[];
  notes?: string;
  kind?: string;
  target?: number;
  levels?: S.NumMap;
}
export interface LearningData {
  kind: string;
  name: string;
  provider?: string;
  status?: string;
  completed?: string;
  expiry?: string;
  links?: S.Link[];
  skills?: string[];
  pathId?: string;
}
export interface CareerPlanData {
  role: string;
  why?: string;
  status: string;
  requirements?: S.Requirement[];
  steps?: S.PlanStep[];
}
export interface ContactData {
  name: string;
  relationship?: string;
  phone?: string;
  email?: string;
  emergency?: boolean;
  notes?: string;
  group?: string;
  likes?: string;
  gifts?: S.Step[];
  everyDays?: number;
  nextTalk?: string;
  talks?: S.Talks;
}
export interface ImportantDateData {
  name: string;
  monthDay: string;
  year?: number;
  kind?: string;
  contactId?: string;
  promptDays?: number;
  notes?: string;
}
export interface DocumentData {
  name: string;
  kind: string;
  expiry?: string;
  links?: S.Link[];
  notes?: string;
  issued?: string;
  issuer?: string;
  refNo?: string;
  fy?: string;
  tags?: string[];
  about?: S.EvidenceRef[];
  files?: string[];
  remindDays?: number;
  extra?: S.TextMap;
  archived?: boolean;
}
export interface EmergencyData {
  bloodGroup?: string;
  facts?: string;
}
export interface BoardData {
  year: number;
  title?: string;
  items?: S.BoardItems;
}
export interface ImageData {
  mime: string;
  b64: string;
  w: number;
  h: number;
  driveLink?: string;
  name?: string;
  docId?: string;
}
export interface CapabilityData {
  name: string;
  status: string;
  version?: string;
  checkedAt?: number;
  checkedBy?: string;
  userOk?: boolean;
  evidence?: string;
  history?: S.CapEvent[];
}
export interface HandoffData {
  kind: string;
  projectId?: string;
  title: string;
  goal?: string;
  prompt: string;
  included: S.Included[];
  status: string;
}
export interface ImportReportData {
  handoffId: string;
  reportId: string;
  contentHash: string;
  report: S.Json;
  decisions: S.BoolMap;
  appliedOps?: S.Json;
  undone?: boolean;
}
export interface SettingsData {
  glassMl?: number;
  areas?: S.Area[];
  ampm?: boolean;
  weekLetter?: boolean;
  micNoticeSeen?: boolean;
  workNoticeSeen?: boolean;
  theme?: string;
  prompts?: S.PromptMap;
  topGoalId?: string;
  favouriteFoods?: string[];
  recentFoods?: string[];
  setupDone?: boolean;
  prefs?: S.Prefs;
}
export interface BackupLogData {
  formatVersion: number;
  records: number;
  fileName?: string;
}
export interface ItemData {
  name: string;
  kind?: string;
  brand?: string;
  bought?: string;
  price?: number;
  serial?: string;
  room?: string;
  seller?: string;
  warrantyFrom?: string;
  warrantyTo?: string;
  insurer?: string;
  insuredTo?: string;
  owner?: string;
  big?: boolean;
  estimate?: number;
  estimateOn?: string;
  assetId?: string;
  txnId?: string;
  notes?: string;
  links?: S.Link[];
  files?: string[];
  extra?: S.TextMap;
  archived?: boolean;
}
export interface UpkeepData {
  name: string;
  kind: string;
  itemId?: string;
  every: number;
  unit: string;
  start: string;
  provider?: string;
  contactId?: string;
  notes?: string;
  links?: S.Link[];
  archived?: boolean;
  log?: S.UpkeepLog;
}
export interface StockData {
  name: string;
  kind?: string;
  qty: number;
  unit?: string;
  min?: number;
  expiry?: string;
  place?: string;
  notes?: string;
  uses?: S.NumMap;
}
export interface TripData {
  name: string;
  place?: string;
  start: string;
  end: string;
  people?: string[];
  budget?: number;
  status: string;
  notes?: string;
  highlights?: string;
  weather?: string;
  currency?: string;
  rate?: number;
  imageId?: string;
  links?: S.Link[];
  archived?: boolean;
}
export interface TripItemData {
  tripId: string;
  kind: string;
  title: string;
  date?: string;
  time?: string;
  endDate?: string;
  endTime?: string;
  place?: string;
  toPlace?: string;
  provider?: string;
  ref?: string;
  amount?: number;
  fx?: S.Fx;
  status?: string;
  cancel?: string;
  notes?: string;
  links?: S.Link[];
  files?: string[];
  txnId?: string;
  order?: number;
}
export interface BookData {
  title: string;
  author?: string;
  kind: string;
  status: string;
  pages?: number;
  page?: number;
  start?: string;
  finished?: string;
  rating?: number;
  notes?: string;
  highlights?: string;
  takeaways?: string;
  links?: S.Link[];
  tags?: string[];
  pathId?: string;
}
export interface PathData {
  name: string;
  objective?: string;
  criteria?: string;
  status: string;
  modules?: S.Module[];
  goalId?: string;
  skillId?: string;
  targetDate?: string;
  links?: S.Link[];
  notes?: string;
}
export interface CardData {
  front: string;
  back?: string;
  hint?: string;
  kind: string;
  deck?: string;
  grade?: string;
  noteId?: string;
  pathId?: string;
  due?: string;
  gap?: number;
  ease?: number;
  reps?: number;
  lapses?: number;
  log?: S.NumMap;
  paused?: boolean;
  notes?: string;
}
export interface MomentData {
  title: string;
  kind: string;
  text?: string;
  sourceRef?: S.SourceRef;
  links?: S.Link[];
}
export interface RuleData {
  template: string;
  name?: string;
  on: boolean;
  act?: string;
  with?: S.NumMap;
}
export interface FindingData {
  rule: string;
  title: string;
  detail?: string;
  calc?: string;
  period?: string;
  why?: string;
  refs?: S.EvidenceRef[];
  state: string;
  at: number;
}
export interface ScenarioData {
  name: string;
  with?: S.NumMap;
  notes?: string;
}
export interface PurchaseData {
  name: string;
  amount: number;
  date?: string;
  category?: string;
  notes?: string;
  goalId?: string;
  status?: string;
  txnId?: string;
}
export interface SymptomData {
  name: string;
  kind: string;
  bodyArea?: string;
  start: string;
  end?: string;
  severity?: number;
  triggers?: string;
  notes?: string;
  appointmentId?: string;
  links?: S.Link[];
  log?: S.NumMap;
}

export interface DataOf {
  task: TaskData;
  taskSeries: TaskSeriesData;
  appointment: AppointmentData;
  list: ListData;
  habit: HabitData;
  day: DayData;
  mealDay: MealDayData;
  account: AccountData;
  txn: TxnData;
  category: CategoryData;
  budget: BudgetData;
  bill: BillData;
  incomePlan: IncomePlanData;
  savingsGoal: SavingsGoalData;
  allocation: AllocationData;
  debt: DebtData;
  asset: AssetData;
  valuation: ValuationData;
  balanceCheck: BalanceCheckData;
  food: FoodData;
  recipe: RecipeData;
  foodTarget: FoodTargetData;
  exercise: ExerciseData;
  routine: RoutineData;
  session: SessionData;
  measurement: MeasurementData;
  reading: ReadingData;
  medicine: MedicineData;
  allergy: AllergyData;
  visit: VisitData;
  testResult: TestResultData;
  goal: GoalData;
  note: NoteData;
  review: ReviewData;
  reviewPeriod: ReviewPeriodData;
  workTarget: WorkTargetData;
  achievement: AchievementData;
  project: ProjectData;
  careerEntry: CareerEntryData;
  skill: SkillData;
  learning: LearningData;
  careerPlan: CareerPlanData;
  contact: ContactData;
  importantDate: ImportantDateData;
  document: DocumentData;
  emergency: EmergencyData;
  board: BoardData;
  image: ImageData;
  capability: CapabilityData;
  handoff: HandoffData;
  importReport: ImportReportData;
  settings: SettingsData;
  backupLog: BackupLogData;
  item: ItemData;
  upkeep: UpkeepData;
  stock: StockData;
  trip: TripData;
  tripItem: TripItemData;
  book: BookData;
  path: PathData;
  card: CardData;
  moment: MomentData;
  rule: RuleData;
  finding: FindingData;
  scenario: ScenarioData;
  purchase: PurchaseData;
  symptom: SymptomData;
}
export type RecType = keyof DataOf;

export interface TypeInfo { area: string; sensitivity: string; versions: 'none' | 'year' | 'forever'; merge: 'record' | 'fields'; required: string[]; kinds: Record<string, string> }
export const TYPES: Record<RecType, TypeInfo> = {
  task: {"area":"Day","sensitivity":"Private","versions":"year","merge":"record","required":["title"],"kinds":{"title":"short","date":"date","time":"time","part":"short","duration":"int","area":"short","priority":"int","top":"bool","notes":"text","links":"links","steps":"Step[]","status":"short","doneAt":"int","goalId":"id","sourceRef":"SourceRef","projectId":"id","milestoneId":"id","tripId":"id","contactId":"id","itemId":"id","needs":"strs","stage":"short","spent":"int","who":"short","moved":"int","chore":"bool"}},
  taskSeries: {"area":"Day","sensitivity":"Private","versions":"year","merge":"fields","required":["title","rule","start"],"kinds":{"title":"short","rule":"Rule","start":"date","end":"date","time":"time","part":"short","duration":"int","area":"short","priority":"int","notes":"text","links":"links","steps":"Step[]","goalId":"id","exceptions":"Exceptions","projectId":"id","contactId":"id","itemId":"id","who":"short","chore":"bool"}},
  appointment: {"area":"Day","sensitivity":"Private","versions":"year","merge":"record","required":["title","date","time"],"kinds":{"title":"short","date":"date","time":"time","duration":"int","place":"short","notes":"text","links":"links","sourceRef":"SourceRef","contactId":"id","tripId":"id","projectId":"id","kind":"short","questions":"text"}},
  list: {"area":"Day","sensitivity":"Normal","versions":"none","merge":"fields","required":["name"],"kinds":{"name":"short","items":"ListItems","order":"int","archived":"bool","tripId":"id","kind":"short"}},
  habit: {"area":"Habits","sensitivity":"Private","versions":"year","merge":"record","required":["name","area","cadence","target","start"],"kinds":{"name":"short","icon":"short","area":"short","cadence":"short","target":"int","start":"date","pauses":"Pause[]","archived":"bool","order":"int","goalId":"id"}},
  day: {"area":"Day","sensitivity":"Health","versions":"year","merge":"fields","required":[],"kinds":{"sleep":"Sleep","mood":"int","energy":"int","weightG":"int","steps":"int","water":"NumMap","habits":"BoolMap","meds":"BoolMap","journal":"Journal","planned":"bool","top":"BoolMap","allowance":"Allowance","prompts":"PromptMap","opened":"bool","stress":"int","recovery":"int","wins":"text","challenges":"text","lesson":"text","rank":"NumMap"}},
  mealDay: {"area":"Body","sensitivity":"Health","versions":"year","merge":"fields","required":[],"kinds":{"items":"MealItems"}},
  account: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","type","everyday","opening","openingDate"],"kinds":{"name":"short","type":"short","everyday":"bool","opening":"int","openingDate":"date","isDefault":"bool","statementDay":"int","dueDay":"int","order":"int","archived":"bool"}},
  txn: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["kind","amount"],"kinds":{"kind":"short","amount":"int","from":"id","to":"id","category":"id","note":"short","shared":"bool","links":"links","billId":"id","billDue":"date","debtId":"id","principal":"int","interest":"int","assetId":"id","goalId":"id","refundOf":"id","emiPlan":"id","settles":"bool","checkId":"id","projectId":"id","tripId":"id","itemId":"id","fx":"Fx"}},
  category: {"area":"Money","sensitivity":"Money","versions":"year","merge":"record","required":["name"],"kinds":{"name":"short","parent":"id","icon":"short","color":"short","keywords":"strs","order":"int","archived":"bool"}},
  budget: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["category","month","limit"],"kinds":{"category":"id","month":"month","limit":"int","onlyMonth":"bool"}},
  bill: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","amount","rule","start"],"kinds":{"name":"short","amount":"int","rule":"Rule","start":"date","end":"date","account":"id","category":"id","variable":"bool","subscription":"bool","notes":"text","archived":"bool","kind":"short","home":"short","itemId":"id"}},
  incomePlan: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","dayOfMonth","start"],"kinds":{"name":"short","dayOfMonth":"int","amount":"int","account":"id","start":"date","end":"date","satisfied":"Satisfied","nextOverride":"date"}},
  savingsGoal: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","target"],"kinds":{"name":"short","target":"int","date":"date","planned":"int","icon":"short","status":"short"}},
  allocation: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["goalId","amount","kind"],"kinds":{"goalId":"id","amount":"int","kind":"short","account":"id","txnId":"id","note":"short"}},
  debt: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","kind","original","opening","openingDate"],"kinds":{"name":"short","kind":"short","original":"int","opening":"int","openingDate":"date","monthly":"int","rateBp":"int","start":"date","dueDay":"int","account":"id","card":"id","instalments":"int","instalmentsLeft":"int","status":"short","notes":"text"}},
  asset: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["name","kind"],"kinds":{"name":"short","kind":"short","notes":"text","archived":"bool"}},
  valuation: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["assetId","value"],"kinds":{"assetId":"id","value":"int","invested":"int"}},
  balanceCheck: {"area":"Money","sensitivity":"Money","versions":"forever","merge":"record","required":["entries"],"kinds":{"entries":"CheckEntry[]"}},
  food: {"area":"Body","sensitivity":"Normal","versions":"year","merge":"record","required":["name","per","nutrition"],"kinds":{"name":"short","aliases":"strs","per":"Per","nutrition":"Nutrition","servings":"Serving[]","defaultServing":"id","baseId":"id","favourite":"bool","hidden":"bool","confidence":"short"}},
  recipe: {"area":"Body","sensitivity":"Normal","versions":"year","merge":"record","required":["name","ingredients","servingsMade"],"kinds":{"name":"short","ingredients":"Ingredient[]","servingsMade":"num","notes":"text","favourite":"bool","hidden":"bool"}},
  foodTarget: {"area":"Body","sensitivity":"Health","versions":"year","merge":"record","required":["from"],"kinds":{"from":"date","kcal":"num","protein":"num","carbs":"num","fat":"num","waterMl":"num"}},
  exercise: {"area":"Body","sensitivity":"Normal","versions":"year","merge":"record","required":["name","kind"],"kinds":{"name":"short","aliases":"strs","kind":"short","muscles":"strs","unit":"short","baseId":"id","hidden":"bool","notes":"text"}},
  routine: {"area":"Body","sensitivity":"Normal","versions":"year","merge":"record","required":["name","items"],"kinds":{"name":"short","items":"WorkoutItem[]","notes":"text","order":"int","archived":"bool"}},
  session: {"area":"Body","sensitivity":"Health","versions":"year","merge":"record","required":["name","items"],"kinds":{"routineId":"id","name":"short","items":"WorkoutItem[]","startedAt":"int","endedAt":"int","notes":"text","effort":"int"}},
  measurement: {"area":"Body","sensitivity":"Health","versions":"year","merge":"record","required":["kind","value","unit"],"kinds":{"kind":"short","value":"int","unit":"short","time":"time"}},
  reading: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"record","required":["kind","values","unit"],"kinds":{"kind":"short","values":"NumMap","unit":"short","time":"time","notes":"text"}},
  medicine: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"record","required":["name","kind"],"kinds":{"name":"short","kind":"short","doseText":"short","schedule":"short","start":"date","end":"date","tick":"bool","notes":"text","doctor":"short","contactId":"id","visitId":"id","instructions":"text","times":"strs","refillOn":"date","left":"num","perDay":"num","paused":"bool"}},
  allergy: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"record","required":["name"],"kinds":{"name":"short","reaction":"short","notes":"text"}},
  visit: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"record","required":["reason"],"kinds":{"doctor":"short","reason":"short","notes":"text","followUp":"date","links":"links","contactId":"id","appointmentId":"id","questions":"text"}},
  testResult: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"record","required":["name","value"],"kinds":{"name":"short","value":"short","unit":"short","labRange":"short","visitId":"id","links":"links","notes":"text"}},
  goal: {"area":"Mind","sensitivity":"Private","versions":"year","merge":"record","required":["title","area","status","method"],"kinds":{"title":"short","area":"short","targetDate":"date","status":"short","method":"short","metric":"Metric","milestones":"Milestone[]","notes":"text","links":"links","order":"int"}},
  note: {"area":"Mind","sensitivity":"Private","versions":"year","merge":"record","required":["text","kind"],"kinds":{"title":"short","text":"text","kind":"short","tags":"strs","links":"links","person":"short","followUps":"FollowUps","archived":"bool","category":"short","source":"short","pinned":"bool"}},
  review: {"area":"Mind","sensitivity":"Private","versions":"year","merge":"record","required":["period","start"],"kinds":{"period":"short","start":"date","figures":"Json","thoughts":"text","letter":"Json"}},
  reviewPeriod: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["name","start","end"],"kinds":{"name":"short","start":"date","end":"date"}},
  workTarget: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["title"],"kinds":{"title":"short","periodId":"id","measure":"short","targetValue":"num","currentValue":"num","milestones":"Milestone[]","status":"short","notes":"text"}},
  achievement: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["title"],"kinds":{"title":"short","situation":"text","action":"text","result":"text","targetId":"id","projectId":"id","skills":"strs","links":"links"}},
  project: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["title","kind","status"],"kinds":{"title":"short","kind":"short","status":"short","summary":"text","role":"short","start":"date","end":"date","skills":"strs","links":"links","results":"ProjectResult[]","objective":"text","deadline":"date","budget":"int","goalId":"id","milestones":"Milestone[]","itemId":"id","tripId":"id","extra":"TextMap","archived":"bool"}},
  careerEntry: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["role","organisation","start"],"kinds":{"role":"short","organisation":"short","start":"date","end":"date","summary":"text"}},
  skill: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["name"],"kinds":{"name":"short","level":"int","evidence":"EvidenceRef[]","notes":"text","kind":"short","target":"int","levels":"NumMap"}},
  learning: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["kind","name"],"kinds":{"kind":"short","name":"short","provider":"short","status":"short","completed":"date","expiry":"date","links":"links","skills":"strs","pathId":"id"}},
  careerPlan: {"area":"Work","sensitivity":"Work","versions":"year","merge":"record","required":["role","status"],"kinds":{"role":"short","why":"text","status":"short","requirements":"Requirement[]","steps":"PlanStep[]"}},
  contact: {"area":"Profile","sensitivity":"Private","versions":"year","merge":"record","required":["name"],"kinds":{"name":"short","relationship":"short","phone":"short","email":"short","emergency":"bool","notes":"text","group":"short","likes":"text","gifts":"Step[]","everyDays":"int","nextTalk":"date","talks":"Talks"}},
  importantDate: {"area":"Profile","sensitivity":"Private","versions":"year","merge":"record","required":["name","monthDay"],"kinds":{"name":"short","monthDay":"short","year":"int","kind":"short","contactId":"id","promptDays":"int","notes":"text"}},
  document: {"area":"Profile","sensitivity":"Private","versions":"year","merge":"record","required":["name","kind"],"kinds":{"name":"short","kind":"short","expiry":"date","links":"links","notes":"text","issued":"date","issuer":"short","refNo":"short","fy":"short","tags":"strs","about":"EvidenceRef[]","files":"strs","remindDays":"int","extra":"TextMap","archived":"bool"}},
  emergency: {"area":"Profile","sensitivity":"Health","versions":"forever","merge":"record","required":[],"kinds":{"bloodGroup":"short","facts":"text"}},
  board: {"area":"Views","sensitivity":"Private","versions":"year","merge":"fields","required":["year"],"kinds":{"year":"int","title":"short","items":"BoardItems"}},
  image: {"area":"Views","sensitivity":"Private","versions":"none","merge":"record","required":["mime","b64","w","h"],"kinds":{"mime":"short","b64":"blob","w":"int","h":"int","driveLink":"short","name":"short","docId":"id"}},
  capability: {"area":"System","sensitivity":"Normal","versions":"forever","merge":"record","required":["name","status"],"kinds":{"name":"short","status":"short","version":"short","checkedAt":"int","checkedBy":"short","userOk":"bool","evidence":"text","history":"CapEvent[]"}},
  handoff: {"area":"System","sensitivity":"As included","versions":"forever","merge":"record","required":["kind","title","prompt","included","status"],"kinds":{"kind":"short","projectId":"id","title":"short","goal":"text","prompt":"text","included":"Included[]","status":"short"}},
  importReport: {"area":"System","sensitivity":"As included","versions":"forever","merge":"record","required":["handoffId","reportId","contentHash","report","decisions"],"kinds":{"handoffId":"id","reportId":"id","contentHash":"short","report":"Json","decisions":"BoolMap","appliedOps":"Json","undone":"bool"}},
  settings: {"area":"System","sensitivity":"Private","versions":"year","merge":"fields","required":[],"kinds":{"glassMl":"int","areas":"Area[]","ampm":"bool","weekLetter":"bool","micNoticeSeen":"bool","workNoticeSeen":"bool","theme":"short","prompts":"PromptMap","topGoalId":"id","favouriteFoods":"strs","recentFoods":"strs","setupDone":"bool","prefs":"Prefs"}},
  backupLog: {"area":"System","sensitivity":"Normal","versions":"none","merge":"record","required":["formatVersion","records"],"kinds":{"formatVersion":"int","records":"int","fileName":"short"}},
  item: {"area":"Household","sensitivity":"Private","versions":"year","merge":"record","required":["name"],"kinds":{"name":"short","kind":"short","brand":"short","bought":"date","price":"int","serial":"short","room":"short","seller":"short","warrantyFrom":"date","warrantyTo":"date","insurer":"short","insuredTo":"date","owner":"short","big":"bool","estimate":"int","estimateOn":"date","assetId":"id","txnId":"id","notes":"text","links":"links","files":"strs","extra":"TextMap","archived":"bool"}},
  upkeep: {"area":"Household","sensitivity":"Health","versions":"year","merge":"fields","required":["name","kind","every","unit","start"],"kinds":{"name":"short","kind":"short","itemId":"id","every":"int","unit":"short","start":"date","provider":"short","contactId":"id","notes":"text","links":"links","archived":"bool","log":"UpkeepLog"}},
  stock: {"area":"Household","sensitivity":"Normal","versions":"none","merge":"fields","required":["name","qty"],"kinds":{"name":"short","kind":"short","qty":"num","unit":"short","min":"num","expiry":"date","place":"short","notes":"text","uses":"NumMap"}},
  trip: {"area":"Travel","sensitivity":"Private","versions":"year","merge":"record","required":["name","start","end","status"],"kinds":{"name":"short","place":"short","start":"date","end":"date","people":"strs","budget":"int","status":"short","notes":"text","highlights":"text","weather":"text","currency":"short","rate":"num","imageId":"id","links":"links","archived":"bool"}},
  tripItem: {"area":"Travel","sensitivity":"Private","versions":"year","merge":"record","required":["tripId","kind","title"],"kinds":{"tripId":"id","kind":"short","title":"short","date":"date","time":"time","endDate":"date","endTime":"time","place":"short","toPlace":"short","provider":"short","ref":"short","amount":"int","fx":"Fx","status":"short","cancel":"text","notes":"text","links":"links","files":"strs","txnId":"id","order":"int"}},
  book: {"area":"Learning","sensitivity":"Private","versions":"year","merge":"record","required":["title","kind","status"],"kinds":{"title":"short","author":"short","kind":"short","status":"short","pages":"int","page":"int","start":"date","finished":"date","rating":"int","notes":"text","highlights":"text","takeaways":"text","links":"links","tags":"strs","pathId":"id"}},
  path: {"area":"Learning","sensitivity":"Private","versions":"year","merge":"record","required":["name","status"],"kinds":{"name":"short","objective":"text","criteria":"text","status":"short","modules":"Module[]","goalId":"id","skillId":"id","targetDate":"date","links":"links","notes":"text"}},
  card: {"area":"Learning","sensitivity":"Private","versions":"none","merge":"record","required":["front","kind"],"kinds":{"front":"text","back":"text","hint":"text","kind":"short","deck":"short","grade":"short","noteId":"id","pathId":"id","due":"date","gap":"num","ease":"num","reps":"int","lapses":"int","log":"NumMap","paused":"bool","notes":"text"}},
  moment: {"area":"Mind","sensitivity":"Private","versions":"year","merge":"record","required":["title","kind"],"kinds":{"title":"short","kind":"short","text":"text","sourceRef":"SourceRef","links":"links"}},
  rule: {"area":"Insights","sensitivity":"Normal","versions":"year","merge":"record","required":["template","on"],"kinds":{"template":"short","name":"short","on":"bool","act":"short","with":"NumMap"}},
  finding: {"area":"Insights","sensitivity":"Private","versions":"none","merge":"record","required":["rule","title","state","at"],"kinds":{"rule":"short","title":"short","detail":"text","calc":"text","period":"short","why":"text","refs":"EvidenceRef[]","state":"short","at":"int"}},
  scenario: {"area":"Money","sensitivity":"Money","versions":"year","merge":"record","required":["name"],"kinds":{"name":"short","with":"NumMap","notes":"text"}},
  purchase: {"area":"Money","sensitivity":"Money","versions":"year","merge":"record","required":["name","amount"],"kinds":{"name":"short","amount":"int","date":"date","category":"id","notes":"text","goalId":"id","status":"short","txnId":"id"}},
  symptom: {"area":"Body","sensitivity":"Health","versions":"forever","merge":"fields","required":["name","kind","start"],"kinds":{"name":"short","kind":"short","bodyArea":"short","start":"date","end":"date","severity":"int","triggers":"text","notes":"text","appointmentId":"id","links":"links","log":"NumMap"}},
};
