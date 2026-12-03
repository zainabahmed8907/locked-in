import type { Course, Data, Exam, GradeRow, Settings, Status, Work } from './types';

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayIso = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000);
export const weekStart = (s: string) => { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); };
export const dow = (s: string) => (parse(s).getDay() + 6) % 7; // Monday = 0
export const LOCALE: Record<string, string> = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES', de: 'de-DE' };
export const fmt = (s: string, lang: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => (s ? new Intl.DateTimeFormat(LOCALE[lang] || 'en-GB', o).format(parse(s)) : '');
export const monthName = (y: number, m: number, lang: string) => new Intl.DateTimeFormat(LOCALE[lang] || 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(y, m, 1));
export const dayName = (i: number, lang: string, w: 'short' | 'long' = 'short') => new Intl.DateTimeFormat(LOCALE[lang] || 'en-GB', { weekday: w }).format(new Date(2024, 0, 1 + i));
export const hm = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; };
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
export const num = (v: unknown, d = 0) => { const n = typeof v === 'number' ? v : parseFloat(String(v)); return Number.isFinite(n) ? n : d; };
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

// ---------- Coursework logic ----------
export type Alert = 'overdue' | 'startNow' | 'dueSoon' | 'onTrack' | 'submitted' | 'graded' | 'hold';
export const startBy = (w: Work, maxH: number) => addDays(w.due, -Math.max(1, Math.ceil((w.estH || 0) / Math.max(0.5, maxH))));
export function alertOf(w: Work, s: Settings, today = todayIso()): Alert {
  if (w.status === 'graded') return 'graded';
  if (w.status === 'submitted') return 'submitted';
  if (w.status === 'hold') return 'hold';
  if (!w.due) return 'onTrack';
  const days = diffDays(w.due, today);
  if (days < 0) return 'overdue';
  if (w.status === 'todo' && today >= startBy(w, s.maxHours)) return 'startNow';
  if (days <= 3) return 'dueSoon';
  return 'onTrack';
}
export const isOpen = (w: Work) => w.status === 'todo' || w.status === 'doing';
export const PRI_RANK = { high: 0, normal: 1, low: 2 } as const;

// ---------- Exams ----------
export const topicStats = (e: Exam) => { const t = e.topics.length, d = e.topics.filter((x) => x.done).length; return { total: t, done: d, pct: t ? d / t : 0 }; };
export type ExamLevel = 'done' | 'ready' | 'urgent' | 'onTrack' | 'behind';
export function examLevel(e: Exam, today = todayIso()): ExamLevel {
  const days = diffDays(e.date, today);
  if (days < 0) return 'done';
  const { pct, total } = topicStats(e);
  if (total && pct >= 0.8) return 'ready';
  if (days <= 3 && pct < 0.6) return 'urgent';
  if (days > 21) return 'onTrack';
  if (total && pct >= 0.5) return 'onTrack';
  return 'behind';
}

// ---------- Grades ----------
export const letterFor = (pct: number, scale: GradeRow[]) => { const s = [...scale].sort((a, b) => b.min - a.min); return s.find((r) => pct + 1e-9 >= r.min) || s[s.length - 1]; };
export type GradeStatus = 'noData' | 'met' | 'onTrack' | 'stretch' | 'out' | 'missed';
export interface CourseGrade { graded: Work[]; doneW: number; earned: number; avg: number | null; left: number; needed: number | null; status: GradeStatus; letter: string; gpa: number | null; pending: number }
export function courseGrade(c: Course, work: Work[], scale: GradeRow[]): CourseGrade {
  const ws = work.filter((w) => w.courseId === c.id);
  const graded = ws.filter((w) => w.status === 'graded' && w.score != null && (w.weight ?? 0) > 0);
  const doneW = graded.reduce((a, w) => a + (w.weight || 0), 0);
  const earned = graded.reduce((a, w) => a + ((w.weight || 0) * (w.score as number)) / 100, 0);
  const avg = doneW > 0 ? (earned / doneW) * 100 : null;
  const left = Math.max(0, 100 - doneW);
  let needed: number | null = null; let status: GradeStatus = 'noData';
  if (avg != null) {
    if (left <= 0.0001) status = earned + 1e-9 >= c.target ? 'met' : 'missed';
    else {
      needed = ((c.target - earned) / left) * 100;
      status = needed <= 0 ? 'met' : needed <= avg ? 'onTrack' : needed <= 100 ? 'stretch' : 'out';
    }
  }
  const L = avg != null ? letterFor(avg, scale) : null;
  const pending = ws.filter((w) => w.status !== 'graded' && (w.weight ?? 0) > 0).length;
  return { graded, doneW, earned, avg, left, needed, status, letter: L ? L.letter : '–', gpa: L ? L.gpa : null, pending };
}
export function overallGpa(data: Data) {
  let cr = 0, pts = 0, sum = 0, n = 0;
  for (const c of data.courses) { const g = courseGrade(c, data.work, data.settings.gradeScale); if (g.gpa != null && g.avg != null) { cr += c.credits; pts += c.credits * g.gpa; sum += g.avg; n++; } }
  return { gpa: cr ? pts / cr : null, avg: n ? sum / n : null, n };
}

// ---------- Focus ----------
export function minutesByDate(f: Data['focus']) { const m: Record<string, number> = {}; for (const x of f) m[x.date] = (m[x.date] || 0) + x.minutes; return m; }
export function streak(f: Data['focus'], today = todayIso()) {
  const m = minutesByDate(f); let d = today; let n = 0;
  if (!m[d]) d = addDays(d, -1);
  while (m[d]) { n++; d = addDays(d, -1); }
  let best = 0, run = 0; const dates = Object.keys(m).sort();
  for (let i = 0; i < dates.length; i++) { run = i > 0 && diffDays(dates[i], dates[i - 1]) === 1 ? run + 1 : 1; best = Math.max(best, run); }
  return { current: n, best };
}

// ---------- Calendar ----------
export interface DayItem { kind: 'work' | 'exam' | 'task'; id: string; title: string; courseId: string; done: boolean; extra?: string }
export function itemsByDate(d: Data) {
  const m: Record<string, DayItem[]> = {};
  const add = (date: string, it: DayItem) => { if (!date) return; (m[date] ||= []).push(it); };
  for (const w of d.work) add(w.due, { kind: 'work', id: w.id, title: w.title, courseId: w.courseId, done: w.status === 'graded' || w.status === 'submitted' });
  for (const e of d.exams) add(e.date, { kind: 'exam', id: e.id, title: e.title, courseId: e.courseId, done: diffDays(e.date, todayIso()) < 0, extra: e.time });
  for (const t of d.tasks) add(t.date, { kind: 'task', id: t.id, title: t.title, courseId: t.courseId, done: t.done });
  return m;
}
export const isCrunch = (items: DayItem[] | undefined) => !!items && items.filter((i) => !i.done).length >= 3;

export const statusOrder: Status[] = ['todo', 'doing', 'submitted', 'graded', 'hold'];
export function csvEscape(v: unknown) { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }
