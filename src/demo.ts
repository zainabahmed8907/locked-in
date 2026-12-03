import { COURSE_HUES, defaultSettings, defaultTimer } from './defaults';
import type { Data, Exam, Focus, Priority, Slot, SlotKind, Status, Task, Work, WorkType } from './types';
import { addDays, todayIso, uid, weekStart } from './utils';

/** Etsy listing link shown by the "Get the full app" button in the read-only demo-web build. TODO(Zainab): fill in. */
export const DEMO_BUY_URL = 'https://www.etsy.com/shop/TheZMPrints';

export function makeDemo(): Data {
  const T = todayIso();
  const D = (n: number) => addDays(T, n);
  const courses = [
    ['Biology 101', 'BIO', 4, 'Dr. Carter', 'Sci 204', 90], ['Calculus II', 'CAL', 4, 'Prof. Nguyen', 'Math 110', 85],
    ['English Literature', 'ENG', 3, 'Ms. Alvarez', 'Hum 32', 90], ['World History', 'HIS', 3, 'Dr. Okafor', 'Hum 18', 85],
    ['Intro to Psychology', 'PSY', 3, 'Dr. Lindqvist', 'Soc 301', 88], ['Computer Science', 'CS', 4, 'Prof. Rahman', 'Lab B2', 92],
  ].map((c, i) => ({ id: 'c' + i, name: c[0] as string, code: c[1] as string, credits: c[2] as number, hue: i, instructor: c[3] as string, room: c[4] as string, target: c[5] as number }));
  void COURSE_HUES;
  const st: Record<string, Status> = { G: 'graded', S: 'submitted', W: 'doing', N: 'todo', H: 'hold' };
  const pr: Record<string, Priority> = { L: 'low', N: 'normal', H: 'high' };
  const ty: Record<string, WorkType> = { Lab: 'lab', Quiz: 'quiz', Exam: 'exam', Project: 'project', Homework: 'homework', Essay: 'essay', Reading: 'reading', Pres: 'presentation', Assign: 'assignment', Disc: 'discussion', Other: 'other' };
  // course, title, type, due offset, status, priority, estH, weight, score, notes
  const rows: [number, string, string, number, string, string, number, number | null, number | null, string][] = [
    [0, 'Lab 1: Cell Structure', 'Lab', -40, 'G', 'N', 3, 5, 92, ''], [0, 'Quiz 1', 'Quiz', -33, 'G', 'N', 1, 5, 88, ''], [0, 'Lab 2: Osmosis', 'Lab', -19, 'G', 'N', 3, 5, 95, ''],
    [0, 'Midterm exam', 'Exam', -12, 'G', 'H', 12, 20, 84, 'Review genetics chapter'], [0, 'Lab 3: Enzymes', 'Lab', -2, 'S', 'N', 3, 5, null, 'Waiting for marks'],
    [0, 'Lab 4: Genetics', 'Lab', 4, 'W', 'H', 4, 5, null, 'Needs data from partner'], [0, 'Quiz 2', 'Quiz', 8, 'N', 'N', 2, 5, null, ''], [0, 'Research poster', 'Project', 21, 'N', 'N', 10, 10, null, 'Pick topic by next week'],
    [1, 'Homework 1', 'Homework', -45, 'G', 'N', 2, 3, 95, ''], [1, 'Homework 2', 'Homework', -38, 'G', 'N', 2, 3, 90, ''], [1, 'Quiz 1', 'Quiz', -30, 'G', 'N', 1.5, 5, 82, ''],
    [1, 'Homework 3', 'Homework', -24, 'G', 'N', 2, 3, 100, ''], [1, 'Midterm 1', 'Exam', -16, 'G', 'H', 10, 20, 78, 'Integration by parts, review'], [1, 'Homework 4', 'Homework', -3, 'S', 'N', 2, 3, null, ''],
    [1, 'Homework 5', 'Homework', 1, 'W', 'H', 3, 3, null, 'Problems 12-30'], [1, 'Quiz 2', 'Quiz', 6, 'N', 'N', 2, 5, null, ''], [1, 'Homework 6', 'Homework', 9, 'N', 'N', 2, 3, null, ''],
    [2, 'Essay 1: Close Reading', 'Essay', -35, 'G', 'N', 8, 15, 90, ''], [2, 'Reading response 1', 'Reading', -26, 'G', 'L', 2, 5, 94, ''], [2, 'Group presentation', 'Pres', -14, 'G', 'N', 6, 10, 88, ''],
    [2, 'Reading response 3', 'Reading', -2, 'W', 'H', 2, 5, null, 'Late! Email Ms. Alvarez'], [2, 'Discussion post', 'Disc', 2, 'N', 'L', 1, 3, null, ''], [2, 'Essay 2', 'Essay', 5, 'W', 'H', 9, 15, null, 'Draft 1 done'], [2, 'Final paper', 'Essay', 30, 'N', 'N', 16, 25, null, ''],
    [3, 'Source analysis', 'Assign', -29, 'G', 'N', 4, 10, 81, ''], [3, 'Quiz: Early Empires', 'Quiz', -20, 'G', 'N', 1.5, 5, 75, 'Study dates!'], [3, 'Map assignment', 'Assign', -9, 'G', 'L', 2, 5, 90, ''],
    [3, 'Research proposal', 'Assign', 3, 'N', 'H', 5, 10, null, 'Topic: Silk Road trade'], [3, 'Debate prep', 'Pres', 10, 'N', 'N', 4, 5, null, ''], [3, 'Term paper', 'Essay', 24, 'N', 'N', 14, 25, null, ''],
    [4, 'Quiz 1', 'Quiz', -27, 'G', 'N', 1.5, 5, 96, ''], [4, 'Experiment participation', 'Other', -15, 'G', 'L', 1, 5, 100, ''], [4, 'Article review', 'Assign', -6, 'G', 'N', 4, 10, 86, ''],
    [4, 'Chapter 7 reading', 'Reading', 0, 'W', 'N', 2, null, null, 'Pages 210-248'], [4, 'Quiz 2', 'Quiz', 3, 'N', 'N', 1.5, 5, null, ''], [4, 'Case study', 'Assign', 12, 'N', 'N', 6, 15, null, ''],
    [5, 'Project 1: Calculator app', 'Project', -42, 'G', 'N', 10, 10, 97, ''], [5, 'Lab 1', 'Lab', -30, 'G', 'N', 2, 5, 100, ''], [5, 'Lab 2', 'Lab', -21, 'G', 'N', 2, 5, 90, ''],
    [5, 'Project 2: Web scraper', 'Project', -8, 'S', 'H', 12, 15, null, 'Demo done'], [5, 'Lab 3', 'Lab', 2, 'W', 'N', 3, 5, null, ''], [5, 'Code review', 'Other', 7, 'H', 'L', 1, 2, null, 'Waiting for partner'],
    [5, 'Project 3: Database design', 'Project', 16, 'N', 'H', 12, 15, null, 'Start with ER diagram'],
  ];
  const work: Work[] = rows.map((r) => ({ id: uid(), courseId: 'c' + r[0], title: r[1], type: ty[r[2]], due: D(r[3]), status: st[r[4]], priority: pr[r[5]], estH: r[6], weight: r[7], score: r[8], notes: r[9] }));
  const ex = (c: number, title: string, off: number, time: string, venue: string, topics: [string, boolean][], planned: number, conf: number | null, notes: string): Exam =>
    ({ id: uid(), courseId: 'c' + c, title, date: D(off), time, venue, topics: topics.map(([text, done]) => ({ id: uid(), text, done })), plannedH: planned, confidence: conf, notes, result: null });
  const exams: Exam[] = [
    ex(4, 'Unit test: Memory & learning', 5, '11:00', 'Soc 301', [['Encoding & storage', true], ['Forgetting curve', true], ['Working memory', true], ['Amnesia case studies', true], ['Study techniques', false], ['Practice questions', false]], 5, 4, 'Memory & learning'),
    ex(1, 'Midterm 2', 9, '10:00', 'Math 110', [['Series tests', true], ['Convergence', true], ['Power series', true], ['Taylor polynomials', true], ['Past paper A', true], ['Past paper B', false], ['Formula sheet', false], ['Office hours Qs', false]], 10, 3, 'Series & sequences'),
    ex(5, 'Midterm quiz', 12, '15:00', 'Lab B2', [['SELECT & WHERE', true], ['Joins', true], ['Group by', false], ['Subqueries', false], ['Normalization', false], ['Indexes', false], ['Past quiz', false]], 8, 2, 'SQL joins'),
    ex(2, 'Essay exam', 14, '09:00', 'Hum 32', [['Poems list', true], ['Themes map', true], ['Quotes bank', false], ['Outline practice', false], ['Timed essay', false], ['Review feedback', false]], 6, 4, 'Bring 2 poems'),
    ex(0, 'Final exam (Biology)', 36, '14:00', 'Hall A', Array.from({ length: 14 }, (_, i) => [`Chapter ${i + 1}`, i < 3] as [string, boolean]), 20, 3, 'Chapters 1-14'),
    ex(3, 'Final exam (History)', 40, '13:00', 'Hall C', [['Early empires', false], ['Silk Road', false], ['Renaissance', false], ['Industrial era', false]], 15, null, ''),
  ];
  const tk = (title: string, off: number | null, c: number | null, p: string, done = false): Task => ({ id: uid(), title, date: off == null ? '' : D(off), courseId: c == null ? '' : 'c' + c, priority: pr[p], done });
  const tasks: Task[] = [
    tk('Email Ms. Alvarez about late response', 0, 2, 'H'), tk('Finish Calculus problems 12-20', 0, 1, 'H'), tk('Print lab handout', 0, 0, 'L', true), tk('Review lecture notes: Memory', 0, 4, 'N'),
    tk('Library: return 2 books', 1, null, 'L'), tk('Book study room for group work', 1, 5, 'N'), tk('Draft thesis for Essay 2', 2, 2, 'H'), tk('Meet partner for Lab 4 data', 3, 0, 'H'),
    tk('Plan next week', 4, null, 'N'), tk('Buy poster board', 6, 0, 'L'), tk('Submit scholarship form', -1, null, 'H'), tk('Sort notes folder', null, null, 'L'), tk('Read news article for Psychology', -2, 4, 'L', true),
  ];
  const slot = (c: number, day: number, s: string, e: string, room: string, kind: SlotKind): Slot => ({ id: uid(), courseId: 'c' + c, day, start: s, end: e, room, kind });
  const slots: Slot[] = [
    slot(0, 0, '09:00', '10:30', 'Sci 204', 'lecture'), slot(1, 0, '11:00', '12:30', 'Math 110', 'lecture'), slot(5, 0, '14:00', '16:00', 'Lab B2', 'lab'),
    slot(2, 1, '10:00', '11:30', 'Hum 32', 'seminar'), slot(3, 1, '13:00', '14:30', 'Hum 18', 'lecture'), slot(4, 1, '15:00', '16:30', 'Soc 301', 'lecture'),
    slot(0, 2, '09:00', '10:30', 'Sci 204', 'lecture'), slot(1, 2, '11:00', '12:30', 'Math 110', 'tutorial'), slot(5, 2, '13:00', '14:30', 'Lab B2', 'lecture'),
    slot(2, 3, '10:00', '11:30', 'Hum 32', 'seminar'), slot(3, 3, '13:00', '14:30', 'Hum 18', 'lecture'), slot(0, 3, '15:00', '17:00', 'Sci 210', 'lab'),
    slot(4, 4, '10:00', '11:30', 'Soc 301', 'lecture'), slot(1, 4, '12:00', '13:00', 'Math 110', 'tutorial'),
  ];
  // Focus sessions: a streak up to today, with lighter days earlier.
  const focus: Focus[] = []; let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const notes = ['Problem set', 'Reading + notes', 'Flashcards', 'Essay drafting', 'Past paper', 'Lab write-up', 'Revision', 'Group call'];
  for (let k = 0; k < 70; k++) {
    const off = -k; if (k > 12 && rnd() < 0.32) continue; if (k === 13) continue;
    const n = 1 + (rnd() < 0.5 ? 1 : 0) + (rnd() < 0.2 ? 1 : 0);
    for (let j = 0; j < n; j++) {
      const c = Math.floor(rnd() * 6); const mins = [25, 25, 50, 45, 60, 30, 90][Math.floor(rnd() * 7)];
      focus.push({ id: uid(), date: D(off), courseId: 'c' + c, examId: '', minutes: mins, note: notes[Math.floor(rnd() * notes.length)], rating: 3 + Math.floor(rnd() * 3) });
    }
  }
  const link: Record<string, string> = {}; exams.forEach((e) => { if (!link[e.courseId] && ['c4', 'c1', 'c5', 'c2'].includes(e.courseId)) link[e.courseId] = e.id; });
  focus.forEach((f) => { if (link[f.courseId] && f.date >= D(-14) && rnd() < 0.7) f.examId = link[f.courseId]; });
  void weekStart;
  const s = defaultSettings(); s.name = 'Alex Carter'; s.term = 'Fall Semester'; s.dailyGoal = 120; s.weeklyGoal = 14;
  return { v: 1, courses, work, tasks, exams, focus, slots, settings: s, timer: defaultTimer(s), welcomed: true };
}
