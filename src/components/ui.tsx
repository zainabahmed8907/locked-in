/**
 * Shared UI primitives (Tailwind v4). Every module builds ONLY from these + Tailwind utilities.
 * Colours come from theme tokens (bg-surface, text-ink, border-line, bg-accent ...) so light/dark/themes work automatically.
 * Course colours use the CSS variable --h (hue) via `style={{'--h': hue}}`; see <CourseChip/> and hueOf().
 */
import { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef, useEffect } from 'react';
import { Check, Star, X } from 'lucide-react';
import { useStore } from '../store';
import { useT } from '../i18n';
import { COURSE_HUES } from '../defaults';
import type { Course } from '../types';
import { diffDays, todayIso } from '../utils';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
export const hueOf = (c?: Course) => (c ? COURSE_HUES[c.hue % COURSE_HUES.length] : 230);
const H = (h: number) => ({ ['--h' as any]: h }) as CSSProperties;

/* ---------- Button ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg'; icon?: boolean };
export function Button({ variant = 'default', size = 'md', icon, className, ...p }: BtnProps) {
  const v = {
    default: 'border-line bg-surface text-ink hover:border-accent/40 hover:bg-surface-2',
    primary: 'border-transparent bg-gradient-to-br from-accent to-accent-2 text-white shadow-[0_10px_22px_-10px_var(--accent)] hover:brightness-105',
    ghost: 'border-transparent bg-transparent hover:bg-accent-soft',
    danger: 'border-line bg-surface text-danger hover:border-danger hover:bg-danger-soft',
  }[variant];
  const s = { sm: icon ? 'p-1.5 rounded-[10px]' : 'px-3 py-1.5 text-[12.5px] rounded-[10px]', md: icon ? 'p-2.5 aspect-square' : 'px-4 py-2 text-sm', lg: icon ? 'p-3 aspect-square rounded-2xl' : 'px-6 py-3 text-[15px] rounded-2xl' }[size];
  return <button type="button" {...p} className={cx('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border font-medium transition active:scale-[.97] disabled:pointer-events-none disabled:opacity-50', v, s, className)} />;
}

/* ---------- Card ---------- */
export function Card({ tight, flat, className, children, ...p }: { tight?: boolean; flat?: boolean; className?: string; children?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={cx('min-w-0 rounded-card border border-line bg-surface', tight ? 'p-3.5' : 'p-5', !flat && 'shadow-card', className)}>{children}</div>;
}
export function CardHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return <div className="mb-3.5 flex items-center gap-2.5"><h3 className="grow text-[15px] font-semibold">{title}</h3>{children}</div>;
}

