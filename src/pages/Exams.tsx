import { useMemo, useState } from 'react';
import { Calendar, Check, ChevronDown, GraduationCap, MapPin, Pencil, Play, Plus, X } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import type { Exam } from '../types';
import { diffDays, examLevel, fmt, hm, topicStats, todayIso, uid } from '../utils';
import { LevelPill } from '../components/pills';
import { Banner, Bar, Button, Card, Check2, CourseChip, Empty, Input, PageHead, Pill, Ring, Stars, cx, hueOf, useCourse } from '../components/ui';

export default function Exams() {
  const t = useT();
  const exams = useStore((s) => s.exams);
  const open = useUI((s) => s.open);
  const [showPast, setShowPast] = useState(false);

  const today = todayIso();
  const upcoming = useMemo(() => exams.filter((e) => diffDays(e.date, today) >= 0).sort((a, b) => a.date.localeCompare(b.date)), [exams, today]);
  const past = useMemo(() => exams.filter((e) => diffDays(e.date, today) < 0).sort((a, b) => b.date.localeCompare(a.date)), [exams, today]);

  return (
    <>
      <PageHead title={t('nav.exams')} sub={t('exams.upcomingN', { n: upcoming.length })}>
        {!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'exam' })}><Plus size={16} />{t('addExam')}</Button>}
      </PageHead>

      {exams.length === 0 ? (
        <Card><Empty icon={<GraduationCap size={28} />} title={t('exams.emptyTitle')} text={t('exams.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'exam' })}><Plus size={16} />{t('addExam')}</Button>} /></Card>
      ) : (
        <>
          {upcoming.length > 0 && (
            <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">{upcoming.map((e) => <ExamCard key={e.id} exam={e} />)}</div>
          )}

          {past.length > 0 && (
            <div className="mt-5">
              <button type="button" onClick={() => setShowPast((v) => !v)} className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <ChevronDown size={16} className={cx('text-muted transition', showPast && 'rotate-180')} />
                {t('exams.pastN', { n: past.length })}
              </button>
              {showPast && <div className="mt-3 grid grid-cols-1 gap-4 xs:grid-cols-2">{past.map((e) => <ExamCard key={e.id} exam={e} />)}</div>}
            </div>
          )}
        </>
      )}
    </>
  );
}

