import { useRef, useState } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { useT } from '../i18n';
import { PRIORITIES, STATUSES, WORK_TYPES, type Priority, type Status, type WorkType } from '../types';
import { addDays, clamp, num, todayIso } from '../utils';
import { Button, CourseSelect, Empty, Field, Input, Modal, Select, Textarea } from '../components/ui';
import type { FormProps } from './FormProps';

export default function WorkForm({ id, preset, onClose }: FormProps) {
  const t = useT();
  const courses = useStore((s) => s.courses);
  const existing = useStore((s) => s.work.find((w) => w.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(existing?.title ?? preset?.title ?? '');
  const [courseId, setCourseId] = useState(existing?.courseId ?? preset?.courseId ?? (courses[0]?.id ?? ''));
  const [type, setType] = useState<WorkType>(existing?.type ?? 'assignment');
  const [due, setDue] = useState(existing?.due ?? preset?.due ?? addDays(todayIso(), 7));
  const [status, setStatus] = useState<Status>(existing?.status ?? 'todo');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'normal');
  const [estH, setEstH] = useState(existing?.estH ?? 2);
  const [weight, setWeight] = useState<number | ''>(existing?.weight ?? '');
  const [score, setScore] = useState<number | ''>(existing?.score ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  if (!courses.length) {
    return (
      <Modal title={t('addWork')} onClose={onClose}>
        <Empty
          icon={<BookOpen size={28} />}
          title={t('work.noCoursesTitle')}
          text={t('work.noCoursesText')}
          action={<Button variant="primary" onClick={() => { onClose(); useUI.getState().go('courses'); useUI.getState().open({ kind: 'course' }); }}>{t('addCourse')}</Button>}
        />
      </Modal>
    );
  }

  const onSave = () => {
    const tl = title.trim();
    if (!tl) { useUI.getState().say(t('work.titleRequired')); titleRef.current?.focus(); return; }
    upsert('work', { id, title: tl, courseId, type, due, status, priority, estH: Math.max(0, estH), weight: weight === '' ? null : clamp(weight, 0, 100), score: score === '' ? null : clamp(score, 0, 100), notes: notes.trim() });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('work.deleteConfirm'), () => { remove('work', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('work.editTitle') : t('addWork')}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          {existing ? <Button variant="danger" onClick={onDelete}><Trash2 size={15} />{t('delete')}</Button> : <span />}
          <div className="flex gap-2.5"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={onSave}>{t('save')}</Button></div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('work.titleLabel')}><Input ref={titleRef} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('work.titlePlaceholder')} onKeyDown={(e) => e.key === 'Enter' && onSave()} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.courseLabel')}><CourseSelect value={courseId} onChange={setCourseId} /></Field>
          <Field label={t('work.typeLabel')}><Select value={type} onChange={(e) => setType(e.target.value as WorkType)}>{WORK_TYPES.map((ty) => <option key={ty} value={ty}>{t('ty.' + ty)}</option>)}</Select></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.dueLabel')}><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <Field label={t('work.statusLabel')}><Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>{STATUSES.map((s) => <option key={s} value={s}>{t('st.' + s)}</option>)}</Select></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.priorityLabel')}><Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p} value={p}>{t('pr.' + p)}</option>)}</Select></Field>
          <Field label={t('work.estLabel')}><Input type="number" min={0} step={0.5} value={estH} onChange={(e) => setEstH(Math.max(0, num(e.target.value, estH)))} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.weightLabel')}><Input type="number" min={0} max={100} step={1} value={weight} onChange={(e) => setWeight(e.target.value === '' ? '' : clamp(num(e.target.value, 0), 0, 100))} placeholder="—" /></Field>
          <Field label={t('work.scoreLabel')}><Input type="number" min={0} max={100} step={0.1} value={score} onChange={(e) => setScore(e.target.value === '' ? '' : clamp(num(e.target.value, 0), 0, 100))} placeholder="—" /></Field>
        </div>
        <Field label={t('work.notesLabel')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('work.notesPlaceholder')} /></Field>
      </div>
    </Modal>
  );
}