/* ---------- Pill / Chip / Dot ---------- */
export type Tone = 'neutral' | 'danger' | 'warn' | 'ok' | 'info' | 'accent';
export const TONES: Record<Tone, string> = { neutral: 'bg-neutral-soft text-muted', danger: 'bg-danger-soft text-danger', warn: 'bg-warn-soft text-warn', ok: 'bg-ok-soft text-ok', info: 'bg-info-soft text-info', accent: 'bg-accent-soft text-accent' };
export function Pill({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide', TONES[tone], className)}>{children}</span>;
}
export function Dot({ hue, className }: { hue: number; className?: string }) { return <i style={H(hue)} className={cx('inline-block size-2.5 shrink-0 rounded-full bg-[hsl(var(--h)_75%_58%)]', className)} />; }
export function useCourse(id: string) { return useStore((s) => s.courses.find((c) => c.id === id)); }
export function CourseChip({ id, full }: { id: string; full?: boolean }) {
  const c = useCourse(id); const h = hueOf(c);
  return (
    <span style={H(h)} className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-lg bg-[hsl(var(--h)_90%_93%)] px-2 py-0.5 text-[11.5px] font-semibold text-[hsl(var(--h)_60%_28%)] dark:bg-[hsl(var(--h)_38%_24%)] dark:text-[hsl(var(--h)_85%_82%)]">
      <Dot hue={h} /><span className="truncate">{c ? (full ? c.name : c.code || c.name) : '—'}</span>
    </span>
  );
}

/* ---------- Form controls ---------- */
export const ctl = 'w-full min-h-10 rounded-xl border border-line bg-surface px-3 py-2 outline-none transition focus:border-accent focus:ring-[3px] focus:ring-accent/15';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { sm?: boolean }>(({ sm, className, ...p }, r) => <input ref={r} {...p} className={cx(ctl, sm && 'min-h-8 rounded-[10px] px-2.5 py-1 text-[12.5px]', className)} />);
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { sm?: boolean }>(({ sm, className, ...p }, r) => <select ref={r} {...p} className={cx(ctl, 'select-chevron cursor-pointer appearance-none pr-8', sm && 'min-h-8 rounded-[10px] py-1 pl-2.5 text-[12.5px]', className)} />);
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, r) => <textarea ref={r} {...p} className={cx(ctl, 'min-h-[70px] resize-y', className)} />);
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-col gap-1.5', className)}><label className="text-xs font-semibold text-muted">{label}</label>{children}</div>;
}
export function CourseSelect({ value, onChange, none, className, sm }: { value: string; onChange: (v: string) => void; none?: string; className?: string; sm?: boolean }) {
  const courses = useStore((s) => s.courses);
  return <Select sm={sm} className={className} value={value} onChange={(e) => onChange(e.target.value)}>{none != null && <option value="">{none}</option>}{courses.map((c) => <option key={c.id} value={c.id}>{c.code ? `${c.code} · ${c.name}` : c.name}</option>)}</Select>;
}
export function ExamSelect({ courseId, value, onChange, none, className, sm }: { courseId: string; value: string; onChange: (v: string) => void; none?: string; className?: string; sm?: boolean }) {
  const exams = useStore((s) => s.exams);
  const today = todayIso();
  const list = exams.filter((e) => (!courseId || e.courseId === courseId) && diffDays(e.date, today) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  return <Select sm={sm} className={className} value={value} onChange={(e) => onChange(e.target.value)}>{none != null && <option value="">{none}</option>}{list.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</Select>;
}
export function HueSwatches({ value, onChange }: { value: number; onChange: (h: number) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {COURSE_HUES.map((h, i) => (
        <button key={i} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={value === i} onClick={() => onChange(i)} className={cx('grid size-9 shrink-0 place-items-center rounded-full border-[3px] transition', value === i ? 'border-ink' : 'border-transparent hover:border-line')} style={{ background: `hsl(${h} 75% 58%)` }}>
          {value === i && <Check size={15} className="text-white" strokeWidth={3} />}
        </button>
      ))}
    </div>
  );
}
export function Seg<T extends string>({ value, onChange, items, sm }: { value: T; onChange: (v: T) => void; items: [T, ReactNode][]; sm?: boolean }) {
  return (
    <div className="lg:inline-flex gap-0.5 rounded-[13px] border border-line bg-surface-2 p-1 lg:w-fit w-full">
      {items.map(([k, l]) => <button key={k} type="button" onClick={() => onChange(k)} className={cx('flex items-center gap-1.5 rounded-[10px] font-medium transition', sm ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-[13px]', value === k ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink')}>{l}</button>)}
    </div>
  );
}
export function Check2({ on, onClick, label, readOnly }: { on: boolean; onClick: () => void; label?: string; readOnly?: boolean }) {
  const cls = cx('grid size-[22px] shrink-0 place-items-center rounded-lg border-2 p-0', on ? 'border-ok bg-ok text-white' : 'border-line bg-surface text-transparent');
  if (readOnly) return <span role="checkbox" aria-checked={on} aria-readonly aria-label={label} className={cls}><Check size={14} strokeWidth={3} /></span>;
  return <button type="button" aria-pressed={on} aria-label={label} onClick={(e) => { e.stopPropagation(); onClick(); }} className={cx(cls, 'transition', on && 'scale-[1.03]', !on && 'hover:border-accent')}><Check size={14} strokeWidth={3} /></button>;
}
export function Stars({ value, onChange }: { value: number | null; onChange?: (n: number | null) => void }) {
  const t = useT();
  return (
    <span className="inline-flex gap-0.5" aria-hidden={!onChange || undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" tabIndex={onChange ? 0 : -1} aria-label={onChange ? t('starsLabel', { n }) : undefined} onClick={() => onChange?.(value === n ? null : n)} className={cx('p-px', (value || 0) >= n ? 'text-amber-500' : 'text-line', onChange ? 'cursor-pointer' : 'cursor-default')}>
          <Star size={16} fill={(value || 0) >= n ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  );
}

/* ---------- Charts ---------- */
export function Ring({ pct, size = 84, stroke = 9, color, trackColor, children }: { pct: number; size?: number; stroke?: number; color?: string; trackColor?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor || 'var(--surface-2)'} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color || 'var(--accent)'} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute text-center leading-tight">{children}</div>
    </div>
  );
}
export function Donut({ parts, size = 130, stroke = 18, children }: { parts: { v: number; color: string }[]; size?: number; stroke?: number; children?: ReactNode }) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1, r = (size - stroke) / 2, c = 2 * Math.PI * r; let off = 0;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        {parts.filter((p) => p.v > 0).map((p, i) => { const len = (p.v / total) * c; const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-off} strokeLinecap="round" />; off += len; return el; })}
      </svg>
      <div className="absolute text-center leading-tight">{children}</div>
    </div>
  );
}
export function Bar({ pct, tone }: { pct: number; tone?: 'ok' | 'danger' | 'warn' }) {
  const g = { ok: 'from-green-500 to-green-300', danger: 'from-red-500 to-orange-400', warn: 'from-amber-500 to-amber-300' }[tone || 'ok' as 'ok'];
  return <div className="relative h-2 overflow-hidden rounded-full bg-surface-2"><i className={cx('block h-full rounded-full bg-gradient-to-r transition-[width] duration-500', tone ? g : 'from-accent to-accent-2')} style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%` }} /></div>;
}
export function StackBar({ segments, className }: { segments: { pct: number; className?: string; style?: CSSProperties }[]; className?: string }) {
  return (
    <div className={cx('flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2', className)}>
      {segments.map((s, i) => s.pct > 0.001 && <div key={i} className={cx('h-full', s.className)} style={{ width: `${Math.max(0, Math.min(100, s.pct))}%`, ...s.style }} />)}
    </div>
  );
}

/* ---------- Layout bits ---------- */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center gap-3"><div className="min-w-0 grow"><h1 className="text-2xl font-bold leading-tight tracking-tight desk:text-[26px]">{title}</h1>{sub && <div className="mt-0.5 text-[13px] text-muted">{sub}</div>}</div>{children}</div>;
}
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-2.5 px-5 py-11 text-center text-muted"><div className="grid size-16 place-items-center rounded-[22px] bg-accent-soft text-accent">{icon}</div><h3 className="font-semibold text-ink">{title}</h3>{text && <p className="max-w-sm">{text}</p>}{action}</div>;
}
export function Banner({ tone = 'warn', children, action }: { tone?: 'warn' | 'danger' | 'info'; children: ReactNode; action?: ReactNode }) {
  const t = { warn: 'bg-warn-soft text-warn', danger: 'bg-danger-soft text-danger', info: 'bg-info-soft text-info' }[tone];
  return <div className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 text-[13px] font-medium', t)}>{children}{action}</div>;
}
export function Kbd({ children }: { children: ReactNode }) { return <kbd className="rounded-md font-sans border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-semibold text-muted">{children}</kbd>; }

/* ---------- Overlays ---------- */
export function Modal({ title, onClose, children, footer, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const t = useT();
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] grid animate-fade place-items-center bg-[rgba(15,12,40,.5)] p-5 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal className={cx('max-h-[calc(100vh-40px)] w-full animate-pop overflow-auto rounded-3xl border border-line bg-surface shadow-pop', wide ? 'max-w-[760px]' : 'max-w-[620px]')}>
        <div className="flex items-center gap-3 px-6 pb-2 pt-5"><h3 className="grow text-lg font-semibold">{title}</h3><Button variant="ghost" size="sm" icon onClick={onClose} aria-label={t('close')}><X size={18} /></Button></div>
        <div className="flex flex-col gap-3.5 px-6 pb-2 pt-3">{children}</div>
        {footer && <div className="flex justify-end gap-2.5 px-6 pb-5.5 pt-4">{footer}</div>}
      </div>
    </div>
  );
}
export function Drawer({ title, header, onClose, children, side = 'right' }: { title?: string; header?: ReactNode; onClose: () => void; children: ReactNode; side?: 'left' | 'right' }) {
  const t = useT();
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  const left = side === 'left';
  return (
    <>
      <div className="fixed inset-0 z-[60] animate-fade bg-[rgba(15,12,40,.35)]" onMouseDown={onClose} />
      <aside className={cx('fixed inset-y-0 z-[61] w-[min(460px,100%)] overflow-y-auto bg-surface px-6 pb-10 pt-5.5 shadow-pop', left ? 'left-0 animate-slide-left border-r border-line' : 'right-0 animate-slide border-l border-line')}>
        <div className="mb-2 flex items-center">{header ? <div className="grow">{header}</div> : <h2 className="grow text-xl font-bold">{title}</h2>}<Button variant="ghost" size="sm" icon onClick={onClose} aria-label={t('close')}><X size={18} /></Button></div>
        {children}
      </aside>
    </>
  );
}
export function DrawerSection({ title, children }: { title: string; children: ReactNode }) { return <section><h4 className="mb-2.5 mt-6 text-[11px] font-semibold uppercase tracking-[.09em] text-muted">{title}</h4>{children}</section>; }
