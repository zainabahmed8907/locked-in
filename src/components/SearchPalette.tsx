import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarDays, CheckSquare, ClipboardList, Clock, GraduationCap, LayoutDashboard, Search, Target, Timer as TimerIcon } from 'lucide-react';
import { useT, useLang } from '../i18n';
import { useStore, useUI, PAGES, type Page } from '../store';
import { fmt, isOpen } from '../utils';
import { CourseChip, Kbd, cx } from './ui';

const PAGE_ICON: Record<Exclude<Page, 'kit'>, any> = { dashboard: LayoutDashboard, courses: BookOpen, work: ClipboardList, tasks: CheckSquare, calendar: CalendarDays, timetable: Clock, exams: GraduationCap, focus: TimerIcon, grades: Target };

interface ResultRow { group: string; icon: ReactNode; title: string; subtitle?: string; courseId?: string; onActivate: () => void }

export function SearchPalette() {
  const t = useT(); const lang = useLang();
  const setSearch = useUI((s) => s.setSearch);
  const go = useUI((s) => s.go);
  const open = useUI((s) => s.open);
  const { courses, work, tasks, exams, focus, slots } = useStore();
  const ref = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);

  useEffect(() => { ref.current?.focus(); const h = (e: KeyboardEvent) => e.key === 'Escape' && setSearch(false); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [setSearch]);

  const courseOf = (id: string) => courses.find((c) => c.id === id);
  const q = query.trim().toLowerCase();
  const limit = q ? 6 : 4;
  const match = (...fields: (string | undefined | null)[]) => !q || fields.some((f) => f && f.toLowerCase().includes(q));

  const flat = useMemo(() => {
    const rows: ResultRow[] = [];

    if (q) {
      for (const p of PAGES) {
        const label = t('nav.' + p);
        if (label.toLowerCase().includes(q)) { const Ic = PAGE_ICON[p as Exclude<Page, 'kit'>]; rows.push({ group: t('search.pages'), icon: <Ic size={16} />, title: label, onActivate: () => go(p) }); }
      }
    }

    courses.filter((c) => match(c.name, c.code, c.instructor)).slice(0, limit).forEach((c) => {
      rows.push({ group: t('nav.courses'), icon: <BookOpen size={16} />, title: c.name, subtitle: c.instructor, onActivate: () => { go('courses'); open({ kind: 'course', id: c.id }); } });
    });

    [...work].sort((a, b) => { const ao = isOpen(a) ? 0 : 1, bo = isOpen(b) ? 0 : 1; return ao !== bo ? ao - bo : (a.due || '9999').localeCompare(b.due || '9999'); })
      .filter((w) => match(w.title, w.notes, t('ty.' + w.type), courseOf(w.courseId)?.name, courseOf(w.courseId)?.code)).slice(0, limit)
      .forEach((w) => rows.push({ group: t('nav.work'), icon: <ClipboardList size={16} />, title: w.title, subtitle: w.due ? fmt(w.due, lang) : undefined, courseId: w.courseId, onActivate: () => { go('work'); open({ kind: 'work', id: w.id }); } }));

    [...tasks].sort((a, b) => { const ao = a.done ? 1 : 0, bo = b.done ? 1 : 0; return ao !== bo ? ao - bo : (a.date || '9999').localeCompare(b.date || '9999'); })
      .filter((tk) => match(tk.title, courseOf(tk.courseId)?.name, courseOf(tk.courseId)?.code)).slice(0, limit)
      .forEach((tk) => rows.push({ group: t('nav.tasks'), icon: <CheckSquare size={16} />, title: tk.title, subtitle: tk.date ? fmt(tk.date, lang) : undefined, courseId: tk.courseId, onActivate: () => { go('tasks'); open({ kind: 'task', id: tk.id }); } }));

    [...exams].sort((a, b) => a.date.localeCompare(b.date))
      .filter((e) => match(e.title, courseOf(e.courseId)?.name, courseOf(e.courseId)?.code, ...e.topics.map((tp) => tp.text))).slice(0, limit)
      .forEach((e) => rows.push({ group: t('nav.exams'), icon: <GraduationCap size={16} />, title: e.title, subtitle: fmt(e.date, lang), courseId: e.courseId, onActivate: () => { go('exams'); open({ kind: 'exam', id: e.id }); } }));

    if (q) {
      focus.filter((f) => match(f.note, courseOf(f.courseId)?.name, courseOf(f.courseId)?.code)).slice(0, 6)
        .forEach((f) => rows.push({ group: t('nav.focus'), icon: <TimerIcon size={16} />, title: f.note || courseOf(f.courseId)?.name || t('nav.focus'), subtitle: fmt(f.date, lang), courseId: f.courseId, onActivate: () => { go('focus'); open({ kind: 'focus', id: f.id }); } }));

      slots.filter((s) => match(courseOf(s.courseId)?.name, s.room)).slice(0, 6)
        .forEach((s) => rows.push({ group: t('nav.timetable'), icon: <Clock size={16} />, title: courseOf(s.courseId)?.name || t('nav.timetable'), subtitle: `${s.room} · ${s.start}–${s.end}`, courseId: s.courseId, onActivate: () => { go('timetable'); open({ kind: 'slot', id: s.id }); } }));
    }

    return rows;
  }, [q, courses, work, tasks, exams, focus, slots, lang]);

  useEffect(() => { setHighlight(0); }, [q]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(flat.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); flat[highlight]?.onActivate(); }
  };

  return (
    <div className="fixed inset-0 z-[60] grid animate-fade place-items-start justify-center bg-[rgba(15,12,40,.5)] p-5 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setSearch(false)}>
      <div className="mt-[12vh] w-[min(640px,100%)] animate-pop overflow-hidden rounded-[22px] border border-line bg-surface shadow-pop">
        <div className="flex items-center border-b border-line pr-4">
          <Search size={20} className="ml-5 text-muted" />
          <input ref={ref} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} placeholder={t('searchPlaceholder')} className="w-full bg-transparent p-5 text-base outline-none" />
          <Kbd>Esc</Kbd>
        </div>

        {flat.length === 0 ? (
          <div className="p-8 text-center text-[13.5px] text-muted">{q ? t('search.empty', { q: query.trim() }) : t('search.hint')}</div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto py-2">
            {flat.map((r, i) => (
              <div key={i}>
                {(i === 0 || flat[i - 1].group !== r.group) && <div className="px-5 pb-1.5 pt-3 text-[10.5px] font-semibold uppercase tracking-wide text-muted first:pt-1.5">{r.group}</div>}
                <button
                  type="button"
                  ref={i === highlight ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={r.onActivate}
                  className={cx('flex w-full items-center gap-3 px-5 py-2.5 text-left transition', i === highlight && 'bg-accent-soft')}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted">{r.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{r.title}</span>
                    {r.subtitle && <span className="block truncate text-[11.5px] text-muted">{r.subtitle}</span>}
                  </span>
                  {r.courseId && <CourseChip id={r.courseId} />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
