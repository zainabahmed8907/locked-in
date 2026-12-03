import { useEffect, useState } from 'react';
import { BookOpen, CalendarDays, CheckSquare, ChevronDown, ClipboardList, Clock, GraduationCap, LayoutDashboard, Lock, Menu, Moon, Plus, Search, Settings as Cog, Sun, Target, Timer as TimerIcon, X } from 'lucide-react';
import { useStore, useUI, PAGES, IS_DEMO, IS_READONLY, type ModalKind, type Page } from './store';
import { DEMO_BUY_URL } from './demo';
import { useT } from './i18n';
import { THEMES } from './defaults';
import { cx, Button, Card, Drawer, Kbd } from './components/ui';
import { Modals } from './components/Modals'; import { SearchPalette } from './components/SearchPalette'; import { SettingsDrawer } from './components/SettingsDrawer';
import { elapsedMs, tick, totalMs } from './timer';
import { useNavBadges } from './lib/navBadges';
import Dashboard from './pages/Dashboard'; import Courses from './pages/Courses'; import Work from './pages/Work'; import Tasks from './pages/Tasks'; import Calendar from './pages/Calendar'; import Timetable from './pages/Timetable'; import Exams from './pages/Exams'; import Focus from './pages/Focus'; import Grades from './pages/Grades'; import Kit from './pages/Kit';

const ICONS: Record<Exclude<Page, 'kit'>, any> = { dashboard: LayoutDashboard, courses: BookOpen, work: ClipboardList, tasks: CheckSquare, calendar: CalendarDays, timetable: Clock, exams: GraduationCap, focus: TimerIcon, grades: Target };
const VIEW: Record<Page, () => JSX.Element> = { dashboard: Dashboard, courses: Courses, work: Work, tasks: Tasks, calendar: Calendar, timetable: Timetable, exams: Exams, focus: Focus, grades: Grades, kit: Kit };

