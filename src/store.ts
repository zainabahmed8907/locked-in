import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import { defaultTimer, emptyData, normalize } from './defaults';
import type { Data, Settings, Timer } from './types';
import { uid } from './utils';
import { tr } from './i18n';
import { DEMO_BUY_URL } from './demo';

declare const __DEMO__: boolean;
declare const __READONLY__: boolean;
export const IS_DEMO = typeof __DEMO__ !== 'undefined' && __DEMO__;
/** true only in the `demo-web` build: the read-only Netlify preview linked from the Etsy listing. */
export const IS_READONLY = typeof __READONLY__ !== 'undefined' && __READONLY__;
const KEY = IS_DEMO ? 'lockedin-demo-v1' : 'lockedin-blank-v1';
/** settings fields a buyer may still change while browsing the read-only demo. */
const READONLY_SETTINGS_KEYS: (keyof Settings)[] = ['mode', 'theme', 'lang', 'showWeekend'];

let lastReadonlyToast = 0;
function readonlyBlocked() {
  const now = Date.now();
  if (now - lastReadonlyToast < 1500) return;
  lastReadonlyToast = now;
  const lang = useStore.getState().settings.lang;
  useUI.getState().say(tr(lang, 'demo.readonlyToast'), { label: tr(lang, 'demo.bannerCta'), href: DEMO_BUY_URL });
}

type Coll = 'courses' | 'work' | 'tasks' | 'exams' | 'focus' | 'slots';
interface S extends Data {
  ready: boolean;
  load: () => Promise<void>;
  upsert: <K extends Coll>(k: K, item: Partial<Data[K][number]> & { id?: string }) => string;
  remove: (k: Coll, id: string) => void;
  setSettings: (p: Partial<Settings>) => void;
  setTimer: (p: Partial<Timer>) => void;
  setWelcomed: () => void;
  replaceAll: (d: Data) => void;
  resetAll: () => void;
}
const pick = (s: S): Data => ({ v: 1, courses: s.courses, work: s.work, tasks: s.tasks, exams: s.exams, focus: s.focus, slots: s.slots, settings: s.settings, timer: s.timer, welcomed: s.welcomed });

async function read(): Promise<any> {
  try { const v = await idbGet(KEY); if (v) return v; } catch { /* fall through */ }
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch { /* ignore */ }
  return null;
}
async function write(d: Data) {
  try { await idbSet(KEY, d); } catch { /* ignore */ }
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* quota */ }
}

export const useStore = create<S>((set, get) => ({
  ...emptyData(), ready: false,
  load: async () => {
    let raw = await read();
    if (!raw && IS_DEMO) { const m = await import('./demo'); raw = m.makeDemo(); }
    const d = normalize(raw); set({ ...d, ready: true });
  },
  upsert: (k, item) => {
    const id = item.id || uid();
    if (IS_READONLY) { readonlyBlocked(); return id; }
    set((s) => {
      const list = s[k] as any[]; const i = list.findIndex((x) => x.id === id);
      const next = i >= 0 ? list.map((x, j) => (j === i ? { ...x, ...item, id } : x)) : [...list, { ...item, id }];
      return { [k]: next } as any;
    });
    return id;
  },
  remove: (k, id) => {
    if (IS_READONLY) { readonlyBlocked(); return; }
    set((s) => {
      const out: any = { [k]: (s[k] as any[]).filter((x) => x.id !== id) };
      if (k === 'courses') {
        out.work = s.work.filter((w) => w.courseId !== id); out.exams = s.exams.filter((e) => e.courseId !== id); out.slots = s.slots.filter((x) => x.courseId !== id);
        out.tasks = s.tasks.map((t) => (t.courseId === id ? { ...t, courseId: '' } : t)); out.focus = s.focus.map((f) => (f.courseId === id ? { ...f, courseId: '' } : f));
      }
      if (k === 'exams') out.focus = s.focus.map((f) => (f.examId === id ? { ...f, examId: '' } : f));
      return out;
    });
  },
  setSettings: (p) => set((s) => {
    if (IS_READONLY) {
      const filtered: Partial<Settings> = {};
      for (const key of READONLY_SETTINGS_KEYS) if (key in p) (filtered as any)[key] = (p as any)[key];
      return { settings: { ...s.settings, ...filtered } };
    }
    return { settings: { ...s.settings, ...p } };
  }),
  setTimer: (p) => set((s) => ({ timer: { ...s.timer, ...p } })),
  setWelcomed: () => set({ welcomed: true }),
  replaceAll: (d) => { if (IS_READONLY) { readonlyBlocked(); return; } set({ ...normalize(d) }); },
  resetAll: () => {
    if (IS_READONLY) { readonlyBlocked(); return; }
    const e = emptyData(); set({ ...e, settings: { ...e.settings, lang: get().settings.lang, theme: get().settings.theme, mode: get().settings.mode } });
  },
}));

let timer: any;
useStore.subscribe((s) => { if (!s.ready) return; clearTimeout(timer); timer = setTimeout(() => write(pick(s)), 300); });
window.addEventListener('beforeunload', () => { const s = useStore.getState(); if (s.ready) write(pick(s)); });
export { defaultTimer };

// ---------- UI store ----------
export type Page = 'dashboard' | 'courses' | 'work' | 'tasks' | 'calendar' | 'timetable' | 'exams' | 'focus' | 'grades' | 'kit';
/** pages shown in navigation. 'kit' (component showcase) is reachable at #kit only. */
export const PAGES: Page[] = ['dashboard', 'courses', 'work', 'tasks', 'calendar', 'timetable', 'exams', 'focus', 'grades'];
export type ModalKind = 'course' | 'work' | 'task' | 'exam' | 'focus' | 'slot';
export interface ModalState { kind: ModalKind; id?: string; preset?: Record<string, any> }
export interface Toast { msg: string; label?: string; href?: string }
interface U {
  page: Page; modal: ModalState | null; search: boolean; settings: boolean; confirm: { msg: string; ok: () => void } | null; toast: Toast | null; focusHint: Record<string, any> | null;
  go: (p: Page) => void; open: (m: ModalState | null) => void; setSearch: (b: boolean) => void; setSettings: (b: boolean) => void;
  ask: (msg: string, ok: () => void) => void; closeAsk: () => void; say: (m: string, action?: { label: string; href: string }) => void;
}
const fromHash = (): Page => { const h = location.hash.replace('#', '') as Page; return PAGES.includes(h) || h === 'kit' ? h : 'dashboard'; };
let tt: any;
export const useUI = create<U>((set) => ({
  page: fromHash(), modal: null, search: false, settings: false, confirm: null, toast: null, focusHint: null,
  go: (p) => { location.hash = p; set({ page: p, search: false, settings: false }); window.scrollTo({ top: 0 }); },
  // in the read-only demo there is no edit/detail view to open, so clicking a row simply does nothing
  open: (m) => { if (IS_READONLY && m) return; set({ modal: m, search: false }); },
  setSearch: (b) => set({ search: b }), setSettings: (b) => set({ settings: b }),
  ask: (msg, ok) => set({ confirm: { msg, ok } }), closeAsk: () => set({ confirm: null }),
  say: (m, action) => { set({ toast: { msg: m, ...action } }); clearTimeout(tt); tt = setTimeout(() => set({ toast: null }), action ? 3600 : 2200); },
}));
window.addEventListener('hashchange', () => useUI.setState({ page: fromHash() }));
(window as any).__li = useStore;
(window as any).__lu = useUI;
