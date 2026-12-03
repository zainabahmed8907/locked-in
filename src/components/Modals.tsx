import { useEffect } from 'react';
import { Button } from './ui';
import { useT } from '../i18n';
import { useUI } from '../store';
import CourseForm from '../forms/CourseForm'; import WorkForm from '../forms/WorkForm'; import TaskForm from '../forms/TaskForm';
import ExamForm from '../forms/ExamForm'; import FocusForm from '../forms/FocusForm'; import SlotForm from '../forms/SlotForm';

/** Renders whichever form is open (useUI().open({kind,id,preset})) plus the shared confirm dialog (useUI().ask(msg, onOk)). */
export function Modals() {
  const m = useUI((s) => s.modal); const open = useUI((s) => s.open); const confirm = useUI((s) => s.confirm); const closeAsk = useUI((s) => s.closeAsk); const t = useT();
  const close = () => open(null);
  const p = m ? { id: m.id, preset: m.preset, onClose: close } : null; const k = m ? m.kind + (m.id || 'new') : '';
  useEffect(() => {
    if (!confirm) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && closeAsk();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [confirm, closeAsk]);
  return (
    <>
      {p && m!.kind === 'course' && <CourseForm key={k} {...p} />}
      {p && m!.kind === 'work' && <WorkForm key={k} {...p} />}
      {p && m!.kind === 'task' && <TaskForm key={k} {...p} />}
      {p && m!.kind === 'exam' && <ExamForm key={k} {...p} />}
      {p && m!.kind === 'focus' && <FocusForm key={k} {...p} />}
      {p && m!.kind === 'slot' && <SlotForm key={k} {...p} />}
      {confirm && (
        <div role="alertdialog" aria-modal className="fixed inset-0 z-[70] grid animate-fade place-items-center bg-[rgba(15,12,40,.5)] p-5 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && closeAsk()}>
          <div className="w-full max-w-[400px] animate-pop rounded-3xl border border-line bg-surface shadow-pop">
            <div className="p-6"><h3 className="text-lg font-semibold">{t('areYouSure')}</h3><p className="mt-1 text-muted">{confirm.msg}</p></div>
            <div className="flex justify-end gap-2.5 px-6 pb-5"><Button onClick={closeAsk}>{t('cancel')}</Button><Button variant="danger" onClick={() => { confirm.ok(); closeAsk(); }}>{t('confirm')}</Button></div>
          </div>
        </div>
      )}
    </>
  );
}
