import { useMemo, useRef, useState } from 'react';
import { CheckCheck, CheckSquare, ChevronDown, Plus } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import type { Priority, Task } from '../types';
import { PRIORITIES } from '../types';
import { diffDays, fmt, PRI_RANK, todayIso } from '../utils';
import { Button, Card, CardHead, Check2, CourseChip, CourseSelect, Empty, Input, Modal, PageHead, Pill, Ring, Select, cx } from '../components/ui';

type GroupKey = 'late' | 'today' | 'tomorrow' | 'thisWeek' | 'later' | 'noDate';
const GROUP_ORDER: GroupKey[] = ['late', 'today', 'tomorrow', 'thisWeek', 'later', 'noDate'];
const GROUP_LABEL: Record<GroupKey, string> = { late: 'tasks.late', today: 'today', tomorrow: 'tasks.tomorrow', thisWeek: 'tasks.thisWeek', later: 'tasks.later', noDate: 'tasks.noDate' };
const MULTI_DATE: Record<GroupKey, boolean> = { late: true, today: false, tomorrow: false, thisWeek: true, later: true, noDate: false };

function groupOf(task: Task, today: string): GroupKey {
  if (!task.date) return 'noDate';
  const n = diffDays(task.date, today);
  if (n < 0) return 'late';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n <= 7) return 'thisWeek';
  return 'later';
}
function sortGroup(arr: Task[], multiDate: boolean) {
  return [...arr].sort((a, b) => {
    if (multiDate) { const d = (a.date || '').localeCompare(b.date || ''); if (d) return d; }
    const p = PRI_RANK[a.priority] - PRI_RANK[b.priority];
    return p || a.title.localeCompare(b.title);
  });
}

