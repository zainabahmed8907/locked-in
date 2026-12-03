import { useRef, useState } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { useT } from '../i18n';
import type { Topic } from '../types';
import { addDays, clamp, diffDays, num, todayIso, uid } from '../utils';
import { Button, CourseSelect, Empty, Field, Input, Modal, Stars, Textarea } from '../components/ui';
import type { FormProps } from './FormProps';

function reconcileTopics(original: Topic[], linesRaw: string): Topic[] {
  const lines = linesRaw.split('\n').map((l) => l.trim()).filter(Boolean);
  const pool: Record<string, Topic[]> = {};
  for (const tp of original) (pool[tp.text] ||= []).push(tp);
  return lines.map((text) => {
    const bucket = pool[text];
    if (bucket && bucket.length) return bucket.shift() as Topic;
    return { id: uid(), text, done: false };
  });
}

export default function ExamForm({ id, preset, onClose }: FormProps) {
  const t = useT();
  const courses = useStore((s) => s.courses);
  const existing = useStore((s) => s.exams.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(existing?.title ?? preset?.title ?? '');
  const [courseId, setCourseId] = useState(existing?.courseId ?? preset?.courseId ?? (courses[0]?.id ?? ''));
  const [venue, setVenue] = useState(existing?.venue ?? '');
  const [date, setDate] = useState(existing?.date ?? preset?.date ?? addDays(todayIso(), 14));
  const [time, setTime] = useState(existing?.time ?? '09:00');
  const [plannedH, setPlannedH] = useState(existing?.plannedH ?? 5);
  const [topicsText, setTopicsText] = useState((existing?.topics ?? []).map((tp) => tp.text).join('\n'));
  const [confidence, setConfidence] = useState<number | null>(existing?.confidence ?? null);
  const [result, setResult] = useState<number | ''>(existing?.result ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  if (!courses.length) {
    return (
      <Modal title={t('addExam')} onClose={onClose}>
        <Empty
          icon={<BookOpen size={28} />}
          title={t('work.noCoursesTitle')}
          text={t('exams.noCoursesText')}
          action={<Button variant="primary" onClick={() => { onClose(); useUI.getState().go('courses'); useUI.getState().open({ kind: 'course' }); }}>{t('addCourse')}</Button>}
        />
      </Modal>
    );
  }

  const isPastDate = diffDays(date, todayIso()) < 0;

  const onSave = () => {
    const tl = title.trim();
    if (!tl) { useUI.getState().say(t('exams.titleRequired')); titleRef.current?.focus(); return; }
    const topics = reconcileTopics(existing?.topics ?? [], topicsText);
    upsert('exams', {
      id, courseId, title: tl, date, time, venue: venue.trim(), topics, plannedH: Math.max(0, plannedH), confidence, notes: notes.trim(),
      result: isPastDate ? (result === '' ? null : clamp(num(result, 0), 0, 100)) : (existing?.result ?? null),
    });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('exams.deleteConfirm'), () => { remove('exams', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('exams.editTitle') : t('addExam')}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          {existing ? <Button variant="danger" onClick={onDelete}><Trash2 size={15} />{t('delete')}</Button> : <span />}
          <div className="flex gap-2.5"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={onSave}>{t('save')}</Button></div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('tasks.titleLabel')}><Input ref={titleRef} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('exams.titlePlaceholder')} onKeyDown={(e) => e.key === 'Enter' && onSave()} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.courseLabel')}><CourseSelect value={courseId} onChange={setCourseId} /></Field>
          <Field label={t('exams.venueLabel')}><Input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder={t('exams.venuePlaceholder')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('tasks.dateLabel')}><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t('exams.timeLabel')}><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('exams.plannedLabel')}><Input type="number" min={0} step={0.5} value={plannedH} onChange={(e) => setPlannedH(Math.max(0, num(e.target.value, plannedH)))} /></Field>
          <Field label={t('exams.confidence')}><Stars value={confidence} onChange={setConfidence} /></Field>
        </div>
        <Field label={t('exams.topicsTextareaLabel')}><Textarea value={topicsText} onChange={(e) => setTopicsText(e.target.value)} placeholder={t('exams.topicsPlaceholder')} className="min-h-[100px]" /></Field>
        {isPastDate && (
          <Field label={t('exams.resultLabel')}><Input type="number" min={0} max={100} step={0.1} value={result} onChange={(e) => setResult(e.target.value === '' ? '' : clamp(num(e.target.value, 0), 0, 100))} placeholder="—" /></Field>
        )}
        <Field label={t('work.notesLabel')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