/** Applies dark/light mode, accent theme and <html lang>. */
function useTheme() {
  const { mode, theme, lang } = useStore((s) => s.settings);
  useEffect(() => {
    const apply = () => {
      const dark = mode === 'dark' || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const r = document.documentElement; r.dataset.mode = dark ? 'dark' : 'light'; r.lang = lang;
      const th = THEMES[theme] || THEMES.iris; r.style.setProperty('--accent', th.a); r.style.setProperty('--accent-2', th.b);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', th.a);
    };
    apply(); const mq = window.matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply);
  }, [mode, theme, lang]);
}
/** Keeps the focus timer running while the Focus page is not open (completes countdowns, updates the tab title). */
function TimerWatcher() {
  const running = useStore((s) => !!s.timer.startedAt);
  useEffect(() => {
    if (!running) { document.title = 'Locked In: Assignment & Study Planner'; return; }
    const i = setInterval(() => {
      tick(); const t = useStore.getState().timer; if (!t.startedAt) return;
      const ms = t.mode === 'stopwatch' ? elapsedMs(t) : Math.max(0, totalMs(t) - elapsedMs(t)); const s = Math.floor(ms / 1000);
      document.title = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} · Locked In`;
    }, 500);
    return () => clearInterval(i);
  }, [running]);
  return null;
}

/** Slim, dismissible-per-session strip shown on every page of the read-only demo-web build only. */
function DemoBanner() {
  const t = useT();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div className="no-print flex items-center justify-center gap-2.5 bg-accent-soft px-3 py-2 text-center text-[12px] font-medium text-ink">
      <span className="min-w-0 truncate">
        {t('demo.banner')} <a href={DEMO_BUY_URL} target="_blank" rel="noreferrer" className="font-semibold text-accent underline underline-offset-2">{t('demo.bannerCta')}</a>
      </span>
      <button onClick={() => setHidden(true)} aria-label={t('demo.dismiss')} className="shrink-0 text-muted hover:text-ink"><X size={14} /></button>
    </div>
  );
}

const navBase = 'relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium transition';
const navOff = 'text-muted hover:bg-accent-soft hover:text-ink';
const navOn = 'bg-gradient-to-br from-accent to-accent-2 text-white shadow-[0_8px_18px_-8px_var(--accent)]';

export default function App() {
  const ready = useStore((s) => s.ready); const load = useStore((s) => s.load);
  useEffect(() => { load(); }, [load]);
  useTheme();
  const page = useUI((s) => s.page); const go = useUI((s) => s.go); const { search, settings, setSearch, open, toast } = useUI(); const t = useT();
  const badges = useNavBadges();
  const d = useStore(); const { mode, name } = d.settings; const setS = d.setSettings; const [menu, setMenu] = useState(false); const [more, setMore] = useState(false);
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [setSearch]);
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('click', close); window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', onKey); };
  }, [menu]);
  if (!ready) return <div className="grid h-screen place-items-center"><div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-white"><Lock size={20} /></div></div>;

  const dark = document.documentElement.dataset.mode === 'dark'; const View = VIEW[page];
  const Nav = ({ p, onNavigate }: { p: Exclude<Page, 'kit'>; onNavigate?: () => void }) => {
    const Ic = ICONS[p]; const n = badges[p] || 0;
    return (
      <button className={cx(navBase, page === p ? navOn : navOff)} onClick={() => { go(p); onNavigate?.(); }} aria-label={n > 0 ? t('nav.badgeLabel', { page: t('nav.' + p), n }) : undefined}>
        <Ic size={19} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{t('nav.' + p)}</span>
        {n > 0 && <span aria-hidden className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold tabular-nums text-white">{n > 99 ? '99+' : n}</span>}
      </button>
    );
  };
  const Label = ({ children }: { children: string }) => <div className="px-3 pb-1 pt-3.5 text-[10.5px] font-semibold uppercase tracking-[.09em] text-muted">{children}</div>;
  const quick: [ModalKind, string, any][] = [['work', 'addWork', ClipboardList], ['task', 'addTask', CheckSquare], ['exam', 'addExam', GraduationCap], ['focus', 'addSession', TimerIcon], ['slot', 'addClass', Clock], ['course', 'addCourse', BookOpen]];
  const mobileMain = PAGES.slice(0, 4); const moreActive = more || !mobileMain.includes(page); const closeMore = () => setMore(false);

  return (
    <>
    {IS_READONLY && <DemoBanner />}
    <div className="grid min-h-screen desk:grid-cols-[248px_1fr] print:!grid-cols-1">
      {/* Sidebar (desktop) */}
      <aside className="no-print sticky top-0 hidden h-screen flex-col gap-1.5 overflow-y-auto border-r border-line bg-surface/80 px-3.5 pb-4 pt-5 backdrop-blur-xl desk:flex">
        <div className="flex items-center gap-3 px-2 pb-4"><div className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent-2 to-accent text-white shadow-[0_8px_20px_-6px_var(--accent)]"><Lock size={19} strokeWidth={2.6} /></div><div><b className="block text-[17px] leading-tight tracking-tight">Locked In</b><span className="text-[11px] text-muted">{t('tagline')}</span></div></div>
        <Nav p="dashboard" />
        <Label>{t('navPlan')}</Label><Nav p="courses" /><Nav p="work" /><Nav p="tasks" /><Nav p="calendar" /><Nav p="timetable" />
        <Label>{t('navStudy')}</Label><Nav p="exams" /><Nav p="focus" /><Nav p="grades" />
        <div className="mt-auto flex flex-col gap-1.5 pt-3">
          <button className={cx(navBase, navOff)} onClick={() => setSearch(true)}><Search size={19} /><span>{t('search')}</span><span className="ml-auto"><Kbd>Ctrl K</Kbd></span></button>
          <div className="flex items-center gap-2.5 rounded-2xl bg-surface-2 p-2.5">
            <div className="grid size-[34px] shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-2 to-accent text-[13px] font-semibold text-white">{(name || 'L').trim().charAt(0).toUpperCase()}</div>
            <div className="min-w-0 grow"><div className="truncate text-[13px] font-semibold">{name || t('student')}</div><div className="truncate text-[11px] text-muted">{d.settings.term || (IS_DEMO ? 'Demo' : 'Locked In')}</div></div>
            <Button variant="ghost" size="sm" icon onClick={() => useUI.getState().setSettings(true)} aria-label={t('settings')}><Cog size={18} /></Button>
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-[1400px] px-3.5 pb-24 pt-4.5 wide:px-9 desk:px-5.5 desk:pb-14 desk:pt-6.5 print:!max-w-none print:!p-0">
        {/* Top utility bar */}
        <div className="no-print mb-3.5 flex items-center justify-end gap-2.5">
          <button onClick={() => setSearch(true)} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2 text-muted shadow-card hover:border-accent/40 desk:min-w-[220px]"><Search size={17} /><span className="hidden grow text-left desk:block">{t('searchPlaceholderShort')}</span><span className="hidden desk:block"><Kbd>Ctrl K</Kbd></span></button>
          {!IS_READONLY && (
            <div className="relative">
              <Button variant="primary" onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}><Plus size={16} /><span className="hidden desk:inline">{t('new')}</span><ChevronDown size={14} /></Button>
              {menu && <Card tight className="absolute right-0 top-12 z-30 w-56 p-1.5">{quick.map(([k, l, Ic]) => <button key={k} className={cx(navBase, navOff)} onClick={() => { setMenu(false); open({ kind: k }); }}><Ic size={17} />{t(l)}</button>)}</Card>}
            </div>
          )}
          <Button icon onClick={() => setS({ mode: dark ? 'light' : 'dark' })} aria-label={t('toggleDarkMode')} title={t(mode)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</Button>
          <Button icon className="desk:hidden" onClick={() => useUI.getState().setSettings(true)} aria-label={t('settings')}><Cog size={18} /></Button>
        </div>
        <View key={page} />
      </main>

      {/* Bottom nav (mobile): first 4 pages + a More button that opens the full nav drawer */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex items-stretch gap-0.5 border-t border-line bg-surface/90 px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl desk:hidden">
        {mobileMain.map((p) => {
          const Ic = ICONS[p as Exclude<Page, 'kit'>]; const n = badges[p as Exclude<Page, 'kit'>] || 0;
          return (
            <button key={p} onClick={() => go(p)} className={cx('flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-medium', page === p ? 'bg-accent-soft text-accent' : 'text-muted')} aria-label={n > 0 ? t('nav.badgeLabel', { page: t('nav.' + p), n }) : undefined}>
              <span className="relative">
                <Ic size={20} />
                {n > 0 && <span aria-hidden className="absolute -right-1.5 -top-1.5 grid size-4 min-w-4 place-items-center rounded-full bg-danger px-0.5 text-[10px] font-bold tabular-nums text-white">{n > 99 ? '99+' : n}</span>}
              </span>
              <span className="max-w-full truncate">{t('nav.' + p)}</span>
            </button>
          );
        })}
        <button onClick={() => setMore(true)} aria-label={t('more')} className={cx('flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-medium', moreActive ? 'bg-accent-soft text-accent' : 'text-muted')}><Menu size={20} /><span className="max-w-full truncate">{t('more')}</span></button>
      </nav>
      {more && (
        <Drawer
          side="left"
          onClose={closeMore}
          header={<div className="flex items-center gap-3"><div className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent-2 to-accent text-white shadow-[0_8px_20px_-6px_var(--accent)]"><Lock size={19} strokeWidth={2.6} /></div><div><b className="block text-[17px] leading-tight tracking-tight">Locked In</b><span className="text-[11px] text-muted">{t('tagline')}</span></div></div>}
        >
          <div className="flex flex-col gap-1.5">
            <Nav p="dashboard" onNavigate={closeMore} />
            <Label>{t('navPlan')}</Label>
            <Nav p="courses" onNavigate={closeMore} /><Nav p="work" onNavigate={closeMore} /><Nav p="tasks" onNavigate={closeMore} /><Nav p="calendar" onNavigate={closeMore} /><Nav p="timetable" onNavigate={closeMore} />
            <Label>{t('navStudy')}</Label>
            <Nav p="exams" onNavigate={closeMore} /><Nav p="focus" onNavigate={closeMore} /><Nav p="grades" onNavigate={closeMore} />
          </div>
        </Drawer>
      )}

      <Modals />{search && <SearchPalette />}{settings && <SettingsDrawer />}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[80] flex -translate-x-1/2 animate-pop items-center gap-3 rounded-full bg-ink px-5 py-2.5 font-medium text-bg shadow-pop desk:bottom-7">
          <span>{toast.msg}</span>
          {toast.href && <a href={toast.href} target="_blank" rel="noreferrer" className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold underline-offset-2 hover:underline">{toast.label}</a>}
        </div>
      )}
      <TimerWatcher />
    </div>
    </>
  );
}
