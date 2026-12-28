// Projects of every kind (V3-11): tasks from the one task list, milestones, budget, board and timeline.
import { useState } from 'preact/hooks';
import { Button, Card, Empty, Item, ProgressBar, Segmented, TickRow } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { ProjectData, TaskData } from '../../data/schema.gen';
import type { Rec } from '../../data/db';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { blockers, bars, isDone, open, stageOf, STAGES, stateOfProject, type PState, type PTask, type Stage } from '../../rules/project';
import { dateMid, dateShort, dateYear, duration, pct, plural, rupees } from '../../rules/format';
import { spendingOf } from '../../rules/money';
import { taskItem } from '../../rules/plan';
import { sayDue } from '../../rules/upkeep';
import { openEditor } from '../day/editor';
import { toggle } from '../day/service';
import { EntryRow } from '../money/index';
import { history } from '../money/service';
import { openAdd } from '../money/forms';
import { DocRow, openDocument } from '../profile/vault';
import { papersOf, Facts } from '../shared/parts';
import { save } from '../shared/data';

export type Project = Rec<'project'>;
export const tasksOf = (id: string): PTask[] => store.all('task').filter(t => t.data.projectId === id);
export const spentOn = (id: string) => { const ids = new Set(store.all('txn').filter(t => t.data.projectId === id).map(t => t.id)); return history().filter(e => ids.has(e.id)); };
export const projectState = (p: Project): PState => stateOfProject(p.data, tasksOf(p.id), spentOn(p.id).reduce((s, e) => s + spendingOf(e), 0), today.value);
export function ProjectRow({ p }: { p: Project }) {
  const s = projectState(p), d = p.data; return <Item href={href(`work/projects/${p.id}`)} icon={d.kind === 'home' ? 'house' : 'briefcase'} title={d.title} detail={[d.status === 'active' ? '' : { idea: 'Idea', done: 'Done', stopped: 'Stopped' }[d.status], s.all ? `${s.done} of ${plural(s.all, 'task')}` : '', s.days !== null && d.status === 'active' ? `due ${sayDue(d.deadline!, today.value)}` : '', s.late ? `${s.late} late` : '', d.results?.length ? 'Has results from Claude' : ''].filter(Boolean).join(' · ') || undefined} value={s.share !== null && d.status === 'active' ? pct(s.share) : undefined} />;
}
const setStage = (t: PTask, s: Stage): void => { if (s === 'done') { void toggle(taskItem(t)); return; } void save(store.commit([{ edit: t.id, change: ((d: TaskData) => { const { stage: _s, doneAt: _d, ...rest } = d; return { ...rest, status: 'open', ...(s === 'doing' ? { stage: 'doing' } : {}) }; }) as never }]), s === 'doing' ? 'In progress.' : 'Back to "To do".'); };
const newTask = (p: Project, milestoneId?: string): void => openEditor(null, { projectId: p.id, ...(milestoneId ? { milestoneId } : {}), ...(p.data.kind === 'home' ? {} : { area: 'work' }) });
export function ProjectWork({ p }: { p: Project }) {
  const t = today.value, d = p.data, tasks = tasksOf(p.id).sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || (a.data.date ?? '9').localeCompare(b.data.date ?? '9')), s = projectState(p), [view, setView] = useState<'list' | 'board' | 'time' | 'steps'>('list'), money = spentOn(p.id).sort((a, b) => b.date.localeCompare(a.date)), papers = papersOf(p.id), line = bars(d, tasks, t), goal = store.find('goal', d.goalId);
  return <><Card title="How it stands" aside={s.share === null ? undefined : pct(s.share)}>{s.share !== null && <ProgressBar label="Progress" value={s.share} max={1} />}<Facts list={[['Goal of the project', d.objective], ['Tasks', s.all ? `${s.done} of ${s.all} done${s.late ? `, ${s.late} late` : ''}` : ''], ['Milestones', s.steps ? `${s.stepsDone} of ${s.steps}` : ''], ['Next milestone', s.next && `${s.next.text}${s.next.date ? `, ${dateMid(s.next.date)}` : ''}`], ['Deadline', d.deadline && `${dateYear(d.deadline)}${d.status === 'active' ? `, ${sayDue(d.deadline, t)}` : ''}`], ['Time spent', s.minutes ? duration(s.minutes) : ''], ['Helps the goal', goal && goal.deletedAt === null && <a href={href(`mind/goals/${goal.id}`)}>{goal.data.title}</a>]]} /></Card>
    <Card title="Work" aside={<Button small icon="plus" onClick={() => newTask(p)}>Task<span class="vh"> for this project</span></Button>}><div class="stack"><Segmented label="View" value={view} onValue={setView} options={[['list', 'List'], ['board', 'Board'], ['time', 'Timeline'], ['steps', 'Milestones']]} />
      {view === 'list' && (tasks.length ? <div class="rows">{tasks.map(x => <TaskLine key={x.id} x={x} all={tasks} />)}</div> : <Empty>Tasks you add here are ordinary tasks. They also show in your day.</Empty>)}
      {view === 'board' && <Board tasks={tasks} />}
      {view === 'time' && (line ? <div class="gantt" role="list" aria-label="Timeline of the project"><div class="ends"><span>{dateShort(line.from)}</span><span>{dateShort(line.to)}</span></div>{line.bars.map(b => <div role="listitem" key={b.kind + b.id} class={`${b.kind} ${b.done ? 'done' : ''} ${b.late ? 'late' : ''}`}><span class="n">{b.name}<small>{b.kind === 'milestone' ? 'Milestone, ' : ''}{dateMid(b.day)}{b.done ? ', done' : b.late ? ', late' : ''}</small></span><span class="track" aria-hidden="true"><i ref={e => { if (e) { e.style.left = `${b.from * 100}%`; e.style.width = `${Math.max(0, b.to - b.from) * 100}%`; } }} />{line.now !== null && <b ref={e => { if (e) e.style.left = `${line.now! * 100}%`; }} />}</span></div>)}</div> : <Empty>Give tasks or milestones a date to see them on a line.</Empty>)}
      {view === 'steps' && <Steps p={p} tasks={tasks} />}</div></Card>
    <Card title="Money" aside={d.budget ? `${rupees(s.spent)} of ${rupees(d.budget)}` : s.spent ? rupees(s.spent) : undefined}>{d.budget ? <ProgressBar label="Budget used" value={s.spent} max={d.budget} overText={`${rupees(-s.left!)} over`} /> : null}{money.length ? <div class="rows">{money.slice(0, 8).map(e => <EntryRow key={e.id} t={e} />)}</div> : <p class="muted">No linked expense. They are ordinary entries with this project chosen under More.</p>}<div class="actions foot"><Button small onClick={() => openAdd({ kind: 'expense', line: '', projectId: p.id })}>Add an expense</Button></div></Card>
    <Card title="Papers" aside={<Button small icon="plus" onClick={() => openDocument(undefined, { kind: 'other', about: [{ type: 'project', id: p.id }] })}>Add<span class="vh"> a paper</span></Button>}>{papers.length ? <div class="rows">{papers.map(x => <DocRow key={x.id} d={x} />)}</div> : <p class="muted">None.</p>}</Card></>;
}
function TaskLine({ x, all }: { x: PTask; all: PTask[] }) {
  const w = open(x) ? blockers(x, all) : []; return <TickRow done={isDone(x)} title={x.data.title} detail={[x.data.date ? dateMid(x.data.date) : 'no date', w.length ? `waits for ${w.map(b => b.data.title).join(', ')}` : '', x.data.stage === 'doing' && open(x) ? 'in progress' : '', x.data.spent ? `${duration(x.data.spent)} spent` : ''].filter(Boolean).join(' · ')} onToggle={() => void toggle(taskItem(x))} right={<Button small onClick={() => openEditor(taskItem(x))}>Open<span class="vh"> {x.data.title}</span></Button>} />;
}
function Board({ tasks }: { tasks: PTask[] }) {
  const [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<Stage | null>(null), live = tasks.filter(t => t.data.status !== 'dropped');
  return <div class="board">{STAGES.map(([s, n]) => { const l = live.filter(t => stageOf(t, live) === s), can = s !== 'waiting'; return <section key={s} aria-label={n} class={over === s && can ? 'over' : ''} onDragOver={e => { if (can && drag) { e.preventDefault(); setOver(s); } }} onDragLeave={() => setOver(null)} onDrop={e => { e.preventDefault(); const t = live.find(x => x.id === drag); setOver(null); setDrag(null); if (t && can && stageOf(t, live) !== s) setStage(t, s); }}><h3>{n} <small>{l.length}</small></h3>{l.map(t => <article key={t.id} draggable onDragStart={e => { setDrag(t.id); e.dataTransfer?.setData('text/plain', t.data.title); }} onDragEnd={() => setDrag(null)}><button type="button" class="asbtn" onClick={() => openEditor(taskItem(t))}>{t.data.title}</button>{t.data.date && <small>{dateMid(t.data.date)}</small>}{s === 'waiting' && <small>for {blockers(t, live).map(b => b.data.title).join(', ')}</small>}
    <div class="rowx">{s === 'todo' && <Button small onClick={() => setStage(t, 'doing')}>Start<span class="vh"> {t.data.title}</span></Button>}{s === 'doing' && <Button small onClick={() => setStage(t, 'todo')}>Not yet<span class="vh"> {t.data.title}</span></Button>}{(s === 'todo' || s === 'doing') && <Button small onClick={() => setStage(t, 'done')}>Done<span class="vh"> {t.data.title}</span></Button>}{s === 'done' && <Button small onClick={() => void toggle(taskItem(t))}>Open again<span class="vh"> {t.data.title}</span></Button>}</div></article>)}{!l.length && <p class="small muted">Nothing here.</p>}</section>; })}</div>;
}
function Steps({ p, tasks }: { p: Project; tasks: PTask[] }) {
  const ms = p.data.milestones ?? []; const flip = (id: string): void => void save(store.edit('project', p.id, (d: ProjectData) => ({ ...d, milestones: (d.milestones ?? []).map(m => { if (m.id !== id) return m; const { date, ...x } = m; return { ...x, done: !m.done, ...(date ? { date } : {}) }; }) })), 'Saved.');
  return ms.length ? <div class="stack">{ms.map(m => { const l = tasks.filter(t => t.data.milestoneId === m.id); return <div key={m.id}><TickRow done={Boolean(m.done)} title={m.text} detail={[m.date && dateYear(m.date), l.length ? `${l.filter(isDone).length} of ${plural(l.length, 'task')}` : ''].filter(Boolean).join(' · ') || undefined} onToggle={() => flip(m.id)} right={<Button small onClick={() => newTask(p, m.id)}><Icon name="plus" small />Task<span class="vh"> for {m.text}</span></Button>} />{l.length > 0 && <div class="rows inset">{l.map(x => <TaskLine key={x.id} x={x} all={tasks} />)}</div>}</div>; })}</div> : <Empty>Add milestones when you edit the project.</Empty>;
}
