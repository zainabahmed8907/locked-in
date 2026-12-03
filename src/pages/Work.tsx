import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Kanban, Plus, Search, Table2 } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import { rel } from '../lib/rel';
import { AlertPill } from '../components/pills';
import type { Priority, Status, Work as WorkItem, WorkType } from '../types';
import { PRIORITIES, STATUSES, WORK_TYPES } from '../types';
import { alertOf, fmt, hm, isOpen, PRI_RANK, startBy } from '../utils';
import { Button, Card, CourseChip, CourseSelect, Empty, Input, PageHead, Pill, Seg, Select, TONES, cx, type Tone } from '../components/ui';

type SortKey = 'due' | 'priority' | 'course' | 'weight';
type ViewKey = 'table' | 'board';

const groupRank = (w: WorkItem) => (w.status === 'graded' ? 2 : w.status === 'submitted' || w.status === 'hold' ? 1 : 0);
const cmpDue = (a: WorkItem, b: WorkItem) => (a.due || '9999-12-31').localeCompare(b.due || '9999-12-31');
const defaultCompare = (a: WorkItem, b: WorkItem) => {
  const ga = groupRank(a), gb = groupRank(b);
  if (ga !== gb) return ga - gb;
  return ga === 2 ? -cmpDue(a, b) : cmpDue(a, b);
};
const STATUS_TONE: Record<Status, Tone> = { todo: 'neutral', doing: 'info', submitted: 'warn', graded: 'ok', hold: 'neutral' };
const PRI_TONE: Record<Priority, Tone> = { low: 'neutral', normal: 'info', high: 'warn' };
const PAGE_SIZE = 15;
const BOARD_PAGE_SIZE = 10;
const pill = '!rounded-full';
const DRAG_MIME = 'application/x-locked-in-work-id';

