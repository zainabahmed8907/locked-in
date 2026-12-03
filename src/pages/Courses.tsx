import { BookOpen, MapPin, Pencil, Plus, User } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useT } from '../i18n';
import type { Course } from '../types';
import { courseGrade, hm, isOpen } from '../utils';
import { Bar, Button, Card, Empty, PageHead, hueOf } from '../components/ui';

export default function Courses() {
  const t = useT();
  const courses = useStore((s) => s.courses);
  const open = useUI((s) => s.open);
  const totalCredits = courses.reduce((a, c) => a + c.credits, 0);
  const sub = courses.length ? t('courses.subtitle', { n: courses.length, c: totalCredits }) : t('courses.subtitleEmpty');

  return (
    <>
      <PageHead title={t('nav.courses')} sub={sub}>
        {!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'course' })}><Plus size={16} />{t('addCourse')}</Button>}
      </PageHead>
      {courses.length === 0 ? (
        <Card><Empty icon={<BookOpen size={28} />} title={t('courses.emptyTitle')} text={t('courses.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'course' })}><Plus size={16} />{t('addCourse')}</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 desk:grid-cols-3">
          {courses.map((c) => <CourseCard key={c.id} c={c} />)}
        </div>
      )}
    </>
  );
}

function CourseCard({ c }: { c: Course }) {
  const t = useT();
  const open = useUI((s) => s.open);
  const work = useStore((s) => s.work);
  const focus = useStore((s) => s.focus);
  const scale = useStore((s) => s.settings.gradeScale);
  const g = courseGrade(c, work, scale);
  const own = work.filter((w) => w.courseId === c.id);
  const openCount = own.filter(isOpen).length;
  const doneCount = own.filter((w) => w.status === 'graded' || w.status === 'submitted').length;
  const minutes = focus.filter((f) => f.courseId === c.id).reduce((a, f) => a + f.minutes, 0);
  const h = hueOf(c);
  const tone = g.avg == null ? undefined : g.status === 'stretch' ? 'warn' : g.status === 'out' || g.status === 'missed' ? 'danger' : 'ok';

  return (
    <button type="button" onClick={() => open({ kind: 'course', id: c.id })} className="group flex w-full flex-col overflow-hidden rounded-card border border-line bg-surface text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
      <div style={{ background: `linear-gradient(135deg, hsl(${h} 78% 62%), hsl(${h} 72% 48%))` }} className="relative flex items-start justify-between gap-3 px-4 py-4 text-white">
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-sm">{c.code || '—'}</span>
          <h3 className="mt-2 truncate text-lg font-bold leading-tight">{c.name}</h3>
          <p className="text-[12.5px] text-white/80">{t('courses.creditsN', { n: c.credits })}</p>
        </div>
        {!IS_READONLY && <Pencil size={16} className="mt-0.5 shrink-0 text-white/70 opacity-0 transition group-hover:opacity-100" />}
      </div>
      <div className="flex grow flex-col gap-3 px-4 py-3.5">
        <div className="flex flex-col gap-1.5 text-[12.5px] text-muted">
          <span className="flex items-center gap-1.5 truncate"><User size={13} className="shrink-0" />{c.instructor || '—'}</span>
          <span className="flex items-center gap-1.5 truncate"><MapPin size={13} className="shrink-0" />{c.room || '—'}</span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <span className="font-semibold text-ink">{g.avg != null ? `${g.letter} · ${g.avg.toFixed(1)}%` : '–'}</span>
          <span className="text-muted">{t('courses.targetN', { n: c.target })}</span>
        </div>
        <Bar pct={(g.avg ?? 0) / 100} tone={tone} />
      </div>
      <div className="mt-auto flex items-center gap-2.5 border-t border-line px-4 py-2.5 text-[11.5px] text-muted">
        <span>{t('courses.openN', { n: openCount })}</span><span>·</span><span>{t('courses.doneN', { n: doneCount })}</span><span>·</span><span>{hm(minutes)}</span>
      </div>
    </button>
  );
}
