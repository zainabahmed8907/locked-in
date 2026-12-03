export type Lang = 'en' | 'fr' | 'es' | 'de';
export type Mode = 'light' | 'dark' | 'auto';
export type Status = 'todo' | 'doing' | 'submitted' | 'graded' | 'hold';
export type Priority = 'low' | 'normal' | 'high';
export const WORK_TYPES = ['assignment', 'essay', 'project', 'quiz', 'lab', 'presentation', 'reading', 'homework', 'exam', 'discussion', 'other'] as const;
export type WorkType = (typeof WORK_TYPES)[number];
export const STATUSES: Status[] = ['todo', 'doing', 'submitted', 'graded', 'hold'];
export const PRIORITIES: Priority[] = ['low', 'normal', 'high'];
export const SLOT_KINDS = ['lecture', 'lab', 'tutorial', 'seminar', 'other'] as const;
export type SlotKind = (typeof SLOT_KINDS)[number];

export interface Course { id: string; name: string; code: string; credits: number; hue: number; instructor: string; room: string; target: number }
export interface Work { id: string; courseId: string; title: string; type: WorkType; due: string; status: Status; priority: Priority; estH: number; weight: number | null; score: number | null; notes: string }
export interface Task { id: string; title: string; date: string; courseId: string; priority: Priority; done: boolean }
export interface Topic { id: string; text: string; done: boolean }
export interface Exam { id: string; courseId: string; title: string; date: string; time: string; venue: string; topics: Topic[]; plannedH: number; confidence: number | null; notes: string; result: number | null }
export interface Focus { id: string; date: string; courseId: string; examId: string; minutes: number; note: string; rating: number | null }
export interface Slot { id: string; courseId: string; day: number; start: string; end: string; room: string; kind: SlotKind }
export interface GradeRow { letter: string; min: number; gpa: number }
export interface Settings {
  name: string; term: string; lang: Lang; mode: Mode; theme: string;
  maxHours: number; dailyGoal: number; weeklyGoal: number; sound: boolean;
  focusMin: number; shortMin: number; longMin: number; gradeScale: GradeRow[]; showWeekend: boolean;
}
export type TimerMode = 'focus' | 'short' | 'long' | 'stopwatch';
export interface Timer { mode: TimerMode; minutes: number; startedAt: number | null; accMs: number; courseId: string; examId: string; note: string }
export interface Data {
  v: 1; courses: Course[]; work: Work[]; tasks: Task[]; exams: Exam[]; focus: Focus[]; slots: Slot[]; settings: Settings; timer: Timer; welcomed: boolean;
}
