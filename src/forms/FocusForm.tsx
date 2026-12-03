import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { useT } from '../i18n';
import { num, todayIso } from '../utils';
import { Button, CourseSelect, ExamSelect, Field, Input, Modal, Stars, Textarea } from '../components/ui';
import type { FormProps } from './FormProps';

export default function FocusForm({ id, preset, onClose }: FormProps) {
  const t = useT();
  const existing = useStore((s) => s.focus.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const [date, setDate] = useState(existing?.date ?? preset?.date ?? todayIso());
  const [minutes, setMinutes] = useState(existing?.minutes ?? preset?.minutes ?? 30);
  const [courseId, setCourseId] = useState(existing?.courseId ?? preset?.courseId ?? '');
  const [examId, setExamId] = useState(existing?.examId ?? preset?.examId ?? '');
  const [note, setNote] = useState(existing?.note ?? preset?.note ?? '');
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);

  const onSave = () => {
    upsert('focus', { id, date, minutes: Math.max(1, minutes), courseId, examId, note: note.trim(), rating });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('focus.deleteConfirm'), () => { remove('focus', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('focus.editTitle') : t('addSession')}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          {existing ? <Button variant="danger" onClick={onDelete}><Trash2 size={15} />{t('delete')}</Button> : <span />}
          <div className="flex gap-2.5"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={onSave}>{t('save')}</Button></div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('tasks.dateLabel')}><Input autoFocus type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t('focus.minutesLabel')}><Input type="number" min={1} value={minutes} onChange={(e) => setMinutes(Math.max(1, num(e.target.value, minutes)))} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.courseLabel')}><CourseSelect value={courseId} onChange={(v) => { setCourseId(v); setExamId(''); }} none={t('none')} /></Field>
          <Field label={t('focus.linkedExam')}><ExamSelect courseId={courseId} value={examId} onChange={setExamId} none={t('none')} /></Field>
        </div>
        <Field label={t('focus.noteLabel')}><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <Field label={t('focus.ratingLabel')}><Stars value={rating} onChange={setRating} /></Field>
      </div>
    </Modal>
  );
}
