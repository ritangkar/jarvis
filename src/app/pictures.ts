// Which picture stands at the top of a page. A page without a line here takes the one of the page above it.
/** Where the name of the file is not the last part of the address. */
const PICTURE: Record<string, string> = {
  plan: 'plan', focus: 'focus', day: 'day', calendar: 'calendar', habits: 'habits', lists: 'lists', backlog: 'backlog', dump: 'dump', task: 'plan', appointment: 'calendar',
  money: 'money', 'money/sum': 'sum', 'money/list': 'transactions', 'money/entry': 'transactions', 'money/budgets': 'budgets', 'money/categories': 'categories', 'money/import': 'import', 'money/bills': 'bills', 'money/calendar': 'moneycalendar', 'money/commitments': 'commitments', 'money/goals': 'savings', 'money/accounts': 'accounts', 'money/debts': 'debts', 'money/people': 'lent', 'money/check': 'check', 'money/forecast': 'forecast', 'money/runway': 'runway', 'money/whatif': 'whatif', 'money/worth': 'worth', 'money/things': 'valuables', 'money/tax': 'tax',
  body: 'body', 'body/food': 'food', 'body/foods': 'foods', 'body/recipes': 'recipes', 'body/targets': 'targets', 'body/workout': 'workout', 'body/routines': 'workout', 'body/sessions': 'workout', 'body/progress': 'progress', 'body/recovery': 'recovery', 'body/checkin': 'checkin', 'body/trends': 'trends', 'body/medical': 'medicines', 'body/medical/symptoms': 'symptoms', 'body/medical/allergies': 'allergies', 'body/medical/visits': 'visits', 'body/medical/care': 'care', 'body/medical/report': 'report', 'body/medical/results': 'results', 'body/medical/readings': 'readings', 'body/medical/papers': 'papers', 'body/medical/timeline': 'healthline',
  mind: 'mind', 'mind/notes': 'notes', 'mind/journal': 'journal', 'mind/reviews': 'reviews', views: 'board', 'views/letter': 'letter', 'views/dots': 'dots', 'views/map': 'goalmap', 'views/wheel': 'wheel',
  work: 'work', 'work/projects': 'projects', 'work/targets': 'worktargets', 'work/achievements': 'achievements', 'work/appraisal': 'appraisal', 'work/cv': 'cv', 'work/portfolio': 'portfolio', 'work/skills': 'skills', 'work/plan': 'career', 'work/feedback': 'meetings',
  life: 'life', 'life/people': 'people', 'life/timeline': 'timeline', household: 'household', 'household/things': 'things', 'household/upkeep': 'upkeep', 'household/chores': 'chores', 'household/pantry': 'pantry', 'household/bills': 'homebills', 'household/projects': 'homeprojects',
  travel: 'travel', 'travel/*': 'trip', 'travel/*/plan': 'tripplan', 'travel/*/bookings': 'bookings', 'travel/*/money': 'tripmoney', 'travel/*/packing': 'packing', 'travel/*/papers': 'trippapers', learn: 'learn', 'learn/cards': 'cards', 'learn/reading': 'reading', 'learn/paths': 'paths', profile: 'people', 'profile/contacts': 'contacts', 'profile/dates': 'dates', 'profile/documents': 'documents', 'profile/emergency': 'emergency',
  insights: 'insights', 'insights/rules': 'rules', 'insights/changes': 'history', 'insights/quality': 'quality', 'insights/status': 'status', more: 'more', settings: 'settings', 'settings/appearance': 'appearance', 'settings/today': 'day', 'settings/words': 'dump', 'settings/tracking': 'habits', 'settings/device': 'device', 'settings/data': 'backup', 'settings/privacy': 'privacy', 'settings/about': 'about', backup: 'backup', sync: 'device', bin: 'bin', history: 'history', capabilities: 'capabilities', handoff: 'handoff', search: 'search',
};
/** The first page of an area has the tall picture, every page below it the lower one. */
const TALL = new Set(['money', 'body', 'mind/goals', 'work', 'life', 'insights', 'more']);
export function pictureOf(path: string): { name: string; tall: boolean } | null {
  if (path === 'body/workout/now') return null; // The sets come first.
  const own = path.replace(/^travel\/[^/]+/, 'travel/*');
  for (let p = own; p; p = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '') { const name = PICTURE[p]; if (name) return { name, tall: TALL.has(path) }; }
  return null;
}
export const PICTURES: string[] = [...new Set(Object.values(PICTURE))];
/** The small drawing that stands for a section, in tiles and rows. */
const THING: Record<string, string> = {
  calendar: 'calendar', habits: 'pot', lists: 'basket', 'money/list': 'expense', 'money/bills': 'bill', 'money/goals': 'piggy', 'money/accounts': 'cards', 'money/forecast': 'scope', 'money/worth': 'chest',
  'body/food': 'meal', 'body/workout': 'workout', 'body/checkin': 'mood', 'body/medical/medicines': 'pills', 'body/medical/visits': 'bag', 'body/medical/results': 'tubes',
  'mind/goals': 'target', 'mind/notes': 'note', 'mind/journal': 'books', 'mind/breathe': 'mat', 'mind/reviews': 'scope', 'views/board': 'palette', work: 'laptop', 'work/projects': 'folder', 'work/targets': 'trophy', 'work/skills': 'plant', 'work/feedback': 'seat',
  life: 'house', household: 'chair', travel: 'case', learn: 'cap', 'life/people': 'phone', 'profile/dates': 'gift', 'profile/documents': 'cabinet', 'life/timeline': 'sandglass', insights: 'bulb', 'insights/rules': 'gears',
  settings: 'dials', backup: 'safe', bin: 'bin', 'insights/changes': 'type', 'insights/quality': 'lens', 'insights/status': 'gauge', capabilities: 'map', handoff: 'parcel',
};
export const thingOf = (path: string): string | undefined => THING[path];
/** The buttons behind +. */
export const ACT_THING: Record<string, string> = { Water: 'water', Expense: 'expense', Meal: 'meal', Task: 'task', Income: 'income', Bill: 'bill', 'Savings goal': 'piggy', Appointment: 'calendar', Mood: 'mood', Workout: 'workout', Symptom: 'thermo', Note: 'note', Journal: 'books', 'Brain dump': 'pencil', Goal: 'target', Project: 'folder', Achievement: 'trophy', 'Work note': 'books', Document: 'cabinet', Trip: 'case', Thing: 'radio', Person: 'phone' };
/** A routine gets the drawing its name asks for. */
export const workoutThing = (name: string): string => (/\brest\b/i.test(name) ? 'bed' : /yoga|recover|stretch|mobil|core/i.test(name) ? 'mat' : /run|walk|cardio|step|cycl/i.test(name) ? 'shoes' : /lower|leg|full|kettle/i.test(name) ? 'kettle' : 'workout');
export const THINGS_USED: string[] = [...new Set([...Object.values(THING), ...Object.values(ACT_THING), 'mat', 'shoes', 'kettle', 'bed'])];
