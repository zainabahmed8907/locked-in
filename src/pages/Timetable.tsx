import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { useStore, useUI, IS_READONLY } from '../store';
import { useLang, useT } from '../i18n';
import type { Slot } from '../types';
import { dayName, dow, todayIso, toMin } from '../utils';
import { Button, Card, Empty, PageHead, cx, hueOf, useCourse } from '../components/ui';

const pad2 = (n: number) => String(n).padStart(2, '0');
const toHHMM = (min: number) => `${pad2(Math.floor(min / 60) % 24)}:${pad2(((min % 60) + 60) % 60)}`;
const PX_PER_MIN = 56 / 60;

function layoutDay(slots: Slot[]) {
  const sorted = [...slots].sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
  const result: { slot: Slot; lane: number; lanes: number }[] = [];
  let cluster: Slot[] = [];
  let clusterEnd = -1;
  const flush = () => {
    if (!cluster.length) return;
    const laneEnds: number[] = [];
    const assigned: { slot: Slot; lane: number }[] = [];
    for (const s of cluster) {
      const sMin = toMin(s.start);
      let lane = laneEnds.findIndex((end) => end <= sMin);
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(toMin(s.end)); } else laneEnds[lane] = toMin(s.end);
      assigned.push({ slot: s, lane });
    }
    for (const a of assigned) result.push({ slot: a.slot, lane: a.lane, lanes: laneEnds.length });
    cluster = []; clusterEnd = -1;
  };
  for (const s of sorted) {
    const sMin = toMin(s.start), eMin = toMin(s.end);
    if (cluster.length && sMin >= clusterEnd) flush();
    cluster.push(s);
    clusterEnd = Math.max(clusterEnd, eMin);
  }
  flush();
  return result;
}

export default function Timetable() {
  const t = useT(); const lang = useLang();
  const slots = useStore((s) => s.slots);
  const settings = useStore((s) => s.settings);
  const open = useUI((s) => s.open);
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 60000); return () => clearInterval(i); }, []);

  const totalHours = slots.reduce((a, s) => a + (toMin(s.end) - toMin(s.start)) / 60, 0);
  const showWeekend = settings.showWeekend || slots.some((s) => s.day >= 5);
  const days = showWeekend ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4];
  const todayDow = dow(todayIso());

  const starts = slots.map((s) => toMin(s.start));
  const ends = slots.map((s) => toMin(s.end));
  const axisStart = Math.min(8 * 60, ...(starts.length ? starts : [8 * 60]));
  const axisEnd = Math.max(17 * 60, ...(ends.length ? ends : [17 * 60]));
  const firstHour = Math.floor(axisStart / 60);
  const lastHour = Math.ceil(axisEnd / 60);
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => firstHour + i);
  const gridHeight = (axisEnd - axisStart) * PX_PER_MIN;

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const byDay = useMemo(() => {
    const m: Record<number, Slot[]> = {};
    for (const s of slots) (m[s.day] ||= []).push(s);
    return m;
  }, [slots]);

  const handleEmptyClick = (day: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (IS_READONLY) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rawMin = axisStart + (e.clientY - rect.top) / PX_PER_MIN;
    const start = Math.max(0, Math.round(rawMin / 30) * 30);
    open({ kind: 'slot', preset: { day, start: toHHMM(start), end: toHHMM(start + 90) } });
  };

  return (
    <>
      <PageHead title={t('nav.timetable')} sub={t('timetable.summary', { n: slots.length, h: totalHours.toFixed(1) })}>
        {!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'slot' })}><Plus size={16} />{t('addClass')}</Button>}
      </PageHead>

      {slots.length === 0 && (
        <Card className="mb-4"><Empty icon={<CalendarClock size={28} />} title={t('timetable.emptyTitle')} text={t('timetable.emptyText')} action={!IS_READONLY && <Button variant="primary" onClick={() => open({ kind: 'slot' })}>{t('addClass')}</Button>} /></Card>
      )}

      <Card className="overflow-x-auto !p-0">
        <div style={{ minWidth: showWeekend ? 900 : 760 }}>
          <div className="grid border-b border-line" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
            <div />
            {days.map((d) => (
              <div key={d} className={cx('py-2.5 text-center text-[13px] font-semibold', d === todayDow ? 'bg-accent-soft text-accent' : 'text-ink')}>{dayName(d, lang, 'short')}</div>
            ))}
          </div>
          <div className="relative grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)`, height: gridHeight }}>
            <div className="relative">
              {hours.map((h) => <div key={h} className="absolute right-2 -translate-y-1/2 text-[10.5px] text-muted" style={{ top: (h * 60 - axisStart) * PX_PER_MIN }}>{pad2(h % 24)}:00</div>)}
            </div>
            {days.map((d) => (
              <div key={d} onClick={(e) => handleEmptyClick(d, e)} className={cx('relative border-l border-line', !IS_READONLY && 'cursor-pointer', d === todayDow && 'bg-accent-soft/30')}>
                {hours.map((h) => <div key={h} className="absolute inset-x-0 border-t border-line" style={{ top: (h * 60 - axisStart) * PX_PER_MIN }} />)}
                {d === todayDow && nowMin >= axisStart && nowMin <= axisEnd && (
                  <div className="absolute inset-x-0 z-10 border-t-2 border-danger" style={{ top: (nowMin - axisStart) * PX_PER_MIN }}>
                    <span className="absolute -left-1 -top-1 size-2 rounded-full bg-danger" />
                  </div>
                )}
                {layoutDay(byDay[d] || []).map(({ slot, lane, lanes }) => <SlotBlock key={slot.id} slot={slot} lane={lane} lanes={lanes} axisStart={axisStart} />)}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {!IS_READONLY && <p className="mt-3.5 px-1 text-[12px] text-muted">{t('timetable.hint')}</p>}
    </>
  );
}

function SlotBlock({ slot, lane, lanes, axisStart }: { slot: Slot; lane: number; lanes: number; axisStart: number }) {
  const t = useT();
  const course = useCourse(slot.courseId); const h = hueOf(course);
  const open = useUI((s) => s.open);
  const top = (toMin(slot.start) - axisStart) * PX_PER_MIN;
  const height = Math.max(20, (toMin(slot.end) - toMin(slot.start)) * PX_PER_MIN - 2);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); open({ kind: 'slot', id: slot.id }); }}
      style={{ ['--h' as any]: h, top, height, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}
      className="absolute overflow-hidden rounded-md border-l-[4px] border-[hsl(var(--h)_60%_50%)] bg-[hsl(var(--h)_90%_93%)] px-2 py-1 text-left transition hover:brightness-95 dark:bg-[hsl(var(--h)_35%_24%)]"
    >
      <div className="truncate text-[11.5px] font-bold text-[hsl(var(--h)_50%_25%)] dark:text-[hsl(var(--h)_85%_85%)]">{course?.name}</div>
      <div className="truncate text-[10.5px] text-[hsl(var(--h)_45%_35%)] dark:text-[hsl(var(--h)_70%_75%)]">{slot.start}–{slot.end} · {slot.room}</div>
      {height > 52 && <div className="truncate text-[10px] text-[hsl(var(--h)_45%_35%)] opacity-80 dark:text-[hsl(var(--h)_70%_75%)]">{t('sk.' + slot.kind)}</div>}
    </button>
  );
}