export default function Tasks() {
  const t = useT();
  const tasks = useStore((s) => s.tasks);
  const upsert = useStore((s) => s.upsert);

  const [courseFilter, setCourseFilter] = useState('');
  const [qTitle, setQTitle] = useState('');
  const [qDate, setQDate] = useState(todayIso());
  const [qCourse, setQCourse] = useState('');
  const [qPriority, setQPriority] = useState<Priority>('normal');
  const [showCompleted, setShowCompleted] = useState(false);
  const [confirmTask, setConfirmTask] = useState<Task | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const today = todayIso();
  const filteredTasks = useMemo(() => (courseFilter ? tasks.filter((x) => x.courseId === courseFilter) : tasks), [tasks, courseFilter]);
  const active = useMemo(() => filteredTasks.filter((x) => !x.done), [filteredTasks]);
  const completedAll = useMemo(() => filteredTasks.filter((x) => x.done), [filteredTasks]);
  const completed = useMemo(() => [...completedAll].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 40), [completedAll]);

  const groups = useMemo(() => {
    const m: Record<GroupKey, Task[]> = { late: [], today: [], tomorrow: [], thisWeek: [], later: [], noDate: [] };
    for (const tk of active) m[groupOf(tk, today)].push(tk);
    for (const k of GROUP_ORDER) m[k] = sortGroup(m[k], MULTI_DATE[k]);
    return m;
  }, [active, today]);

  const todayTasks = useMemo(() => filteredTasks.filter((x) => x.date === today), [filteredTasks, today]);
  const todayDone = todayTasks.filter((x) => x.done).length;

  const addTask = () => {
    const tl = qTitle.trim();
    if (!tl) { useUI.getState().say(t('tasks.titleRequired')); titleRef.current?.focus(); return; }
    upsert('tasks', { title: tl, date: qDate, courseId: qCourse, priority: qPriority, done: false });
    setQTitle('');
  };

  const requestToggle = (task: Task) => {
    if (task.done) { upsert('tasks', { id: task.id, done: false }); return; }
    setConfirmTask(task);
  };
  const confirmComplete = () => {
    if (confirmTask) upsert('tasks', { id: confirmTask.id, done: true });
    setConfirmTask(null);
  };

  return (
    <>
      <PageHead title={t('nav.tasks')}>
        <div className="w-[180px] shrink-0"><CourseSelect value={courseFilter} onChange={setCourseFilter} none={t('work.allCourses')} /></div>
      </PageHead>

      {!IS_READONLY && (
        <Card tight className="mb-4 flex flex-wrap items-center gap-2.5">
          <Input ref={titleRef} value={qTitle} onChange={(e) => setQTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} placeholder={t('tasks.quickPlaceholder')} className="min-w-[160px] flex-1 basis-[200px]" />
          <div className="w-[150px] shrink-0"><Input type="date" value={qDate} onChange={(e) => setQDate(e.target.value)} /></div>
          <div className="w-[160px] shrink-0"><CourseSelect value={qCourse} onChange={setQCourse} none={t('none')} /></div>
          <div className="w-[130px] shrink-0"><Select value={qPriority} onChange={(e) => setQPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p} value={p}>{t('pr.' + p)}</option>)}</Select></div>
          <Button variant="primary" onClick={addTask}><Plus size={16} />{t('addTask')}</Button>
        </Card>
      )}

      {tasks.length === 0 ? (
        <Card><Empty icon={<CheckSquare size={28} />} title={t('tasks.emptyTitle')} text={t('tasks.emptyText')} /></Card>
      ) : (
        <div className="grid items-start gap-4.5 xs:grid-cols-[1fr_280px]">
          <div className="flex flex-col gap-4">
            {filteredTasks.length === 0 ? (
              <Card><Empty icon={<CheckSquare size={28} />} title={t('work.noMatchTitle')} text={t('work.noMatchText')} /></Card>
            ) : (
              <>
                {GROUP_ORDER.map((k) => groups[k].length > 0 && (
                  <Card key={k}>
                    <CardHead title={t(GROUP_LABEL[k])}><Pill tone="neutral">{groups[k].length}</Pill></CardHead>
                    <div className="flex flex-col gap-1">{groups[k].map((tk) => <TaskRow key={tk.id} task={tk} onToggle={requestToggle} />)}</div>
                  </Card>
                ))}
                {completedAll.length > 0 && (
                  <Card tight>
                    <button type="button" onClick={() => setShowCompleted((v) => !v)} className="flex w-full items-center gap-2.5 px-1.5 py-1 text-left">
                      <span className="grow text-[15px] font-semibold">{t('tasks.completed', { n: completedAll.length })}</span>
                      <ChevronDown size={18} className={cx('text-muted transition', showCompleted && 'rotate-180')} />
                    </button>
                    {showCompleted && <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2">{completed.map((tk) => <TaskRow key={tk.id} task={tk} onToggle={requestToggle} />)}</div>}
                  </Card>
                )}
              </>
            )}
          </div>
          <Card className="order-first xs:order-none">
            <CardHead title={t('tasks.todayProgress')} />
            <div className="flex flex-col items-center gap-3 py-2">
              <Ring pct={todayTasks.length ? todayDone / todayTasks.length : 0} size={104}><b className="text-lg">{todayDone}/{todayTasks.length}</b></Ring>
              <p className="text-center text-[13px] text-muted">{todayTasks.length === 0 ? t('tasks.noneToday') : todayDone === todayTasks.length ? t('tasks.allDone') : t('tasks.oneAtATime')}</p>
            </div>
          </Card>
        </div>
      )}

      {confirmTask && (
        <Modal
          title={t('tasks.markCompleteTitle')}
          onClose={() => setConfirmTask(null)}
          footer={
            <>
              <Button onClick={() => setConfirmTask(null)}>{t('cancel')}</Button>
              <Button variant="primary" onClick={confirmComplete}><CheckCheck size={16} />{t('tasks.markComplete')}</Button>
            </>
          }
        >
          <p className="text-muted">{t('tasks.markCompleteText', { title: confirmTask.title })}</p>
        </Modal>
      )}
    </>
  );
}

function TaskRow({ task, onToggle }: { task: Task; onToggle: (task: Task) => void }) {
  const t = useT(); const lang = useLang();
  const open = useUI((s) => s.open);
  return (
    <div onClick={() => open({ kind: 'task', id: task.id })} className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 transition hover:bg-surface-2">
      <Check2 on={task.done} onClick={() => onToggle(task)} label={task.title} readOnly={IS_READONLY} />
      <div className="min-w-0 grow">
        <div className={cx('font-medium', task.done && 'text-muted line-through')}>{task.title}</div>
        {(task.courseId || task.date) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted">
            {task.courseId && <CourseChip id={task.courseId} />}
            {task.date && <span>{fmt(task.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
          </div>
        )}
      </div>
      {task.priority !== 'normal' && <Pill tone={task.priority === 'high' ? 'warn' : 'neutral'} className="mt-0.5 shrink-0">{t('pr.' + task.priority)}</Pill>}
    </div>
  );
}
