import { useRef } from 'react';
import { Download, FileSpreadsheet, Printer, Sparkles, Trash2, Upload } from 'lucide-react';
import { THEMES } from '../defaults';
import { IS_DEMO, IS_READONLY, useStore, useUI } from '../store';
import { useT } from '../i18n';
import { DEMO_BUY_URL } from '../demo';
import type { GradeRow, Lang, Mode } from '../types';
import { csvEscape, num, todayIso } from '../utils';
import { Button, Card, cx, Drawer, DrawerSection, Field, Input, Select, Seg } from './ui';

const LANGS: [Lang, string][] = [['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch']];

export function SettingsDrawer() {
  const t = useT(); const s = useStore((x) => x.settings); const setS = useStore((x) => x.setSettings); const close = () => useUI.getState().setSettings(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const setRow = (i: number, patch: Partial<GradeRow>) => setS({ gradeScale: s.gradeScale.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  const onBackup = () => {
    const d = useStore.getState();
    const data = { v: 1, courses: d.courses, work: d.work, tasks: d.tasks, exams: d.exams, focus: d.focus, slots: d.slots, settings: d.settings, timer: d.timer, welcomed: d.welcomed };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `locked-in-backup-${todayIso()}.json`; a.click(); URL.revokeObjectURL(url);
  };
  const onRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || !Array.isArray(parsed.courses)) throw new Error('invalid');
      useUI.getState().ask(t('settings.restoreConfirm'), () => { useStore.getState().replaceAll(parsed); useUI.getState().say(t('settings.restored')); });
    } catch { useUI.getState().say(t('settings.restoreInvalid')); }
  };
  const onCsv = () => {
    const d = useStore.getState();
    const name = (id: string) => d.courses.find((c) => c.id === id)?.name || '';
    const header = ['Course', 'Title', 'Type', 'Due', 'Status', 'Priority', 'Est hours', 'Weight %', 'Score %', 'Notes'];
    const rows = d.work.map((w) => [name(w.courseId), w.title, w.type, w.due, w.status, w.priority, w.estH, w.weight ?? '', w.score ?? '', w.notes]);
    const csv = [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `coursework-${todayIso()}.csv`; a.click(); URL.revokeObjectURL(url);
  };
  const onErase = () => useUI.getState().ask(t('settings.eraseConfirm'), () => { useStore.getState().resetAll(); useUI.getState().say(t('settings.erased')); close(); });

  return (
    <Drawer title={t('settings')} onClose={close}>
      {!IS_READONLY && (
        <DrawerSection title={t('profile')}>
          <div className="flex flex-col gap-3"><Field label={t('yourName')}><Input value={s.name} onChange={(e) => setS({ name: e.target.value })} /></Field><Field label={t('termName')}><Input value={s.term} onChange={(e) => setS({ term: e.target.value })} placeholder={t('settings.termPlaceholder')} /></Field></div>
        </DrawerSection>
      )}
      <DrawerSection title={t('appearance')}>
        <div className="flex flex-col gap-3">
          <Seg<Mode> value={s.mode} onChange={(m) => setS({ mode: m })} items={[['light', t('light')], ['dark', t('dark')], ['auto', t('auto')]]} />
          <div className="flex flex-wrap gap-2.5">{Object.entries(THEMES).map(([k, th]) => <button key={k} title={th.name} aria-label={th.name} onClick={() => setS({ theme: k })} className={cx('size-9.5 rounded-xl border-[3px] outline outline-1 outline-line', s.theme === k ? 'border-surface outline-2 outline-accent' : 'border-transparent')} style={{ background: `linear-gradient(135deg, ${th.a}, ${th.b})` }} />)}</div>
          <Field label={t('language')}><Select value={s.lang} onChange={(e) => setS({ lang: e.target.value as Lang })}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        </div>
      </DrawerSection>
      {IS_READONLY ? (
        <DrawerSection title={t('demo.aboutTitle')}>
          <Card tight className="flex flex-col gap-3">
            <p className="text-[12.5px] text-muted">{t('demo.aboutText')}</p>
            <Button variant="primary" onClick={() => window.open(DEMO_BUY_URL, '_blank', 'noreferrer')}><Sparkles size={15} />{t('demo.bannerCta')}</Button>
          </Card>
        </DrawerSection>
      ) : (
        <>
          <DrawerSection title={t('settings.studyPrefs')}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('settings.maxHours')}><Input type="number" step={0.5} min={0.5} value={s.maxHours} onChange={(e) => setS({ maxHours: Math.max(0.5, num(e.target.value, s.maxHours)) })} /></Field>
              <Field label={t('settings.dailyGoal')}><Input type="number" step={5} min={0} value={s.dailyGoal} onChange={(e) => setS({ dailyGoal: Math.max(0, num(e.target.value, s.dailyGoal)) })} /></Field>
              <Field label={t('settings.weeklyGoal')}><Input type="number" step={0.5} min={0} value={s.weeklyGoal} onChange={(e) => setS({ weeklyGoal: Math.max(0, num(e.target.value, s.weeklyGoal)) })} /></Field>
              <Field label={t('settings.weekend')}><Select value={s.showWeekend ? 'show' : 'hide'} onChange={(e) => setS({ showWeekend: e.target.value === 'show' })}><option value="hide">{t('settings.hide')}</option><option value="show">{t('settings.show')}</option></Select></Field>
              <Field label={t('settings.focusLen')}><Input type="number" step={1} min={1} value={s.focusMin} onChange={(e) => setS({ focusMin: Math.max(1, num(e.target.value, s.focusMin)) })} /></Field>
              <Field label={t('settings.shortBreak')}><Input type="number" step={1} min={1} value={s.shortMin} onChange={(e) => setS({ shortMin: Math.max(1, num(e.target.value, s.shortMin)) })} /></Field>
              <Field label={t('settings.longBreak')}><Input type="number" step={1} min={1} value={s.longMin} onChange={(e) => setS({ longMin: Math.max(1, num(e.target.value, s.longMin)) })} /></Field>
              <Field label={t('settings.timerSound')}><Select value={s.sound ? 'on' : 'off'} onChange={(e) => setS({ sound: e.target.value === 'on' })}><option value="on">{t('settings.on')}</option><option value="off">{t('settings.off')}</option></Select></Field>
            </div>
          </DrawerSection>
          <DrawerSection title={t('settings.gradeScale')}>
            <div className="flex flex-col gap-2.5">
              <p className="text-[12.5px] text-muted">{t('settings.gradeScaleHint')}</p>
              {s.gradeScale.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input sm className="w-[62px] text-center" value={r.letter} onChange={(e) => setRow(i, { letter: e.target.value })} />
                  <span className="text-[12px] font-medium text-muted">≥</span>
                  <Input sm type="number" className="w-[66px]" value={r.min} onChange={(e) => setRow(i, { min: num(e.target.value, r.min) })} />
                  <span className="text-[12px] font-medium text-muted">%</span>
                  <Input sm type="number" step={0.1} className="ml-auto w-[70px]" value={r.gpa} onChange={(e) => setRow(i, { gpa: num(e.target.value, r.gpa) })} />
                  <span className="text-[11px] text-muted">{t('settings.pts')}</span>
                </div>
              ))}
            </div>
          </DrawerSection>
          <DrawerSection title={t('settings.yourData')}>
            <div className="flex flex-col gap-3">
              <p className="text-[12.5px] text-muted">{t('settings.dataHint')}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={onBackup}><Download size={15} />{t('settings.backup')}</Button>
                <Button onClick={() => fileRef.current?.click()}><Upload size={15} />{t('settings.restore')}</Button>
                <Button onClick={onCsv}><FileSpreadsheet size={15} />{t('settings.courseworkCsv')}</Button>
                <Button onClick={() => window.print()}><Printer size={15} />{t('settings.print')}</Button>
              </div>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onRestoreFile} />
              <Button variant="danger" onClick={onErase}><Trash2 size={15} />{t('settings.eraseAll')}</Button>
            </div>
          </DrawerSection>
        </>
      )}
      <p className="mt-7 text-center text-[11px] text-muted">{t('settings.footer', { demo: IS_DEMO ? ` · ${t('settings.demo')}` : '' })}</p>
    </Drawer>
  );
}
