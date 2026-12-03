import { useT } from '../i18n';
import type { Alert, ExamLevel, GradeStatus } from '../utils';
import { Pill, type Tone } from './ui';

const ALERT_TONE: Record<Alert, Tone> = { overdue: 'danger', startNow: 'warn', dueSoon: 'warn', onTrack: 'info', submitted: 'accent', graded: 'ok', hold: 'neutral' };
const ALERT_KEY: Record<Alert, string> = { overdue: 'al.overdue', startNow: 'al.startNow', dueSoon: 'al.dueSoon', onTrack: 'al.onTrack', submitted: 'al.submitted', graded: 'al.graded', hold: 'al.hold' };

export function AlertPill({ alert, className }: { alert: Alert; className?: string }) {
  const t = useT();
  return <Pill tone={ALERT_TONE[alert]} className={className}>{t(ALERT_KEY[alert])}</Pill>;
}

const LEVEL_TONE: Record<ExamLevel, Tone> = { done: 'neutral', ready: 'ok', urgent: 'danger', onTrack: 'info', behind: 'warn' };
const LEVEL_KEY: Record<ExamLevel, string> = { done: 'lv.done', ready: 'lv.ready', urgent: 'lv.urgent', onTrack: 'lv.onTrack', behind: 'lv.behind' };

export function LevelPill({ level, className }: { level: ExamLevel; className?: string }) {
  const t = useT();
  return <Pill tone={LEVEL_TONE[level]} className={className}>{t(LEVEL_KEY[level])}</Pill>;
}

const GRADE_TONE: Record<GradeStatus, Tone> = { noData: 'neutral', met: 'ok', onTrack: 'info', stretch: 'warn', out: 'danger', missed: 'danger' };
const GRADE_KEY: Record<GradeStatus, string> = { noData: 'gs.noData', met: 'gs.met', onTrack: 'gs.onTrack', stretch: 'gs.stretch', out: 'gs.out', missed: 'gs.missed' };

export function GradePill({ status, className }: { status: GradeStatus; className?: string }) {
  const t = useT();
  return <Pill tone={GRADE_TONE[status]} className={className}>{t(GRADE_KEY[status])}</Pill>;
}
