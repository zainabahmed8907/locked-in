import { useMemo } from 'react';
import { CheckCircle2, ClipboardList, Flame, GraduationCap, Plus, Sparkles } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import { rel } from '../lib/rel';
import { AlertPill } from '../components/pills';
import type { Course, Status, Task, Work } from '../types';
import { STATUSES } from '../types';
import {
  addDays, alertOf, courseGrade, diffDays, dayName, dow, fmt, hm, isCrunch, isOpen, itemsByDate, minutesByDate, overallGpa, PRI_RANK, streak, todayIso,
} from '../utils';
import { Banner, Bar, Button, Card, CardHead, Check2, CourseChip, Dot, Donut, PageHead, Pill, Ring, cx, hueOf, useCourse, type Tone } from '../components/ui';

const STATUS_COLOR: Record<Status, string> = { todo: '#94a3b8', doing: '#3b82f6', submitted: '#f59e0b', graded: '#22c55e', hold: '#a78bfa' };

export default function Dashboard() {
  const t = useT(); const lang = useLang();
  const store = useStore();
  const { courses, work, tasks, exams, focus, slots, settings } = store;
  const open = useUI((s) => s.open);
  const go = useUI((s) => s.go);
  const today = todayIso();

  const hour = new Date().getHours();
  const greetKey = hour < 12 ? 'greet.morning' : hour < 18 ? 'greet.afternoon' : 'greet.evening';
  const firstName = (settings.name || '').trim().split(/\s+/)[0] || t('student');

  const dueThisWeek = useMemo(() => work.filter((w) => isOpen(w) && w.due && diffDays(w.due, today) >= 0 && diffDays(w.due, today) <= 7), [work, today]);
  const overdue = useMemo(() => work.filter((w) => isOpen(w) && w.due && diffDays(w.due, today) < 0), [work, today]);
  const startNow = useMemo(() => work.filter((w) => alertOf(w, settings, today) === 'startNow'), [work, settings, today]);
  const upcomingExams = useMemo(() => [...exams].filter((e) => diffDays(e.date, today) >= 0).sort((a, b) => a.date.localeCompare(b.date)), [exams, today]);
  const nextExam = upcomingExams[0];
  const st = useMemo(() => streak(focus, today), [focus, today]);
  const byDate = useMemo(() => itemsByDate(store), [work, exams, tasks]);
  const heavyDates = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i)).filter((d) => isCrunch(byDate[d])), [byDate, today]);

  const byMinDate = useMemo(() => minutesByDate(focus), [focus]);
  const todayMin = byMinDate[today] || 0;

  const upNext = useMemo(() => [...work].filter((w) => isOpen(w) && w.due).sort((a, b) => {
    const aOver = diffDays(a.due, today) < 0 ? 0 : 1, bOver = diffDays(b.due, today) < 0 ? 0 : 1;
    if (aOver !== bOver) return aOver - bOver;
    if (a.due !== b.due) return a.due.localeCompare(b.due);
    return PRI_RANK[a.priority] - PRI_RANK[b.priority];
  }).slice(0, 7), [work, today]);

  const todayTasks = useMemo(() => tasks.filter((x) => x.date === today || (x.date && x.date < today && !x.done))
    .sort((a, b) => Number(a.done) - Number(b.done) || PRI_RANK[a.priority] - PRI_RANK[b.priority] || a.title.localeCompare(b.title)), [tasks, today]);
  const todayDone = todayTasks.filter((x) => x.done).length;

  const todayDow = dow(today);
  const todayClasses = useMemo(() => [...slots].filter((s) => s.day === todayDow).sort((a, b) => a.start.localeCompare(b.start)), [slots, todayDow]);

  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)), [today]);
  const last7Min = last7.map((d) => byMinDate[d] || 0);
  const last7Total = last7Min.reduce((a, b) => a + b, 0);
  const last7Max = Math.max(1, ...last7Min);

  const statusCounts = useMemo(() => { const m: Record<Status, number> = { todo: 0, doing: 0, submitted: 0, graded: 0, hold: 0 }; for (const w of work) m[w.status]++; return m; }, [work]);
  const statusTotal = work.length;

  const { gpa } = overallGpa(store);

  if (courses.length === 0) return <FirstRun />;

  return (
    <>
      <PageHead title={t('nav.dashboard')} sub={fmt(today, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />

      <Card className="relative mb-4 overflow-hidden bg-gradient-to-br from-accent to-accent-2 text-white">
        <div className="pointer-events-none absolute -right-10 -top-14 size-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-24 size-28 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="min-w-0 max-w-[480px]">
            <h1 className="text-[22px] font-bold">{t(greetKey, { name: firstName })}</h1>
            <p className="mt-1.5 text-[13.5px] text-white/85">
              {t('dash.heroDue', { n: dueThisWeek.length })}
              {nextExam && ` ${t('dash.heroNextExam', { title: nextExam.title, n: diffDays(nextExam.date, today) })}`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button className="!border-transparent !bg-white !text-accent hover:!brightness-110" onClick={() => go('focus')}><Sparkles size={15} />{t('dash.startFocus')}</Button>
              {!IS_READONLY && <Button className="!border-white/30 !bg-white/15 !text-white hover:!bg-white/25" onClick={() => open({ kind: 'work' })}><Plus size={15} />{t('addWork')}</Button>}
            </div>
          </div>
          <Ring pct={settings.dailyGoal ? Math.min(1, todayMin / settings.dailyGoal) : 0} size={92} stroke={8} color="#fff" trackColor="rgba(255,255,255,.25)">
            <div className="text-center leading-tight text-white">
              <div className="text-[14px] font-bold">{hm(todayMin)}</div>
              <div className="text-[10px] text-white/80">{t('dash.ofGoal', { goal: hm(settings.dailyGoal) })}</div>
            </div>
          </Ring>
        </div>
      </Card>

      <div className="mb-4 flex flex-col gap-2.5">
        {overdue.length > 0 && <Banner tone="danger" action={<Button size="sm" onClick={() => go('work')}>{t('dash.view')}</Button>}>{t('dash.overdueBanner', { n: overdue.length })}</Banner>}
        {startNow.length > 0 && <Banner tone="warn" action={<Button size="sm" onClick={() => go('work')}>{t('dash.view')}</Button>}>{t('dash.startNowBanner', { n: startNow.length })}</Banner>}
        {heavyDates.length > 0 && (
          <Banner tone="info" action={<Button size="sm" onClick={() => go('calendar')}>{t('dash.view')}</Button>}>
            {t('dash.heavyDays', { dates: heavyDates.slice(0, 3).map((d) => fmt(d, lang)).join(', ') + (heavyDates.length > 3 ? '…' : '') })}
          </Banner>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 desk:grid-cols-4">
        <StatCard icon={<ClipboardList size={18} />} tone="accent" value={String(dueThisWeek.length)} label={t('dash.dueThisWeek')} />
        <StatCard icon={<CheckCircle2 size={18} />} tone={overdue.length ? 'danger' : 'ok'} value={String(overdue.length)} label={t('dash.overdue')} />
        <StatCard icon={<GraduationCap size={18} />} tone="warn" value={nextExam ? t('dash.inDaysShort', { n: diffDays(nextExam.date, today) }) : '–'} label={t('dash.nextExam')} />
        <StatCard icon={<Flame size={18} />} tone="accent" value={String(st.current)} label={t('dash.studyStreak')} />
      </div>

      <div className="flex flex-col gap-4.5 xs:flex-row xs:items-start">
        <Card className="xs:min-w-0 xs:flex-1">
          <CardHead title={t('dash.upNext')}><button onClick={() => go('work')} className="text-[12px] font-semibold text-accent hover:underline">{t('dash.seeAll')}</button></CardHead>
          {upNext.length === 0 ? <p className="py-6 text-center text-[13px] text-muted">{t('dash.allClear')}</p> : (
            <div className="flex flex-col gap-1">
              {upNext.map((w) => <UpNextRow key={w.id} w={w} />)}
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4 xs:w-[330px] xs:shrink-0">
          <Card>
            <CardHead title={t('today')}>
              <div className="flex items-center gap-2"><span className="text-[12px] text-muted">{todayDone}/{todayTasks.length}</span>{!IS_READONLY && <Button size="sm" icon onClick={() => open({ kind: 'task', preset: { date: today } })} aria-label={t('addTask')}><Plus size={14} /></Button>}</div>
            </CardHead>
            {todayTasks.length === 0 ? <p className="py-4 text-center text-[13px] text-muted">{t('dash.allClear')}</p> : (
              <div className="flex flex-col gap-0.5">{todayTasks.map((tk) => <TodayTaskRow key={tk.id} task={tk} today={today} />)}</div>
            )}
          </Card>
          <Card>
            <CardHead title={t('dash.todayClasses')}><button onClick={() => go('timetable')} className="text-[12px] font-semibold text-accent hover:underline">{t('nav.timetable')}</button></CardHead>
            {todayClasses.length === 0 ? <p className="py-2 text-[13px] text-muted">{t('dash.noClasses')}</p> : (
              <div className="flex flex-col gap-2">{todayClasses.map((s) => <ClassRow key={s.id} slot={s} />)}</div>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-4.5 grid grid-cols-1 gap-4 xs:grid-cols-3">
        <Card>
          <CardHead title={t('dash.upcomingExams')}><button onClick={() => go('exams')} className="text-[12px] font-semibold text-accent hover:underline">{t('dash.seeAll')}</button></CardHead>
          {upcomingExams.length === 0 ? <p className="py-4 text-center text-[13px] text-muted">{t('dash.noExams')}</p> : (
            <div className="flex flex-col gap-3">{upcomingExams.slice(0, 4).map((e) => <ExamRow key={e.id} exam={e} today={today} />)}</div>
          )}
        </Card>

        <Card>
          <CardHead title={t('dash.focus7')}><span className="text-[12px] text-muted">{hm(last7Total)}</span></CardHead>
          <div className="flex h-24 items-end gap-2">
            {last7.map((d, i) => (
              <div key={d} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-muted">{last7Min[i] ? (last7Min[i] / 60).toFixed(1) : ''}</span>
                <div className="w-full rounded-t-md bg-gradient-to-t from-accent to-accent-2" style={{ height: Math.max(2, (last7Min[i] / last7Max) * 64) }} />
                <span className="text-[10px] text-muted">{dayName(dow(d), lang, 'short')}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead title={t('dash.courseworkMix')} />
          <div className="flex items-center gap-4">
            <Donut parts={STATUSES.map((s) => ({ v: statusCounts[s], color: STATUS_COLOR[s] }))} size={100} stroke={16}>
              <div className="text-center leading-tight"><div className="text-[15px] font-bold">{statusTotal}</div><div className="text-[9.5px] text-muted">{t('dash.items')}</div></div>
            </Donut>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {STATUSES.map((s) => (
                <div key={s} className="flex items-center gap-1.5 text-[11.5px]">
                  <i className="inline-block size-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[s] }} />
                  <span className="min-w-0 flex-1 truncate text-muted">{t('st.' + s)}</span>
                  <span className="font-semibold">{statusCounts[s]}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card className="mt-4.5">
        <CardHead title={t('dash.courseSnapshot')}>
          <div className="flex items-center gap-2.5">
            {gpa != null && <Pill tone="accent">{t('dash.gpaN', { n: gpa.toFixed(2) })}</Pill>}
            <button onClick={() => go('grades')} className="text-[12px] font-semibold text-accent hover:underline">{t('nav.grades')}</button>
          </div>
        </CardHead>
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 desk:grid-cols-3">
          {courses.map((c) => <CourseTile key={c.id} course={c} />)}
        </div>
      </Card>
    </>
  );
}

function FirstRun() {
  const t = useT();
  const open = useUI((s) => s.open);
  const go = useUI((s) => s.go);
  const steps: [string, string, () => void][] = [
    [t('dash.step1'), t('dash.step1text'), () => open({ kind: 'course' })],
    [t('dash.step2'), t('dash.step2text'), () => go('work')],
    [t('dash.step3'), t('dash.step3text'), () => go('focus')],
  ];
  return (
    <>
      <PageHead title={t('dash.welcomeTitle')} sub={t('dash.welcomeSub')} />
      <Card className="relative mb-4 overflow-hidden bg-gradient-to-br from-accent to-accent-2 text-white">
        <div className="pointer-events-none absolute -right-10 -top-14 size-44 rounded-full bg-white/10" />
        <div className="relative max-w-[460px]">
          <h2 className="text-[20px] font-bold">{t('dash.setupTitle')}</h2>
          <p className="mt-1.5 text-[13.5px] text-white/85">{t('dash.setupText')}</p>
          <Button className="mt-4 !border-transparent !bg-white !text-accent hover:!brightness-110" onClick={() => open({ kind: 'course' })}><Plus size={15} />{t('addCourse')}</Button>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3.5 xs:grid-cols-3">
        {steps.map(([title, text, action], i) => (
          <Card key={i} className="cursor-pointer transition hover:-translate-y-0.5 hover:shadow-pop" onClick={action}>
            <div className="mb-2 grid size-9 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-accent">{i + 1}</div>
            <h3 className="text-[14.5px] font-bold">{title}</h3>
            <p className="mt-1 text-[12.5px] text-muted">{text}</p>
          </Card>
        ))}
      </div>
    </>
  );
}

function StatCard({ icon, tone, value, label }: { icon: React.ReactNode; tone: Tone; value: string; label: string }) {
  const bg = { accent: 'bg-accent-soft text-accent', warn: 'bg-warn-soft text-warn', ok: 'bg-ok-soft text-ok', danger: 'bg-danger-soft text-danger', info: 'bg-info-soft text-info', neutral: 'bg-neutral-soft text-muted' }[tone];
  return (
    <Card className="flex items-center gap-3">
      <div className={cx('grid size-10 shrink-0 place-items-center rounded-2xl', bg)}>{icon}</div>
      <div className="min-w-0"><div className="truncate text-[16.5px] font-bold leading-tight">{value}</div><div className="truncate text-[11.5px] text-muted">{label}</div></div>
    </Card>
  );
}

function UpNextRow({ w }: { w: Work }) {
  const t = useT(); const lang = useLang();
  const open = useUI((s) => s.open);
  const settings = useStore((s) => s.settings);
  return (
    <div onClick={() => open({ kind: 'work', id: w.id })} className="flex cursor-pointer items-center gap-3 rounded-xl px-1.5 py-2 transition hover:bg-surface-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold">{w.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted"><CourseChip id={w.courseId} />{fmt(w.due, lang)} · {rel(w.due, t)}</div>
      </div>
      <AlertPill alert={alertOf(w, settings)} />
    </div>
  );
}

function TodayTaskRow({ task, today }: { task: Task; today: string }) {
  const upsert = useStore((s) => s.upsert);
  const open = useUI((s) => s.open);
  const t = useT();
  const late = !task.done && task.date && task.date < today;
  return (
    <div onClick={() => open({ kind: 'task', id: task.id })} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition hover:bg-surface-2">
      <Check2 on={task.done} onClick={() => upsert('tasks', { id: task.id, done: !task.done })} label={task.title} readOnly={IS_READONLY} />
      <span className={cx('min-w-0 flex-1 truncate text-[13px]', task.done && 'text-muted line-through')}>{task.title}</span>
      {late && <Pill tone="danger">{t('dash.late')}</Pill>}
    </div>
  );
}

function ClassRow({ slot }: { slot: { id: string; courseId: string; start: string; end: string } }) {
  const course = useCourse(slot.courseId); const h = hueOf(course);
  return (
    <div className="flex items-center gap-2.5 text-[12.5px]">
      <Dot hue={h} /><span className="min-w-0 flex-1 truncate font-medium">{course?.name}</span><span className="shrink-0 text-muted">{slot.start}–{slot.end}</span>
    </div>
  );
}

function ExamRow({ exam, today }: { exam: { id: string; courseId: string; title: string; date: string; topics: { done: boolean }[] }; today: string }) {
  const course = useCourse(exam.courseId); const h = hueOf(course);
  const open = useUI((s) => s.open);
  const days = diffDays(exam.date, today);
  const total = exam.topics.length, done = exam.topics.filter((x) => x.done).length;
  const pct = total ? done / total : 0;
  return (
    <div onClick={() => open({ kind: 'exam', id: exam.id })} className="flex cursor-pointer items-center gap-2.5">
      <div style={{ background: `hsl(${h} 70% 55%)` }} className="grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-bold text-white">{days}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-semibold">{exam.title}</div>
        <Bar pct={pct} />
      </div>
    </div>
  );
}

function CourseTile({ course: c }: { course: Course }) {
  const t = useT();
  const work = useStore((s) => s.work);
  const focus = useStore((s) => s.focus);
  const scale = useStore((s) => s.settings.gradeScale);
  const open = useUI((s) => s.open);
  const h = hueOf(c);
  const g = courseGrade(c, work, scale);
  const minutes = focus.filter((f) => f.courseId === c.id).reduce((a, f) => a + f.minutes, 0);
  return (
    <button type="button" onClick={() => open({ kind: 'course', id: c.id })} className="flex items-center gap-3 rounded-xl border border-line p-2.5 text-left transition hover:border-accent/40 hover:bg-surface-2">
      <Ring pct={g.avg != null ? g.avg / 100 : 0} size={46} stroke={5} color={`hsl(${h} 70% 55%)`}><b className="text-[12px]">{g.letter}</b></Ring>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold">{c.name}</div>
        <div className="truncate text-[11px] text-muted">{t('dash.courseTileMeta', { pct: g.avg != null ? g.avg.toFixed(1) : '–', time: hm(minutes) })}</div>
      </div>
    </button>
  );
}
