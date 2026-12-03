import type { Data, GradeRow, Settings, Timer } from './types';

export const COURSE_HUES = [346, 22, 44, 152, 186, 212, 258, 300];
export const THEMES: Record<string, { name: string; a: string; b: string }> = {
  iris: { name: 'Iris', a: '#6d5dfc', b: '#a78bfa' },
  ocean: { name: 'Ocean', a: '#0ea5e9', b: '#22d3ee' },
  mint: { name: 'Mint', a: '#10b981', b: '#6ee7b7' },
  rose: { name: 'Rose', a: '#f43f5e', b: '#fb923c' },
  sunset: { name: 'Sunset', a: '#f59e0b', b: '#f472b6' },
  graphite: { name: 'Graphite', a: '#475569', b: '#94a3b8' },
};
export const DEFAULT_SCALE: GradeRow[] = [
  { letter: 'A+', min: 97, gpa: 4.0 }, { letter: 'A', min: 93, gpa: 4.0 }, { letter: 'A-', min: 90, gpa: 3.7 },
  { letter: 'B+', min: 87, gpa: 3.3 }, { letter: 'B', min: 83, gpa: 3.0 }, { letter: 'B-', min: 80, gpa: 2.7 },
  { letter: 'C+', min: 77, gpa: 2.3 }, { letter: 'C', min: 73, gpa: 2.0 }, { letter: 'C-', min: 70, gpa: 1.7 },
  { letter: 'D+', min: 67, gpa: 1.3 }, { letter: 'D', min: 63, gpa: 1.0 }, { letter: 'D-', min: 60, gpa: 0.7 }, { letter: 'F', min: 0, gpa: 0 },
];
export const defaultSettings = (): Settings => ({
  name: '', term: '', lang: 'en', mode: 'auto', theme: 'iris', maxHours: 3, dailyGoal: 120, weeklyGoal: 14, sound: true,
  focusMin: 25, shortMin: 5, longMin: 15, gradeScale: DEFAULT_SCALE.map((r) => ({ ...r })), showWeekend: false,
});
export const defaultTimer = (s: Settings): Timer => ({ mode: 'focus', minutes: s.focusMin, startedAt: null, accMs: 0, courseId: '', examId: '', note: '' });
export const emptyData = (): Data => { const s = defaultSettings(); return { v: 1, courses: [], work: [], tasks: [], exams: [], focus: [], slots: [], settings: s, timer: defaultTimer(s), welcomed: false }; };
export function normalize(raw: any): Data {
  const e = emptyData(); if (!raw || typeof raw !== 'object') return e;
  const settings = { ...e.settings, ...(raw.settings || {}) };
  if (!Array.isArray(settings.gradeScale) || !settings.gradeScale.length) settings.gradeScale = e.settings.gradeScale;
  const arr = (x: any) => (Array.isArray(x) ? x : []);
  return {
    v: 1, settings, welcomed: !!raw.welcomed,
    courses: arr(raw.courses).map((c: any) => ({ credits: 3, hue: 0, instructor: '', room: '', target: 90, code: '', ...c })),
    work: arr(raw.work).map((w: any) => ({ type: 'assignment', status: 'todo', priority: 'normal', estH: 2, weight: null, score: null, notes: '', due: '', ...w })),
    tasks: arr(raw.tasks).map((t: any) => ({ date: '', courseId: '', priority: 'normal', done: false, ...t })),
    exams: arr(raw.exams).map((x: any) => ({ time: '', venue: '', topics: [], plannedH: 0, confidence: null, notes: '', result: null, ...x })),
    focus: arr(raw.focus).map((f: any) => ({ courseId: '', examId: '', note: '', rating: null, ...f })),
    slots: arr(raw.slots).map((s: any) => ({ room: '', kind: 'lecture', ...s })),
    timer: { ...defaultTimer(settings), ...(raw.timer || {}) },
  };
}
