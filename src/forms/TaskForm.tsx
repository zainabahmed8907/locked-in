import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { useT } from '../i18n';
import { PRIORITIES, type Priority } from '../types';
import { todayIso } from '../utils';
import { Button, CourseSelect, Field, Input, Modal, Select } from '../components/ui';
import type { FormProps } from './FormProps';

export default function TaskForm({ id, preset, onClose }: FormProps) {
  const t = useT();
  const existing = useStore((s) => s.tasks.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(existing?.title ?? preset?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? preset?.date ?? todayIso());
  const [courseId, setCourseId] = useState(existing?.courseId ?? preset?.courseId ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? preset?.priority ?? 'normal');

  const onSave = () => {
    const tl = title.trim();
    if (!tl) { useUI.getState().say(t('tasks.titleRequired')); titleRef.current?.focus(); return; }
    upsert('tasks', { id, title: tl, date, courseId, priority, done: existing?.done ?? false });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('tasks.deleteConfirm'), () => { remove('tasks', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('tasks.editTitle') : t('addTask')}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          {existing ? <Button variant="danger" onClick={onDelete}><Trash2 size={15} />{t('delete')}</Button> : <span />}
          <div className="flex gap-2.5"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={onSave}>{t('save')}</Button></div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('tasks.titleLabel')}><Input ref={titleRef} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSave()} placeholder={t('tasks.titlePlaceholder')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('tasks.dateLabel')}><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t('work.priorityLabel')}><Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p} value={p}>{t('pr.' + p)}</option>)}</Select></Field>
        </div>
        <Field label={t('work.courseLabel')}><CourseSelect value={courseId} onChange={setCourseId} none={t('none')} /></Field>
      </div>
    </Modal>
  );
}
