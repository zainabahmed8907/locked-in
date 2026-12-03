import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { COURSE_HUES } from '../defaults';
import { useStore, useUI } from '../store';
import { useT } from '../i18n';
import { clamp, num } from '../utils';
import { Button, Field, HueSwatches, Input, Modal } from '../components/ui';
import type { FormProps } from './FormProps';

function nextHue(courses: { hue: number }[]) {
  const used = new Set(courses.map((c) => c.hue));
  for (let i = 0; i < COURSE_HUES.length; i++) if (!used.has(i)) return i;
  return 0;
}

export default function CourseForm({ id, onClose }: FormProps) {
  const t = useT();
  const courses = useStore((s) => s.courses);
  const existing = courses.find((c) => c.id === id);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(existing?.name ?? '');
  const [code, setCode] = useState(existing?.code ?? '');
  const [credits, setCredits] = useState(existing?.credits ?? 3);
  const [target, setTarget] = useState(existing?.target ?? 90);
  const [room, setRoom] = useState(existing?.room ?? '');
  const [instructor, setInstructor] = useState(existing?.instructor ?? '');
  const [hue, setHue] = useState(existing?.hue ?? nextHue(courses));

  const onSave = () => {
    const nm = name.trim();
    if (!nm) { useUI.getState().say(t('courses.nameRequired')); nameRef.current?.focus(); return; }
    const finalCode = (code.trim() || nm.slice(0, 3)).toUpperCase().slice(0, 5);
    upsert('courses', { id, name: nm, code: finalCode, credits: Math.max(0, credits), hue, instructor: instructor.trim(), room: room.trim(), target: clamp(target, 0, 100) });
    onClose();
  };
  const onDelete = () => useUI.getState().ask(t('courses.deleteConfirm'), () => { remove('courses', id!); onClose(); });

  return (
    <Modal
      title={existing ? t('courses.editTitle') : t('addCourse')}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          {existing ? <Button variant="danger" onClick={onDelete}><Trash2 size={15} />{t('delete')}</Button> : <span />}
          <div className="flex gap-2.5"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={onSave}>{t('save')}</Button></div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('courses.name')}><Input ref={nameRef} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t('courses.namePlaceholder')} onKeyDown={(e) => e.key === 'Enter' && onSave()} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('courses.code')}><Input value={code} maxLength={5} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t('courses.codePlaceholder')} /></Field>
          <Field label={t('courses.credits')}><Input type="number" step={0.5} min={0} value={credits} onChange={(e) => setCredits(Math.max(0, num(e.target.value, credits)))} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('courses.target')}><Input type="number" step={1} min={0} max={100} value={target} onChange={(e) => setTarget(clamp(num(e.target.value, target), 0, 100))} /></Field>
          <Field label={t('courses.room')}><Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder={t('courses.roomPlaceholder')} /></Field>
        </div>
        <Field label={t('courses.instructor')}><Input value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder={t('courses.instructorPlaceholder')} /></Field>
        <Field label={t('courses.colour')}><HueSwatches value={hue} onChange={setHue} /></Field>
      </div>
    </Modal>
  );
}
