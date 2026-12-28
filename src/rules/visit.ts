// The page for a doctor's visit (V3-6.9): what the owner wrote down, in order. Nothing is judged, nothing is left out silently.
import type { AllergyData, MedicineData, ReadingData, SymptomData, TestResultData, VisitData } from '../data/schema.gen';
import { dateYear } from './format';
export interface VisitInput { today: string; about: string; when?: string; who?: string; questions: string; from: string; allergies: AllergyData[]; medicines: MedicineData[]; results: { day: string; data: TestResultData }[]; readings: { day: string; data: ReadingData; said: string }[]; symptoms: SymptomData[]; visits: { day: string; data: VisitData }[]; facts?: string; blood?: string; papers: string[] }
const FEEL = ['very mild', 'mild', 'medium', 'strong', 'very strong'];
export function visitReport(i: VisitInput): string {
  const out: string[] = [`# For the visit: ${i.about}`, '', [i.when && `Visit: ${i.when}`, i.who && `With: ${i.who}`, `Written on ${dateYear(i.today)} from my own notes. Not a medical document.`].filter(Boolean).join('\n')], part = (t: string, l: string[], none: string): void => { out.push('', `## ${t}`, '', ...(l.length ? l.map(x => `- ${x}`) : [none])); };
  part('My questions', i.questions.split('\n').map(q => q.trim().replace(/^[-•]\s*/, '')).filter(Boolean), 'None written down.');
  part('Allergies', i.allergies.map(a => [a.name, a.reaction, a.notes].filter(Boolean).join(': ')), 'None noted.');
  part('What I take now', i.medicines.map(m => [m.name, m.doseText, m.times?.length ? `at ${m.times.join(', ')}` : m.schedule, m.start && `since ${dateYear(m.start)}`, m.doctor && `from ${m.doctor}`].filter(Boolean).join(', ')), 'Nothing.');
  part('Symptoms', i.symptoms.map(s => `${s.name}${s.bodyArea ? ` (${s.bodyArea})` : ''}, from ${dateYear(s.start)}${s.end ? ` to ${dateYear(s.end)}` : ', still there'}${s.severity ? `, ${FEEL[s.severity - 1]} as I felt it` : ''}${s.triggers ? `. Perhaps set off by: ${s.triggers}` : ''}${s.notes ? `. ${s.notes}` : ''}`), 'None noted in this time.');
  part('Test results', i.results.map(r => `${dateYear(r.day)}: ${r.data.name} ${r.data.value}${r.data.unit ? ` ${r.data.unit}` : ''}${r.data.labRange ? ` (range printed by the lab: ${r.data.labRange})` : ''}`), 'None noted in this time.');
  part('Readings I took', i.readings.map(r => `${dateYear(r.day)}: ${r.data.kind} ${r.said}`), 'None noted in this time.');
  part('Earlier visits', i.visits.map(v => [`${dateYear(v.day)}: ${v.data.reason}`, v.data.doctor, v.data.notes?.split('\n')[0]].filter(Boolean).join(', ')), 'None noted.');
  if (i.facts || i.blood) part('Also good to know', [i.blood ? `Blood group ${i.blood}` : '', i.facts ?? ''].filter(Boolean), '');
  if (i.papers.length) part('Papers I can show', i.papers, '');
  return `${out.join('\n')}\n`;
}
