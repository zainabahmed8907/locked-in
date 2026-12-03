import { useState } from 'react';
import { ChevronRight, GraduationCap, SlidersHorizontal, Target } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useT } from '../i18n';
import type { Course } from '../types';
import { clamp, courseGrade, letterFor, num, overallGpa } from '../utils';
import { GradePill } from '../components/pills';
import { Button, Card, Dot, Empty, Input, PageHead, Pill, Ring, StackBar, cx, hueOf } from '../components/ui';

export default function Grades() {
  const t = useT();
  const courses = useStore((s) => s.courses);
  const open = useUI((s) => s.open);
  const store = useStore();
  const { gpa, avg } = overallGpa(store);
  const onTrackN = courses.filter((c) => { const g = courseGrade(c, store.work, store.settings.gradeScale); return g.status === 'met' || g.status === 'onTrack'; }).length;

  return (
    <>
      <PageHead title={t('nav.grades')} sub={t('grades.subtitle')}>
        {!IS_READONLY && <Button className="no-print" onClick={() => useUI.getState().setSettings(true)}><SlidersHorizontal size={15} />{t('settings.gradeScale')}</Button>}
      </PageHead>

      {courses.length === 0 ? (
        <Card><Empty icon={<GraduationCap size={28} />} title={t('grades.emptyTitle')} text={t('grades.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'course' })}>{t('addCourse')}</Button>} /></Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-4 xs:grid-cols-3">
            <StatCard icon={<GraduationCap size={20} />} tone="accent" value={gpa != null ? gpa.toFixed(2) : '–'} label={t('grades.gpaLabel')} />
            <StatCard icon={<Target size={20} />} tone="info" value={avg != null ? `${avg.toFixed(1)}%` : '–'} label={t('grades.avgLabel')} />
            <StatCard icon={<GraduationCap size={20} />} tone="ok" value={`${onTrackN}/${courses.length}`} label={t('grades.onTrackLabel')} />
          </div>

          <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
            {courses.map((c) => <GradeCard key={c.id} course={c} />)}
          </div>

          <p className="mt-4 px-1 text-[12px] text-muted">{t('grades.weightsHelp')}</p>
        </>
      )}
    </>
  );
}

function StatCard({ icon, tone, value, label }: { icon: React.ReactNode; tone: 'accent' | 'info' | 'ok'; value: string; label: string }) {
  const bg = { accent: 'bg-accent-soft text-accent', info: 'bg-info-soft text-info', ok: 'bg-ok-soft text-ok' }[tone];
  return (
    <Card className="flex items-center gap-3.5">
      <div className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', bg)}>{icon}</div>
      <div><div className="text-[19px] font-bold leading-tight">{value}</div><div className="text-[12px] text-muted">{label}</div></div>
    </Card>
  );
}

function GradeCard({ course: c }: { course: Course }) {
  const t = useT();
  const work = useStore((s) => s.work);
  const scale = useStore((s) => s.settings.gradeScale);
  const upsert = useStore((s) => s.upsert);
  const [showGraded, setShowGraded] = useState(false);
  const [whatIf, setWhatIf] = useState(() => { const g = courseGrade(c, work, scale); return Math.round(g.avg ?? c.target); });

  const g = courseGrade(c, work, scale);
  const h = hueOf(c);
  const lost = g.doneW - g.earned;
  const showNeeded = g.needed != null && g.status !== 'met' && g.status !== 'missed';
  const projected = g.earned + (g.left * whatIf) / 100;
  const projLetter = letterFor(projected, scale).letter;

  return (
    <Card>
      <div className="flex items-start gap-3.5">
        <Ring pct={g.avg != null ? g.avg / 100 : 0} size={78} stroke={8} color={`hsl(${h} 70% 55%)`}>
          <div className="text-center leading-none">
            <div className="text-[18px] font-extrabold">{g.letter}</div>
            <div className="mt-0.5 text-[10.5px] text-muted">{g.avg != null ? `${g.avg.toFixed(1)}%` : '—'}</div>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5"><Dot hue={h} /><h3 className="truncate text-[15px] font-bold">{c.name}</h3></div>
          <div className="mt-0.5 text-[12px] text-muted">{t('grades.courseMeta', { credits: c.credits, graded: g.graded.length, pending: g.pending })}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <GradePill status={g.status} />
            {showNeeded && <span className="text-[12px] text-muted">{t('grades.needAvg', { n: g.needed!.toFixed(1) })}</span>}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <label className="block text-[10.5px] font-semibold text-muted">{t('grades.targetLabel')}</label>
          <div className="mt-1 flex items-center gap-1">
            {IS_READONLY ? <span className="w-16 text-center text-[13px] font-semibold">{c.target}%</span> : (
              <>
                <Input sm type="number" min={0} max={100} value={c.target} onChange={(e) => upsert('courses', { id: c.id, target: clamp(num(e.target.value, c.target), 0, 100) })} className="w-16 text-center" />
                <span className="text-[12px] text-muted">%</span>
              </>
            )}
          </div>
        </div>
      </div>

      <StackBar className="mt-3.5" segments={[
        { pct: g.earned, className: 'bg-ok' },
        { pct: lost, className: 'bg-danger/40' },
        { pct: g.left, style: { backgroundImage: 'repeating-linear-gradient(45deg, var(--line) 0 3px, transparent 3px 7px)' } },
      ]} />
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
        <span className="flex items-center gap-1.5"><i className="inline-block size-2 rounded-full bg-ok" />{t('grades.earnedN', { n: g.earned.toFixed(1) })}</span>
        <span className="flex items-center gap-1.5"><i className="inline-block size-2 rounded-full bg-danger/50" />{t('grades.lostN', { n: lost.toFixed(1) })}</span>
        <span className="flex items-center gap-1.5"><i className="inline-block size-2 rounded-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(45deg, var(--muted) 0 2px, transparent 2px 4px)' }} />{t('grades.remainingN', { n: g.left.toFixed(1) })}</span>
        <span className="ml-auto flex items-center gap-1.5"><Target size={12} />{t('grades.goalN', { n: c.target })}</span>
      </div>

      {g.left > 0 && (
        <div className="mt-3 rounded-xl bg-surface-2 p-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="shrink-0 text-[12.5px] font-semibold">{t('grades.whatIf')}</span>
            <input type="range" min={0} max={100} value={whatIf} onChange={(e) => setWhatIf(Number(e.target.value))} className="h-1.5 flex-1 accent-accent" />
            <span className="shrink-0 text-[12px] text-muted">{t('grades.ifScore', { x: whatIf, n: g.left.toFixed(0) })}</span>
          </div>
          <Pill tone={projected >= c.target ? 'ok' : 'warn'} className="mt-2.5">{t('grades.finalWould', { y: projected.toFixed(1), letter: projLetter })}</Pill>
        </div>
      )}

      {g.graded.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setShowGraded((v) => !v)} className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
            <ChevronRight size={14} className={cx('transition', showGraded && 'rotate-90')} />{t('grades.gradedItems')}
          </button>
          {showGraded && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="text-left text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    <th className="py-1">{t('work.colTitle')}</th>
                    <th className="py-1 text-center">{t('work.colWeight')}</th>
                    <th className="py-1 text-center">{t('work.colScore')}</th>
                    <th className="py-1 text-right">{t('grades.points')}</th>
                  </tr>
                </thead>
                <tbody>
                  {g.graded.map((w) => (
                    <tr key={w.id} className="border-t border-line">
                      <td className="py-1.5">{w.title}</td>
                      <td className="py-1.5 text-center text-muted">{w.weight}%</td>
                      <td className="py-1.5 text-center text-muted">{w.score}%</td>
                      <td className="py-1.5 text-right font-medium">{(((w.weight || 0) * (w.score || 0)) / 100).toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
