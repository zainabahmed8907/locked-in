import { useMemo } from 'react';
import { useStore } from '../store';
import type { Page } from '../store';
import { alertOf, diffDays, isOpen, todayIso } from '../utils';

/** Red nav-pill counts. Rules live here only; App.tsx just renders what this returns. */
export function useNavBadges(): Partial<Record<Page, number>> {
  const tasks = useStore((s) => s.tasks);
  const exams = useStore((s) => s.exams);
  const work = useStore((s) => s.work);
  const settings = useStore((s) => s.settings);

  return useMemo(() => {
    const today = todayIso();
    const tasksN = tasks.filter((t) => !t.done && t.date && t.date <= today).length;
    const examsN = exams.filter((e) => { const d = diffDays(e.date, today); return d >= 0 && d <= 7; }).length;
    const workN = work.filter((w) => isOpen(w) && alertOf(w, settings, today) === 'overdue').length;
    return { tasks: tasksN, exams: examsN, work: workN };
  }, [tasks, exams, work, settings]);
}
