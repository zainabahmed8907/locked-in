import { useStore, useUI, IS_READONLY } from './store';
import { tr } from './i18n';
import { todayIso } from './utils';
import { DEMO_BUY_URL } from './demo';

export const elapsedMs = (t = useStore.getState().timer) => t.accMs + (t.startedAt ? Date.now() - t.startedAt : 0);
export const totalMs = (t = useStore.getState().timer) => (t.mode === 'stopwatch' ? Infinity : t.minutes * 60000);
export function beep() {
  try {
    const C = window.AudioContext || (window as any).webkitAudioContext; const ctx = new C();
    [0, 0.28, 0.56].forEach((d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); const t0 = ctx.currentTime + d; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22); o.start(t0); o.stop(t0 + 0.25); });
    setTimeout(() => ctx.close(), 1500);
  } catch { /* ignore */ }
}
export function logSession(mins: number) {
  const s = useStore.getState(); const t = s.timer; if (mins < 1) return false;
  s.upsert('focus', { date: todayIso(), courseId: t.courseId, examId: t.examId, minutes: Math.round(mins), note: t.note, rating: null }); return true;
}
export const reset = () => useStore.getState().setTimer({ startedAt: null, accMs: 0 });
export function start() { const s = useStore.getState(); if (!s.timer.startedAt) s.setTimer({ startedAt: Date.now() }); }
export function pause() { const s = useStore.getState(); const t = s.timer; if (t.startedAt) s.setTimer({ accMs: t.accMs + (Date.now() - t.startedAt), startedAt: null }); }
export function finish() {
  const s = useStore.getState(); const lang = s.settings.lang; const ms = elapsedMs(s.timer);
  if (IS_READONLY) { reset(); useUI.getState().say(tr(lang, 'demo.readonlyToast'), { label: tr(lang, 'demo.bannerCta'), href: DEMO_BUY_URL }); return; }
  const ok = s.timer.mode === 'short' || s.timer.mode === 'long' ? false : logSession(ms / 60000);
  reset(); useUI.getState().say(ok ? tr(lang, 'sessionLogged', { n: Math.max(1, Math.round(ms / 60000)) }) : tr(lang, 'timerReset'));
}
/** called every second by <TimerWatcher/>: completes countdowns even when the page is not open */
export function tick() {
  const s = useStore.getState(); const t = s.timer; if (!t.startedAt || t.mode === 'stopwatch') return;
  if (elapsedMs(t) >= totalMs(t)) {
    const lang = s.settings.lang;
    if (t.mode === 'focus') { logSession(t.minutes); useUI.getState().say(tr(lang, 'focusDone', { n: t.minutes })); } else useUI.getState().say(tr(lang, 'breakDone'));
    if (s.settings.sound) beep(); reset();
  }
}
