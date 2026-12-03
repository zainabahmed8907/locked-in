import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, ChevronLeft, ChevronRight, ClipboardList, Flame, GraduationCap } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import type { DayItem } from '../utils';
import { addDays, fmt, iso, isCrunch, itemsByDate, monthName, dayName, parse, todayIso, weekStart } from '../utils';
import { Button, Card, Check2, CourseChip, CourseSelect, Dot, Empty, PageHead, Pill, cx, hueOf, useCourse } from '../components/ui';

const pad2 = (n: number) => String(n).padStart(2, '0');
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export default function Calendar() {
  const t = useT(); const lang = useLang();
  const store = useStore();
  const open = useUI((s) => s.open);
  const [courseFilter, setCourseFilter] = useState('');
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selected, setSelected] = useState(todayIso());

  useEffect(() => {
    const curMonth = `${cursor.y}-${pad2(cursor.m + 1)}`;
    if (selected.slice(0, 7) !== curMonth) setSelected(iso(new Date(cursor.y, cursor.m, 1)));
  }, [cursor]);

  const byDate = useMemo(() => itemsByDate(store), [store.work, store.exams, store.tasks]);
  const filteredByDate = useMemo(() => {
    if (!courseFilter) return byDate;
    const m: Record<string, DayItem[]> = {};
    for (const [d, items] of Object.entries(byDate)) { const f = items.filter((i) => i.courseId === courseFilter); if (f.length) m[d] = f; }
    return m;
  }, [byDate, courseFilter]);

  const firstIso = iso(new Date(cursor.y, cursor.m, 1));
  const gridStart = weekStart(firstIso);
  const nextMonthFirst = iso(new Date(cursor.y, cursor.m + 1, 1));
  const days = useMemo(() => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)), [gridStart]);
  const hideLastRow = days[35] >= nextMonthFirst;
  const visibleDays = hideLastRow ? days.slice(0, 35) : days;
  const curMonthKey = `${cursor.y}-${pad2(cursor.m + 1)}`;
  const crunchN = visibleDays.filter((d) => d.startsWith(curMonthKey) && isCrunch(filteredByDate[d])).length;

  const prevMonth = () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }));
  const nextMonth = () => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));
  const goToday = () => { const d = new Date(); setCursor({ y: d.getFullYear(), m: d.getMonth() }); setSelected(todayIso()); };

  const dayItems = filteredByDate[selected] || [];
  const sortedDayItems = useMemo(() => [...dayItems].sort((a, b) => Number(a.done) - Number(b.done)), [dayItems]);

  return (
    <>
      <PageHead title={t('nav.calendar')} sub={t('calendar.subtitle')}>
        <div className="no-print flex flex-wrap items-center gap-2.5">
          <div className="w-[170px] shrink-0"><CourseSelect value={courseFilter} onChange={setCourseFilter} none={t('work.allCourses')} /></div>
          <Button icon onClick={prevMonth} aria-label={t('calendar.prevMonth')}><ChevronLeft size={17} /></Button>
          <Button onClick={goToday}>{t('today')}</Button>
          <Button icon onClick={nextMonth} aria-label={t('calendar.nextMonth')}><ChevronRight size={17} /></Button>
        </div>
      </PageHead>

      <div className="flex flex-col gap-4.5 xs:flex-row xs:items-start">
        <Card className="min-w-0 xs:flex-1">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="text-[17px] font-bold">{cap(monthName(cursor.y, cursor.m, lang))}</h2>
            {crunchN > 0 && <Pill tone="danger"><Flame size={11} />{t('calendar.crunchN', { n: crunchN })}</Pill>}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-semibold uppercase tracking-wide text-muted">
            {Array.from({ length: 7 }, (_, i) => <div key={i} className="py-1">{dayName(i, lang, 'short')}</div>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {visibleDays.map((date) => (
              <DayCell key={date} date={date} inMonth={date.startsWith(curMonthKey)} selected={date === selected} items={filteredByDate[date] || []} onSelect={() => setSelected(date)} />
            ))}
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-4 text-[11.5px] text-muted">
            <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('kind.exam')}</span>
            <span className="flex items-center gap-1.5"><Flame size={13} className="text-danger" />{t('calendar.legendCrunch')}</span>
          </div>
        </Card>

        <Card className="xs:sticky xs:top-6 xs:w-[320px] xs:shrink-0">
          <h3 className="text-[16px] font-bold capitalize">{fmt(selected, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          {!IS_READONLY && (
            <div className="no-print mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => open({ kind: 'work', preset: { due: selected } })}><ClipboardList size={14} />{t('addWork')}</Button>
              <Button size="sm" onClick={() => open({ kind: 'task', preset: { date: selected } })}><CheckSquare size={14} />{t('addTask')}</Button>
              <Button size="sm" onClick={() => open({ kind: 'exam', preset: { date: selected } })}><GraduationCap size={14} />{t('addExam')}</Button>
            </div>
          )}

          {sortedDayItems.length === 0 ? (
            <p className="mt-5 text-[13px] text-muted">{t('calendar.noItems')}</p>
          ) : (
            <div className="mt-3.5 flex flex-col gap-1">
              {sortedDayItems.map((it) => <DayPanelItem key={it.kind + it.id} item={it} />)}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function DayCell({ date, inMonth, selected, items, onSelect }: { date: string; inMonth: boolean; selected: boolean; items: DayItem[]; onSelect: () => void }) {
  const crunch = isCrunch(items);
  const isToday = date === todayIso();
  const visible = items.slice(0, 3);
  const overflow = items.length - 3;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cx(
        'flex min-h-[62px] flex-col gap-1 rounded-xl border p-1.5 text-left transition desk:min-h-[110px]',
        !inMonth && 'opacity-40',
        selected ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-accent/40',
        crunch && 'border-danger/40 bg-danger-soft',
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cx('grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold', isToday ? 'bg-accent text-white' : 'text-ink')}>{parse(date).getDate()}</span>
        {crunch && <Flame size={12} className="shrink-0 text-danger" />}
      </div>
      <div className="hidden flex-col gap-1 xs:flex">
        {visible.map((it) => <DayChip key={it.kind + it.id} item={it} />)}
        {overflow > 0 && <span className="text-[10px] text-muted">+{overflow}</span>}
      </div>
      <div className="flex flex-wrap gap-1 xs:hidden">
        {visible.map((it) => <DayDot key={it.kind + it.id} item={it} />)}
        {overflow > 0 && <span className="text-[9px] text-muted">+{overflow}</span>}
      </div>
    </button>
  );
}

function DayChip({ item }: { item: DayItem }) {
  const course = useCourse(item.courseId); const h = hueOf(course);
  const exam = item.kind === 'exam';
  return (
    <div
      className={cx(
        'truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
        exam ? 'bg-[hsl(var(--h)_55%_48%)] text-white' : 'border-l-[3px] border-[hsl(var(--h)_60%_50%)] bg-[hsl(var(--h)_90%_93%)] text-[hsl(var(--h)_50%_28%)] dark:bg-[hsl(var(--h)_35%_22%)] dark:text-[hsl(var(--h)_82%_80%)]',
        item.done && 'opacity-50 line-through',
      )}
      style={{ ['--h' as any]: h }}
    >{item.title}</div>
  );
}

function DayDot({ item }: { item: DayItem }) {
  const course = useCourse(item.courseId);
  return <Dot hue={hueOf(course)} className={item.done ? 'opacity-40' : undefined} />;
}

const KIND_ICON: Record<DayItem['kind'], any> = { work: ClipboardList, exam: GraduationCap, task: null };

function DayPanelItem({ item }: { item: DayItem }) {
  const t = useT();
  const upsert = useStore((s) => s.upsert);
  const open = useUI((s) => s.open);
  const course = useCourse(item.courseId); const h = hueOf(course);
  const Icon = KIND_ICON[item.kind];
  return (
    <div onClick={() => open({ kind: item.kind, id: item.id })} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 transition hover:bg-surface-2">
      {item.kind === 'task' ? (
        <Check2 on={item.done} onClick={() => upsert('tasks', { id: item.id, done: !item.done })} label={item.title} readOnly={IS_READONLY} />
      ) : (
        <div style={{ background: `hsl(${h} 70% 55%)` }} className="grid size-9 shrink-0 place-items-center rounded-xl text-white">{Icon && <Icon size={16} />}</div>
      )}
      <div className="min-w-0 flex-1">
        <div className={cx('truncate text-[13px] font-semibold', item.done && 'text-muted line-through')}>{item.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
          {item.courseId && <CourseChip id={item.courseId} />}
          <span>{t('kind.' + item.kind)}</span>
          {item.extra && <span>· {item.extra}</span>}
        </div>
      </div>
    </div>
  );
}
