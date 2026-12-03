import { useEffect, useMemo, useState } from 'react';
import { AlarmClock, BookOpen, ChevronLeft, ChevronRight, Coffee, Flame, Pencil, Play, Plus, RotateCcw, Timer as TimerIcon } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import type { TimerMode } from '../types';
import { addDays, fmt, hm, minutesByDate, num, streak, todayIso, weekStart } from '../utils';
import { elapsedMs, finish, pause, reset, start, totalMs } from '../timer';
import { Bar, Button, Card, CardHead, CourseChip, CourseSelect, Empty, ExamSelect, Input, PageHead, Ring, Seg, Stars, cx, hueOf } from '../components/ui';

const PRESETS: Record<string, number[]> = { focus: [15, 25, 45, 50, 90], short: [5, 10], long: [15, 20, 30] };

export function Timer() {
  const t = useT();
  const timer = useStore((s) => s.timer);
  const settings = useStore((s) => s.settings);
  const setTimer = useStore((s) => s.setTimer);
  const [, force] = useState(0);

  useEffect(() => {
    if (!timer.startedAt) return;
    const i = setInterval(() => force((x) => x + 1), 250);
    return () => clearInterval(i);
  }, [timer.startedAt]);

  const running = !!timer.startedAt;
  const idle = !running && timer.accMs === 0;
  const total = totalMs(timer);
  const elapsed = elapsedMs(timer);
  const ms = timer.mode === 'stopwatch' ? elapsed : Math.max(0, total - elapsed);
  const sec = Math.floor(ms / 1000);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  const pct = timer.mode === 'stopwatch' ? 1 : total ? Math.max(0, total - elapsed) / total : 0;
  const status = running ? t('focus.inProgress') : idle ? t('focus.ready') : t('focus.paused');

  const switchMode = (mode: TimerMode) => {
    const minutes = mode === 'focus' ? settings.focusMin : mode === 'short' ? settings.shortMin : mode === 'long' ? settings.longMin : 0;
    setTimer({ mode, minutes, startedAt: null, accMs: 0 });
  };

  return (
    <Card className="flex flex-col items-center gap-5">
      <Seg<TimerMode> value={timer.mode} onChange={switchMode} items={[
        ['focus', <span key="f" className="flex items-center gap-1.5"><AlarmClock size={15} />{t('tm.focus')}</span>],
        ['short', <span key="s" className="flex items-center gap-1.5"><Coffee size={15} />{t('tm.short')}</span>],
        ['long', <span key="l" className="flex items-center gap-1.5"><BookOpen size={15} />{t('tm.long')}</span>],
        ['stopwatch', <span key="w" className="flex items-center gap-1.5"><TimerIcon size={15} />{t('tm.stopwatch')}</span>],
      ]} />

      <Ring pct={pct} size={248} stroke={14}>
        <div className="text-center">
          <div className="font-mono text-[42px] font-extrabold leading-none tabular-nums">{mm}:{ss}</div>
          <div className="mt-1.5 text-[12.5px] text-muted">{status}</div>
        </div>
      </Ring>

      {idle && timer.mode !== 'stopwatch' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {PRESETS[timer.mode].map((n) => (
            <button key={n} type="button" onClick={() => setTimer({ minutes: n })} className={cx('rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition', timer.minutes === n ? 'border-transparent bg-accent text-white' : 'border-line text-ink hover:border-accent/40')}>{n}'</button>
          ))}
          <Input sm type="number" min={1} value={timer.minutes} onChange={(e) => setTimer({ minutes: Math.max(1, num(e.target.value, timer.minutes)) })} className="w-16 rounded-xl text-center" />
        </div>
      )}

      {idle ? (
        <Button variant="primary" size="lg" className="px-10" onClick={start}><Play size={18} />{t('focus.start')}</Button>
      ) : (
        <div className="flex items-center gap-2.5">
          <Button variant="primary" size="lg" onClick={running ? pause : start}>{running ? t('focus.pause') : t('focus.resume')}</Button>
          <Button onClick={finish}>{t('focus.finishLog')}</Button>
          <Button icon onClick={reset} aria-label={t('focus.resetTimer')}><RotateCcw size={17} /></Button>
        </div>
      )}

      {(timer.mode === 'focus' || timer.mode === 'stopwatch') && (
        <div className="grid w-full gap-2.5 xs:grid-cols-2">
          <CourseSelect value={timer.courseId} onChange={(v) => setTimer({ courseId: v, examId: '' })} none={t('none')} />
          <ExamSelect courseId={timer.courseId} value={timer.examId} onChange={(v) => setTimer({ examId: v })} none={t('none')} />
          <Input value={timer.note} onChange={(e) => setTimer({ note: e.target.value })} placeholder={t('focus.whatWorkedOn')} className="xs:col-span-2" />
        </div>
      )}
    </Card>
  );
}