export default function Work() {
  const t = useT();
  const work = useStore((s) => s.work);
  const courses = useStore((s) => s.courses);
  const settings = useStore((s) => s.settings);
  const open = useUI((s) => s.open);

  const [text, setText] = useState('');
  const [course, setCourse] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState<SortKey>('due');
  const [hideFinished, setHideFinished] = useState(false);
  const [view, setView] = useState<ViewKey>('table');
  const [pageNum, setPageNum] = useState(1);

  const courseName = (id: string) => { const c = courses.find((x) => x.id === id); return c ? c.code || c.name : ''; };
  const hasFinished = useMemo(() => work.some((w) => w.status === 'graded' || w.status === 'submitted'), [work]);

  const filtered = useMemo(() => {
    const q = text.trim().toLowerCase();
    return work.filter((w) => {
      if (course && w.courseId !== course) return false;
      if (status && w.status !== status) return false;
      if (type && w.type !== type) return false;
      if (hideFinished && (w.status === 'graded' || w.status === 'submitted')) return false;
      if (q && !w.title.toLowerCase().includes(q) && !w.notes.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [work, course, status, type, hideFinished, text]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (sort === 'priority') arr.sort((a, b) => PRI_RANK[a.priority] - PRI_RANK[b.priority] || cmpDue(a, b));
    else if (sort === 'course') arr.sort((a, b) => courseName(a.courseId).localeCompare(courseName(b.courseId)) || cmpDue(a, b));
    else if (sort === 'weight') arr.sort((a, b) => (b.weight ?? -1) - (a.weight ?? -1) || cmpDue(a, b));
    else arr.sort(defaultCompare);
    return arr;
  }, [filtered, sort, courses]);

  useEffect(() => { setPageNum(1); }, [text, course, status, type, hideFinished, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageSafe = Math.min(pageNum, totalPages);
  const pageItems = sorted.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE);

  return (
    <>
      <PageHead title={t('nav.work')} sub={t('work.itemsTotal', { n: work.length })}>
        {!IS_READONLY && <Button variant="primary" className="no-print" onClick={() => open({ kind: 'work' })}><Plus size={16} />{t('addWork')}</Button>}
      </PageHead>

      {work.length === 0 ? (
        <Card><Empty icon={<ClipboardList size={28} />} title={t('work.emptyTitle')} text={t('work.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'work' })}><Plus size={16} />{t('addWork')}</Button>} /></Card>
      ) : (
        <>
          <Card tight className="no-print mb-4 flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[170px] flex-1 basis-[200px]">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <Input sm value={text} onChange={(e) => setText(e.target.value)} placeholder={t('work.filterPlaceholder')} className={cx('w-full pl-9', pill)} />
            </div>
            <div className="w-[150px] shrink-0"><CourseSelect sm value={course} onChange={setCourse} none={t('work.allCourses')} className={pill} /></div>
            <div className="w-[140px] shrink-0">
              <Select sm value={status} onChange={(e) => setStatus(e.target.value)} className={pill}>
                <option value="">{t('work.allStatuses')}</option>
                {STATUSES.map((s) => <option key={s} value={s}>{t('st.' + s)}</option>)}
              </Select>
            </div>
            <div className="hidden w-[150px] shrink-0 xs:block">
              <Select sm value={type} onChange={(e) => setType(e.target.value)} className={pill}>
                <option value="">{t('work.allTypes')}</option>
                {WORK_TYPES.map((ty) => <option key={ty} value={ty}>{t('ty.' + ty)}</option>)}
              </Select>
            </div>
            <div className="w-[150px] shrink-0">
              <Select sm value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={pill}>
                <option value="due">{t('work.sortByPrefix')}{t('work.sortDue')}</option>
                <option value="priority">{t('work.sortByPrefix')}{t('work.sortPriority')}</option>
                <option value="course">{t('work.sortByPrefix')}{t('work.sortCourse')}</option>
                <option value="weight">{t('work.sortByPrefix')}{t('work.sortWeight')}</option>
              </Select>
            </div>
            {(hasFinished || hideFinished) && (
              <button type="button" aria-pressed={hideFinished} onClick={() => setHideFinished((v) => !v)} className={cx('whitespace-nowrap px-2 py-2 text-[13px] font-semibold transition', hideFinished ? 'text-accent' : 'text-ink hover:text-accent')}>{t(hideFinished ? 'work.showFinished' : 'work.hideFinished')}</button>
            )}
            <Seg<ViewKey> sm value={view} onChange={setView} items={[
              ['table', <span key="t" className="flex items-center gap-1.5"><Table2 size={16} /><span className="sr-only">{t('work.tableView')}</span></span>],
              ['board', <span key="b" className="flex items-center gap-1.5"><Kanban size={16} /><span className="sr-only">{t('work.boardView')}</span></span>],
            ]} />
          </Card>

          {sorted.length === 0 ? (
            <Card><Empty icon={<ClipboardList size={28} />} title={t('work.noMatchTitle')} text={t('work.noMatchText')} action={<Button onClick={() => { setText(''); setCourse(''); setStatus(''); setType(''); setHideFinished(false); }}>{t('work.clearFilters')}</Button>} /></Card>
          ) : view === 'table' ? (
            <Card className="overflow-x-auto !p-0">
              <table className="w-full min-w-[820px] border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                    <th className="px-3.5 py-2.5">{t('work.colTitle')}</th>
                    <th className="px-3.5 py-2.5">{t('work.colDue')}</th>
                    <th className="px-3.5 py-2.5 text-center">{t('work.colEst')}</th>
                    <th className="px-3.5 py-2.5 text-center">{t('work.colWeight')}</th>
                    <th className="px-3.5 py-2.5">{t('work.colPriority')}</th>
                    <th className="px-3.5 py-2.5">{t('work.colStatus')}</th>
                    <th className="px-3.5 py-2.5 text-center">{t('work.colScore')}</th>
                    <th className="px-3.5 py-2.5">{t('work.colAlert')}</th>
                  </tr>
                </thead>
                <tbody>{pageItems.map((w) => <Row key={w.id} w={w} />)}</tbody>
              </table>
              {totalPages > 1 && (
                <div className="no-print flex items-center justify-between gap-3 border-t border-line px-3.5 py-2.5 text-[12.5px] text-muted">
                  <span>{t('work.pageInfo', { a: (pageSafe - 1) * PAGE_SIZE + 1, b: Math.min(pageSafe * PAGE_SIZE, sorted.length), n: sorted.length })}</span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" icon disabled={pageSafe <= 1} onClick={() => setPageNum((p) => p - 1)} aria-label={t('work.prevPage')}><ChevronLeft size={16} /></Button>
                    <span className="px-1.5 font-medium text-ink">{t('work.pageOf', { a: pageSafe, b: totalPages })}</span>
                    <Button size="sm" variant="ghost" icon disabled={pageSafe >= totalPages} onClick={() => setPageNum((p) => p + 1)} aria-label={t('work.nextPage')}><ChevronRight size={16} /></Button>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {STATUSES.map((s) => <BoardColumn key={s} status={s} items={sorted.filter((w) => w.status === s)} />)}
            </div>
          )}

          <p className="mt-4 px-1 text-[12px] text-muted">{t('work.alertHelp', { h: settings.maxHours })}</p>
        </>
      )}
    </>
  );
}

function StatusSelect({ w }: { w: WorkItem }) {
  const t = useT();
  const upsert = useStore((s) => s.upsert);
  if (IS_READONLY) return <Pill tone={STATUS_TONE[w.status]}>{t('st.' + w.status)}</Pill>;
  return (
    <select
      value={w.status}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => { e.stopPropagation(); upsert('work', { id: w.id, status: e.target.value as Status }); }}
      className={cx('cursor-pointer appearance-none rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold tracking-wide outline-none transition hover:brightness-95', TONES[STATUS_TONE[w.status]])}
    >
      {STATUSES.map((s) => <option key={s} value={s}>{t('st.' + s)}</option>)}
    </select>
  );
}

function Row({ w }: { w: WorkItem }) {
  const t = useT(); const lang = useLang();
  const settings = useStore((s) => s.settings);
  const open = useUI((s) => s.open);
  const alert = alertOf(w, settings);
  const sb = isOpen(w) && w.due ? startBy(w, settings.maxHours) : '';
  return (
    <tr onClick={() => open({ kind: 'work', id: w.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-surface-2">
      <td className="min-w-[190px] px-3.5 py-3 align-top">
        <div className="font-semibold text-ink">{w.title}</div>
        <div className="mt-1 flex items-center gap-1.5"><CourseChip id={w.courseId} /><span className="text-[11px] text-muted">{t('ty.' + w.type)}</span></div>
      </td>
      <td className="min-w-[150px] whitespace-nowrap px-3.5 py-3 align-top">
        {w.due ? (
          <>
            <div className="text-ink">{fmt(w.due, lang)}</div>
            <div className="text-[11.5px] text-muted">{rel(w.due, t)}{sb && <> · {t('work.startBy', { date: fmt(sb, lang) })}</>}</div>
          </>
        ) : <span className="text-muted">—</span>}
      </td>
      <td className="px-3.5 py-3 text-center align-top">{w.estH || '—'}</td>
      <td className="px-3.5 py-3 text-center align-top">{w.weight != null ? `${w.weight}%` : '—'}</td>
      <td className="px-3.5 py-3 align-top"><Pill tone={PRI_TONE[w.priority]}>{t('pr.' + w.priority)}</Pill></td>
      <td className="px-3.5 py-3 align-top"><StatusSelect w={w} /></td>
      <td className="px-3.5 py-3 text-center align-top">{w.score != null ? `${w.score}%` : '—'}</td>
      <td className="px-3.5 py-3 align-top"><AlertPill alert={alert} /></td>
    </tr>
  );
}

function BoardColumn({ status, items }: { status: Status; items: WorkItem[] }) {
  const t = useT();
  const upsert = useStore((s) => s.upsert);
  const [page, setPage] = useState(1);
  const [over, setOver] = useState(false);
  useEffect(() => { setPage(1); }, [items.length, status]);
  const totalPages = Math.max(1, Math.ceil(items.length / BOARD_PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const pageItems = items.slice((pageSafe - 1) * BOARD_PAGE_SIZE, pageSafe * BOARD_PAGE_SIZE);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setOver(false);
    const id = e.dataTransfer.getData(DRAG_MIME);
    if (id) upsert('work', { id, status });
  };
  return (
    <div className="w-[260px] shrink-0" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
      <div className="mb-2.5 flex items-center gap-2 px-0.5"><h4 className="text-[12.5px] font-semibold text-muted">{t('st.' + status)}</h4><Pill tone="neutral">{items.length}</Pill></div>
      <div className={cx('flex min-h-[60px] flex-col gap-2.5 rounded-xl transition', over && 'bg-accent-soft outline-dashed outline-2 outline-accent/50')}>
        {items.length === 0
          ? <div className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[12px] text-muted">{t('work.boardEmpty')}</div>
          : pageItems.map((w) => <BoardCard key={w.id} w={w} />)}
      </div>
      {totalPages > 1 && (
        <div className="no-print mt-2 flex items-center justify-center gap-1">
          <Button size="sm" variant="ghost" icon disabled={pageSafe <= 1} onClick={() => setPage((p) => p - 1)} aria-label={t('work.prevPage')}><ChevronLeft size={14} /></Button>
          <span className="px-1 text-[11.5px] font-medium text-muted">{t('work.pageOf', { a: pageSafe, b: totalPages })}</span>
          <Button size="sm" variant="ghost" icon disabled={pageSafe >= totalPages} onClick={() => setPage((p) => p + 1)} aria-label={t('work.nextPage')}><ChevronRight size={14} /></Button>
        </div>
      )}
    </div>
  );
}

function BoardCard({ w }: { w: WorkItem }) {
  const t = useT(); const lang = useLang();
  const settings = useStore((s) => s.settings);
  const open = useUI((s) => s.open);
  const alert = alertOf(w, settings);
  return (
    <div
      draggable
      onDragStart={(e) => { e.dataTransfer.setData(DRAG_MIME, w.id); e.dataTransfer.effectAllowed = 'move'; }}
      onClick={() => open({ kind: 'work', id: w.id })}
      className="flex cursor-grab flex-col gap-2 rounded-xl border border-line bg-surface p-3 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop active:cursor-grabbing"
    >
      <div className="flex items-center justify-between gap-2"><CourseChip id={w.courseId} /><AlertPill alert={alert} /></div>
      <div className="text-[13px] font-semibold leading-snug">{w.title}</div>
      {w.due && <div className="text-[11.5px] text-muted">{fmt(w.due, lang)} · {rel(w.due, t)}</div>}
      <div className="flex items-center justify-between gap-2"><span className="text-[11.5px] text-muted">{hm(w.estH * 60)}</span><StatusSelect w={w} /></div>
    </div>
  );
}
