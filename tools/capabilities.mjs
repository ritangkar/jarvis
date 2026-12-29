// Makes public/capabilities.json: one entry per functional requirement, with its status taken from the tests that name it.
// "tested" is written only when a test carries the requirement's ID; the workflow publishes nothing unless every test passes.
// On a publishing build the status becomes "deployed". Nothing here can say "verified operational": that needs a check and the owner's OK in the app.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// id | name | what it does | words to find it by | where
const LIST = `
DAY-01|Home screen|Today at a glance: a river scene with one sentence, a box to type your day, four tiles that log, today's plan, the next seven days, bills, habits, meals and the last seven days. From 6 pm it closes the day.|home today start dashboard scene tiles evening|
DAY-02|Day headline|One sentence that sums up the day, from fixed rules.|headline sentence summary|
DAY-03|Morning planning|Leftovers, today's items and up to five priorities, once a day.|plan morning priorities five|
DAY-04|Unfinished tasks|Asks about each open task from before: today, later or drop.|leftover overdue unfinished|
DAY-05|Tasks|Add, change, finish and drop tasks with time, area, notes and links.|task todo to-do|
DAY-06|Tasks with no date|A backlog for tasks that are not planned yet.|backlog later undated|backlog
DAY-07|Repeating tasks|Daily, chosen days or monthly, for this one or all future ones.|repeat recurring daily weekly|
DAY-08|Sub-steps|A checklist inside a task.|steps checklist subtask|
DAY-09|Shopping lists|Lists to tick off, clear and use again.|grocery shopping list packing|lists
DAY-10|Phone day list|Today in morning, afternoon and evening.|morning afternoon evening list|
DAY-11|Laptop timeline|Drag tasks on an hour-by-hour day or week, or move them by keyboard.|timeline drag hours|calendar
DAY-12|Quick log|Buttons for water, expense, meal and task.|quick log button|
DAY-13|Brain dump|Sorts written lines into tasks, appointments, expenses and notes, by rules.|brain dump sort write|dump
DAY-14|Calendar and appointments|Month, week and day views with appointments.|calendar appointment event month|calendar
DAY-15|In-app prompts|Quiet lines on the home screen for bills, dates, documents and backup, with the rest one press away.|prompt reminder card notification|
HAB-01|Habits|Daily habits, or a number of times a week, as picture cards. Choose a picture or your own photo.|habit routine picture photo|habits
HAB-02|Fair streaks|Streaks that respect rest days and weekly targets.|streak rest|habits
HAB-03|Rings and history|Today's ring and a history you can correct.|ring history|habits
MON-01|Accounts|Bank, cash, wallet, card and savings accounts.|account bank wallet cash|money/accounts
MON-02|Transfers|Move money between your own accounts.|transfer move|money
MON-03|One-line expense|Type "coffee 150" and check the card.|expense spend coffee|money
MON-04|Income|Log income and set the date it is expected.|income salary payday|money/accounts
MON-05|Categories|Spending categories you can change.|category|money/categories
MON-06|Safe to spend today|What you can spend today, with every amount shown.|safe spend allowance budget today|money/sum
MON-07|Weekly balance check|Compare balances with the real ones and correct them.|balance check correct|money/check
MON-08|Bills and subscriptions|Recurring bills, due dates and "Mark paid".|bill subscription rent due|money/bills
MON-09|Budgets|Monthly limits by category.|budget limit|money/budgets
MON-10|Savings goals|Set money aside for a goal.|saving goal set aside|money/goals
MON-11|Loans and EMIs|What is left, monthly payments and interest.|loan emi debt interest|money/debts
MON-12|Credit cards|Dues, statement day and due day.|credit card dues|money/debts
MON-13|Shared expenses|Mark and total shared household spending.|shared household|money/list
MON-14|Investments and net worth|Values you type, and net worth over time.|investment net worth asset fund|money/worth
MON-15|Reliable money rules|One tested set of rules for every movement of money.|money rules paise|money/sum
BOD-01|Food list|1,672 starter foods, searchable offline.|food calories list bengali|body/food
BOD-02|Meal logging|Log a food by serving or weight.|meal eat calories protein|body/food
BOD-03|My foods|Add a food once and reuse it.|own food packet label|body/foods
BOD-04|Recipes|Works out one serving from the ingredients.|recipe cook|body/recipes
BOD-05|Food and water targets|Your own targets and progress.|target kcal|body/targets
BOD-06|Water|One tap adds a glass.|water glass drink|body/food
BOD-07|Workout routines|Routines that start with last time's numbers.|workout gym exercise routine|body/workout
BOD-08|Personal records|Finds your best sets from your workouts.|record best lift|body/workout
BOD-09|Body measurements|Waist, chest, arms and similar over time.|measure waist chest|body/trends
BOD-10|Steps|Daily steps, typed in.|steps walk|body/checkin
BOD-11|Daily check-in|Sleep, mood, energy and weight on one screen.|check-in mood energy weight|body/checkin
BOD-12|Sleep|Hours from bed and wake time.|sleep bed night|body/checkin
BOD-13|Body trends|Charts for weight, sleep, energy, food and workouts.|trend chart graph|body/trends
BOD-14|Medicines and allergies|Now and past medicines, and allergies.|medicine tablet allergy supplement|body/medical/medicines
BOD-15|Medicine tick-off|A daily tick beside your habits.|medicine tick|body/medical/medicines
BOD-16|Doctor visits|Notes, follow-ups and documents.|doctor visit hospital|body/medical/visits
BOD-17|Test results|Values with the lab's own range, as typed.|lab test blood result|body/medical/results
BOD-18|Readings|Blood pressure, pulse, temperature, sugar.|pressure pulse sugar temperature reading|body/medical/readings
MND-01|Goals|Goals with milestones, tasks and habits.|goal milestone|mind/goals
MND-02|Automatic goal progress|Progress from savings, weight, workouts or a habit.|progress goal|mind/goals
MND-03|Top goal|One goal on the home screen.|top goal|mind/goals
MND-04|Notes|Notes with tags and links to records.|note write tag|mind/notes
MND-05|Evening journal|Two short questions a day.|journal diary|mind/journal
MND-06|Weekly review|The week in figures, with your thoughts.|review week|mind/reviews
MND-07|Monthly review|The month, compared with the one before.|review month|mind/reviews
MND-08|Yearly review|The year from what you recorded.|review year|mind/reviews
WRK-01|Work targets|Targets with a number or milestones, by period.|kpi target appraisal|work/targets
WRK-02|Achievements|What you achieved, with situation, action and result.|achievement win|work/achievements
WRK-03|Projects|Projects, use cases and proofs of concept.|project poc use case|work/projects
WRK-04|Appraisal summary|Achievements grouped by target, to copy.|appraisal summary|work/appraisal
WRK-05|CV points|Short points from your achievements.|cv resume linkedin|work/cv
WRK-06|Portfolio view|Your projects as one text.|portfolio|work/portfolio
WRK-07|Starting work data|Loads what your public portfolio already says.|import portfolio career|work/start
WRK-08|Confidentiality reminder|Reminds you to keep client details out.|confidential client|work
WRK-09|Skills and certificates|Skills from 1 to 5, courses and certificates.|skill course certificate|work/skills
WRK-10|Feedback and 1:1 notes|Feedback and notes by person.|feedback one to one|work/feedback
WRK-11|Meeting follow-ups|Turns an action into a task.|meeting follow-up action|work/feedback
WRK-12|Career plan|A role, what it needs, and steps.|career role promotion|work/plan
PRF-01|Important dates|Birthdays and yearly dates.|birthday anniversary date|profile/dates
PRF-02|Emergency details|Blood group, allergies and people to call.|emergency blood|profile/emergency
PRF-03|Documents and expiry|Shows documents before they expire.|passport licence expiry document|profile/documents
PRF-04|Contacts|People, with phone and links.|contact phone person|profile/contacts
VIS-01|Vision board|Words, colours and pictures for the year.|vision board picture|views/board
VIS-02|Year in dots|One dot a day for mood or energy.|year dots mood|views/dots
VIS-03|Goal map|Goals and milestones as a map.|map mind goal|views/map
VIS-04|Balance wheel|Progress in each life area.|wheel balance life|views/wheel
VIS-05|Weekly letter|A short letter from last week's facts.|letter weekly|views/letter
HOF-01|Capability list|What Jarvis can do, with its status.|capability can do|capabilities
HOF-02|Honest statuses|Working only after a check and your OK.|status verified|capabilities
HOF-03|Prompt for Claude|Writes a prompt with an ID and the exact format to return.|claude prompt handoff|handoff/new
HOF-04|Private data control|Nothing private goes in unless you tick it.|private share|handoff/new
HOF-05|Import a report|Checks Claude's report before showing it.|import report json|handoff/import
HOF-06|Preview and approve|You accept each change by itself.|approve change|handoff/import
HOF-07|No duplicates|The same report can't be applied twice.|duplicate repeat|handoff/import
HOF-08|Results on the project|Keeps the summary and links on the project.|result project|work/projects
SYS-01|Google sign-in|Sign in with your own Google account.|sign in login google|settings
SYS-02|Private data|Only your account can read or write.|private secure rules|settings
SYS-03|Laptop lock|Locks after two hours and clears the laptop.|lock idle sign out|settings
SYS-04|Offline use|Works without internet and sends later.|offline internet|sync
SYS-05|Two devices|Brings changes from two devices together.|sync device conflict|sync
SYS-06|Export|Downloads everything in one file.|export download backup|backup
SYS-07|Restore|Brings a backup back after a preview.|restore backup|backup
SYS-08|Monthly backup card|Shows when a backup is due.|backup monthly|backup
SYS-09|Undo and bin|Undo at once, or restore for 30 days.|undo bin delete|bin
SYS-10|Delete everything|Removes all records and the account.|delete account erase|settings
SYS-11|Light and dark|Follows your device, or your choice.|dark light theme|settings
SYS-12|Mic button|Dictate tasks, brain dumps and private notes.|mic voice speak dictate|dump
SYS-13|Installable app|Opens from its own icon.|install icon home screen|settings
SYS-14|Record history|Earlier versions of what you changed.|history version|
SYS-15|Drive links|Links to files you keep in Drive.|drive link file|
SYS-16|Search|Finds anything, by area, date and tag.|search find|search
SYS-17|Past days|Log and correct days back to 1 January 2027.|past day earlier|
SYS-18|Days opened|How often you opened Jarvis, only for you.|usage opened|settings
ADD-01|A meal again|Logs yesterday's or a usual meal in one press, also from the home screen when its time has come.|repeat meal yesterday usual again|body/food
ADD-02|One-press expenses|Adds what you buy often with one press.|quick expense often repeat again|money
ADD-03|Lent and borrowed|Who owes you, whom you owe, and part repayments.|lent borrowed owe friend repay|money/people
ADD-04|Balance forecast|Your balance day by day until the next income.|forecast future balance payday|money/forecast
ADD-05|Import a statement|Reads a CSV statement file, line by line, with your tick.|import csv bank statement file|money/import
ADD-06|Type your day|Type or say your day in ordinary words on the home screen. Rules on this device turn it into tasks, appointments and notes, and you check them before they are saved.|type say speak day mind sentence words tasks quick|settings/words
ADD-07|Muscle map|Shows on a drawing which muscles your ticked sets were for: today, in 7 days or in 30.|muscle map body sets chest back legs|body/workout
ADD-08|Rest timer|Counts the rest between two sets while a workout runs, without sound or notification.|rest timer pause sets seconds|body/workout
ADD-09|Week as a list|Seven days side by side on a laptop: tick, add, and drag to another day.|week list calendar columns drag|calendar
ADD-10|Habits as flowers and lamps|Each habit is a flower on home that opens when it is done, and a lamp on the river in the evening.|home habits picture flowers lamps river evening|
ADD-11|Speak from home|The round button in the middle of the bar on the phone listens, writes down what you say and sorts it into tasks, appointments and notes. You check them before they are saved.|mic microphone voice speak say talk|settings/words
ADD-12|Colours that follow the day|Light by day and evening colours from 6 pm, or the look you choose.|look theme dark light evening colours|settings/appearance
ADD-13|The month as a ring|What is left of this month's income, where the money went, and budgets as bars in the colour of their category.|money ring pie chart month income spending category budget|money
ADD-14|Water jug|A jug that fills with every glass you pour, up to your own target.|water jug glass drink pour|body
ADD-15|Sleep by the moon|Drag the moon along its arc to log how long you slept. The last seven nights stand below.|sleep moon hours night slider|body
ADD-16|Scenes|River, Gulmohar, Lotus pond or Monsoon behind Money, Body and Mind, each with its own colours.|scene theme river gulmohar lotus monsoon colours|settings/appearance
ADD-17|Breathe|A flower opens and closes for 1, 3, 5 or 10 minutes: in for 4 seconds, out for 6. Nothing is saved.|breathe calm meditate relax minutes flower|mind/breathe
ADD-18|Your tree|Every finished habit waters a tree. After 60 it is in full blossom and goes to your grove.|tree grow habits water blossom grove|mind/breathe
`.trim().split('\n').map(l => { const [id, name, description, keywords, where] = l.split('|'); return { id, name, description, keywords: keywords.split(' '), where }; });
const V3 = JSON.parse(readFileSync('docs/v3/features.json', 'utf8')).features.map(f => ({ id: f.id, name: f.name, description: f.description, keywords: f.keywords, where: f.where }));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)])), files = walk('tests').filter(f => /\.(test|spec)\.ts$/.test(f)).map(f => [f, readFileSync(f, 'utf8')]);
const kindOf = f => (f.includes('/rules/') ? 'security rules' : f.includes('/e2e/') ? 'browser' : 'unit'), version = JSON.parse(readFileSync('package.json', 'utf8')).version, live = process.env.GITHUB_REF === 'refs/heads/main';
/** Built-in checks in the app, by capability. */
const CHECKS = { 'SYS-01': 'signin', 'SYS-04': 'sync', 'SYS-05': 'sync', 'SYS-13': 'storage', 'SYS-06': 'backup', 'SYS-07': 'backup', 'MON-06': 'safe', 'MON-15': 'safe', 'BOD-01': 'foods', 'DAY-15': 'prompts', 'SYS-16': 'search' };
const ALL = [...LIST, ...V3], esc = s => s.replaceAll('.', '\\.');
const out = ALL.map(c => { const how = [...new Set(files.filter(([, t]) => new RegExp(`${/^(ADD|V3)/.test(c.id) ? '' : 'FR-'}${esc(c.id)}(?![\\d.]*\\d)`).test(t)).map(([f]) => kindOf(f)))].sort(); return { id: `CAP-${c.id}`, name: c.name, description: c.description, keywords: c.keywords, where: c.where, version, status: how.length ? (live ? 'deployed' : 'tested') : 'planned', how, ...(CHECKS[c.id] ? { check: CHECKS[c.id] } : {}) }; });
const missing = out.filter(c => !c.how.length).map(c => c.id); if (process.argv.includes('--check') && missing.length) { console.error(`No test names: ${missing.join(', ')}`); process.exit(1); }
if (new Set(out.map(c => c.id)).size !== ALL.length || LIST.length !== 124) { console.error(`${LIST.length} entries instead of 124, or an ID twice`); process.exit(1); }
writeFileSync('public/capabilities.json', JSON.stringify(out, null, 0).replaceAll('},{', '},\n{') + '\n'); console.log(`${out.length} capabilities, ${out.length - missing.length} with tests${missing.length ? `; not yet: ${missing.join(' ')}` : ''}`);
