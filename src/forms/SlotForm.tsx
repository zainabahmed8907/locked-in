import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { useT, useLang } from '../i18n';
import { SLOT_KINDS, type SlotKind } from '../types';
import { dayName, toMin } from '../utils';
import { Button, CourseSelect, Field, Input, Modal, Select } from '../components/ui';
import type { FormProps } from './FormProps';

export default function SlotForm({ id, preset, onClose }: FormProps) {
  const t = useT(); const lang = useLang();
  const courses = useStore((s) => s.courses);
  const existing = useStore((s) => s.slots.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const [courseId, setCourseId] = useState(existing?.courseId ?? preset?.courseId ?? (courses[0]?.id ?? ''));
  const [kind, setKind] = useState<SlotKind>(existing?.kind ?? 'lecture');
  const [day, setDay] = useState(existing?.day ?? preset?.day ?? 0);
  const [start, setStart] = useState(existing?.start ?? preset?.start ?? '09:00');
  const [end, setEnd] = useState(existing?.end ?? preset?.end ?? '10:30');
  const [room, setRoom] = useState(existing?.room ?? (courses.find((c) => c.id === courseId)?.room ?? ''));

  const onCourseChange = (v: string) => { setCourseId(v); setRoom(courses.find((c) => c.id === v)?.room ?? ''); };

  const onSave = () => {
    if (toMin(end) <= toMin(start)) { useUI.getState().say(t('slot.endAfterStart')); return; }
    upsert('slots', { id, courseId, kind, day, start, end, room: room.trim() });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('slot.deleteConfirm'), () => { remove('slots', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('slot.editTitle') : t('addClass')}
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
          <Field label={t('work.courseLabel')}><CourseSelect value={courseId} onChange={onCourseChange} /></Field>
          <Field label={t('slot.kindLabel')}><Select value={kind} onChange={(e) => setKind(e.target.value as SlotKind)}>{SLOT_KINDS.map((k) => <option key={k} value={k}>{t('sk.' + k)}</option>)}</Select></Field>
        </div>
        <Field label={t('slot.dayLabel')}><Select value={day} onChange={(e) => setDay(Number(e.target.value))}>{[0, 1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{dayName(d, lang, 'long')}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('slot.startLabel')}><Input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label={t('slot.endLabel')}><Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        </div>
        <Field label={t('courses.room')}><Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder={t('courses.roomPlaceholder')} /></Field>
      </div>
    </Modal>
  );
}