function ExamCard({ exam }: { exam: Exam }) {
  const t = useT(); const lang = useLang();
  const course = useCourse(exam.courseId); const h = hueOf(course);
  const open = useUI((s) => s.open);
  const upsert = useStore((s) => s.upsert);
  const focus = useStore((s) => s.focus);
  const [showAll, setShowAll] = useState(false);
  const [newTopic, setNewTopic] = useState('');

  const today = todayIso();
  const days = diffDays(exam.date, today);
  const isPast = days < 0;
  const level = examLevel(exam, today);
  const { total, done, pct } = topicStats(exam);
  const left = total - done;
  const loggedMin = focus.filter((f) => f.examId === exam.id).reduce((a, f) => a + f.minutes, 0);

  const visibleTopics = showAll ? exam.topics : exam.topics.slice(0, 6);
  const hiddenCount = exam.topics.length - 6;

  const toggleTopic = (tid: string) => upsert('exams', { id: exam.id, topics: exam.topics.map((tp) => (tp.id === tid ? { ...tp, done: !tp.done } : tp)) });
  const removeTopic = (tid: string) => upsert('exams', { id: exam.id, topics: exam.topics.filter((tp) => tp.id !== tid) });
  const addTopic = () => {
    const txt = newTopic.trim(); if (!txt) return;
    upsert('exams', { id: exam.id, topics: [...exam.topics, { id: uid(), text: txt, done: false }] });
    setNewTopic('');
  };
  const studyNow = () => {
    useStore.getState().setTimer({ courseId: exam.courseId, examId: exam.id, note: exam.title });
    useUI.getState().go('focus');
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div style={{ background: `linear-gradient(90deg, hsl(${h} 78% 62%), hsl(${h} 72% 48%))` }} className="h-1.5" />
      <div className="flex flex-col gap-3.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5"><CourseChip id={exam.courseId} full /><LevelPill level={level} /></div>
            <h3 className="mt-1.5 truncate text-[15.5px] font-bold leading-snug">{exam.title}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
              <span className="flex items-center gap-1"><Calendar size={13} />{fmt(exam.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })} · {exam.time}</span>
              {exam.venue && <span className="flex items-center gap-1"><MapPin size={13} />{exam.venue}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-start gap-1.5">
            {isPast ? (
              <div className="flex items-center gap-1 pt-1 text-[13px] font-semibold text-ok"><Check size={14} />{t('exams.finished')}</div>
            ) : (
              <div className="text-right">
                <div className={cx('text-[26px] font-extrabold leading-none', days <= 3 && 'text-danger')}>{days}</div>
                <div className="text-[10.5px] text-muted">{t('exams.daysLeft')}</div>
              </div>
            )}
            {!IS_READONLY && <button type="button" onClick={() => open({ kind: 'exam', id: exam.id })} aria-label={t('edit')} className="mt-0.5 text-muted transition hover:text-ink"><Pencil size={14} /></button>}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Ring pct={pct} size={64} stroke={7}><b className="text-[14px]">{Math.round(pct * 100)}%</b></Ring>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-center justify-between text-[12px]"><span className="text-muted">{t('exams.studyHours')}</span><span className="font-semibold text-ink">{hm(loggedMin)} / {exam.plannedH}h</span></div>
            <Bar pct={exam.plannedH ? loggedMin / 60 / exam.plannedH : 0} />
            <div className="flex items-center justify-between"><span className="text-[12px] text-muted">{t('exams.confidence')}</span><Stars value={exam.confidence} onChange={IS_READONLY ? undefined : (n) => upsert('exams', { id: exam.id, confidence: n })} /></div>
          </div>
        </div>

        {days > 0 && left > 0 && <Banner tone="info">{t('exams.reviseHint', { n: Math.ceil(left / days), left })}</Banner>}

        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('exams.topicsLabel', { done, total })}</div>
          <div className="flex flex-col gap-1">
            {visibleTopics.map((tp) => (
              <div key={tp.id} className="flex items-center gap-2.5">
                <Check2 on={tp.done} onClick={() => toggleTopic(tp.id)} label={tp.text} readOnly={IS_READONLY} />
                <span className={cx('min-w-0 flex-1 truncate text-[13px]', tp.done && 'text-muted line-through')}>{tp.text}</span>
                {!IS_READONLY && <button type="button" onClick={() => removeTopic(tp.id)} aria-label={t('delete')} className="shrink-0 text-muted transition hover:text-danger"><X size={14} /></button>}
              </div>
            ))}
          </div>
          {hiddenCount > 0 && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1.5 text-[12px] font-medium text-accent">• {showAll ? t('exams.showLess') : t('exams.showMore', { n: hiddenCount })}</button>
          )}
          {!IS_READONLY && (
            <div className="mt-2 flex items-center gap-2">
              <Input sm value={newTopic} onChange={(e) => setNewTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTopic()} placeholder={t('exams.addTopicPlaceholder')} className="flex-1" />
              <Button size="sm" icon onClick={addTopic} aria-label={t('exams.addTopic')}><Plus size={14} /></Button>
            </div>
          )}
        </div>

        {exam.notes && <p className="text-[12px] text-muted">{exam.notes}</p>}

        {isPast ? (exam.result != null && <Pill tone="ok" className="self-start">{exam.result}%</Pill>)
          : <Button onClick={studyNow} className="w-full"><Play size={15} />{t('exams.studyNow')}</Button>}
      </div>
    </div>
  );
}