const LEVEL_BG = ['bg-surface-2', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent'];
function levelOf(minutes: number, goal: number) {
  if (!minutes) return 0;
  const r = goal ? minutes / goal : 0;
  if (r < 0.25) return 1;
  if (r < 0.5) return 2;
  if (r < 1) return 3;
  return 4;
}

function Heatmap() {
  const t = useT(); const lang = useLang();
  const focus = useStore((s) => s.focus);
  const dailyGoal = useStore((s) => s.settings.dailyGoal);
  const today = todayIso();
  const byDate = useMemo(() => minutesByDate(focus), [focus]);
  const weeks = useMemo(() => {
    const monday = weekStart(today);
    return Array.from({ length: 17 }, (_, i) => { const wMonday = addDays(monday, -7 * (16 - i)); return Array.from({ length: 7 }, (_, d) => addDays(wMonday, d)); });
  }, [today]);
  const total = useMemo(() => {
    let sum = 0; for (const week of weeks) for (const date of week) if (date <= today) sum += byDate[date] || 0;
    return sum;
  }, [weeks, byDate, today]);

  return (
    <Card>
      <CardHead title={t('focus.consistency')}><span className="text-[12px] text-muted">{t('focus.totalN', { total: hm(total) })}</span></CardHead>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((date) => {
              const isFuture = date > today;
              const isToday = date === today;
              const minutes = byDate[date] || 0;
              const lvl = isFuture ? 0 : levelOf(minutes, dailyGoal);
              return (
                <div
                  key={date}
                  title={isFuture ? fmt(date, lang) : `${fmt(date, lang)}: ${hm(minutes)}`}
                  className={cx('size-3.5 rounded-[3px]', isFuture ? 'bg-surface-2 opacity-30' : LEVEL_BG[lvl], isToday && 'outline outline-2 outline-ink')}
                />
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}

function ByCourse() {
  const t = useT();
  const focus = useStore((s) => s.focus);
  const courses = useStore((s) => s.courses);
  const totals = useMemo(() => {
    const m: Record<string, number> = {};
    for (const f of focus) if (f.courseId) m[f.courseId] = (m[f.courseId] || 0) + f.minutes;
    return courses.map((c) => ({ c, minutes: m[c.id] || 0 })).filter((x) => x.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  }, [focus, courses]);
  if (!totals.length) return null;
  const max = totals[0].minutes;
  return (
    <Card>
      <CardHead title={t('focus.byCourse')} />
      <div className="flex flex-col gap-2.5">
        {totals.map(({ c, minutes }) => {
          const h = hueOf(c);
          return (
            <div key={c.id} className="flex items-center gap-2.5">
              <CourseChip id={c.id} />
              <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full" style={{ width: `${(minutes / max) * 100}%`, background: `hsl(${h} 70% 55%)` }} /></div>
              <span className="w-14 shrink-0 text-right text-[12px] text-muted">{hm(minutes)}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

const LOG_PAGE_SIZE = 15;

export default function Focus() {
  const t = useT(); const lang = useLang();
  const focus = useStore((s) => s.focus);
  const settings = useStore((s) => s.settings);
  const open = useUI((s) => s.open);
  const [logCourse, setLogCourse] = useState('');
  const [page, setPage] = useState(1);

  const today = todayIso();
  const byDate = useMemo(() => minutesByDate(focus), [focus]);
  const todayMin = byDate[today] || 0;
  const st = useMemo(() => streak(focus, today), [focus, today]);
  const weekMin = useMemo(() => {
    const monday = weekStart(today);
    let sum = 0; for (let d = 0; d < 7; d++) sum += byDate[addDays(monday, d)] || 0;
    return sum;
  }, [byDate, today]);

  const filtered = useMemo(() => (logCourse ? focus.filter((f) => f.courseId === logCourse) : focus), [focus, logCourse]);
  const sorted = useMemo(() => [...filtered].sort((a, b) => b.date.localeCompare(a.date)), [filtered]);
  useEffect(() => { setPage(1); }, [logCourse]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / LOG_PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const rows = sorted.slice((pageSafe - 1) * LOG_PAGE_SIZE, pageSafe * LOG_PAGE_SIZE);

  return (
    <>
      <PageHead title={t('nav.focus')} />
      <div className="flex flex-col gap-4.5 xs:flex-row xs:items-start">
        <div className="xs:w-[42%] xs:shrink-0"><Timer /></div>

        <div className='grid gap-2.5 grid-cols-1 content-start w-full'>
          <div className="grid w-full grid-cols-1 content-start gap-4 xs:grid-cols-3">
            <Card className="flex flex-col items-center gap-2 text-center">
              <Ring pct={settings.dailyGoal ? Math.min(1, todayMin / settings.dailyGoal) : 0} size={72} stroke={6}>
                <b className="text-[13px]">{settings.dailyGoal ? Math.round(Math.min(1, todayMin / settings.dailyGoal) * 100) : 0}%</b>
              </Ring>
              <div className="text-[17px] font-bold leading-none">{hm(todayMin)}</div>
              <div className="text-[12px] text-muted">{t('focus.todayGoal', { goal: hm(settings.dailyGoal) })}</div>
            </Card>
            <Card className="flex flex-col items-center gap-1.5 text-center">
              <Flame size={30} className="text-warn" />
              <div className="text-[26px] font-extrabold leading-none">{st.current}</div>
              <div className="text-[12px] text-muted">{t('focus.streakCaption', { n: st.best })}</div>
            </Card>
            <Card className="flex flex-col gap-2.5">
              <div className="text-[17px] font-bold leading-none">{hm(weekMin)}</div>
              <div className="text-[12px] text-muted">{t('focus.thisWeekGoal', { goal: `${settings.weeklyGoal}h` })}</div>
              <Bar pct={settings.weeklyGoal ? weekMin / 60 / settings.weeklyGoal : 0} />
            </Card>
          </div>



          <div className="flex flex-col gap-4">
            <Heatmap />
            <ByCourse />
          </div>

        </div>
      </div>

      <Card className="mt-4.5">
        <CardHead title={t('focus.sessionLog')}>
          <div className="flex items-center flex-wrap gap-2.5">
            <div className="w-[160px]"><CourseSelect sm value={logCourse} onChange={setLogCourse} none={t('work.allCourses')} /></div>
            {!IS_READONLY && <Button size="sm" variant="primary" onClick={() => open({ kind: 'focus' })}><Plus size={14} />{t('addSession')}</Button>}
          </div>
        </CardHead>

        {focus.length === 0 ? (
          <Empty icon={<TimerIcon size={28} />} title={t('focus.emptyTitle')} text={t('focus.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'focus' })}><Plus size={16} />{t('addSession')}</Button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                    <th className="px-2.5 py-2">{t('focus.colDate')}</th>
                    <th className="px-2.5 py-2">{t('work.courseLabel')}</th>
                    <th className="px-2.5 py-2">{t('focus.colNote')}</th>
                    <th className="px-2.5 py-2 text-center">{t('focus.colMinutes')}</th>
                    <th className="px-2.5 py-2">{t('focus.colRating')}</th>
                    {!IS_READONLY && <th className="w-8 px-2.5 py-2" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((f) => (
                    <tr key={f.id} onClick={() => open({ kind: 'focus', id: f.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-surface-2">
                      <td className="whitespace-nowrap px-2.5 py-2.5">{fmt(f.date, lang)}</td>
                      <td className="px-2.5 py-2.5">{f.courseId ? <CourseChip id={f.courseId} /> : <span className="text-muted">—</span>}</td>
                      <td className="max-w-[220px] truncate px-2.5 py-2.5 text-muted">{f.note || '—'}</td>
                      <td className="px-2.5 py-2.5 text-center font-medium">{hm(f.minutes)}</td>
                      <td className="px-2.5 py-2.5"><Stars value={f.rating} /></td>
                      {!IS_READONLY && <td className="px-2.5 py-2.5 text-muted"><Pencil size={14} /></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between gap-3 text-[12.5px] text-muted">
                <span>{t('work.pageInfo', { a: (pageSafe - 1) * LOG_PAGE_SIZE + 1, b: Math.min(pageSafe * LOG_PAGE_SIZE, sorted.length), n: sorted.length })}</span>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" icon disabled={pageSafe <= 1} onClick={() => setPage((p) => p - 1)} aria-label={t('work.prevPage')}><ChevronLeft size={16} /></Button>
                  <span className="px-1.5 font-medium text-ink">{t('work.pageOf', { a: pageSafe, b: totalPages })}</span>
                  <Button size="sm" variant="ghost" icon disabled={pageSafe >= totalPages} onClick={() => setPage((p) => p + 1)} aria-label={t('work.nextPage')}><ChevronRight size={16} /></Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  );
}
