import { diffDays, todayIso } from '../utils';
export type TFn = (k: string, v?: Record<string, string | number>) => string;
/** 'today' | 'tomorrow' | 'yesterday' | 'in 3 days' | '2 days late' (translated). */
export function rel(date: string, t: TFn) {
  if (!date) return '';
  const n = diffDays(date, todayIso());
  if (n === 0) return t('rel.today'); if (n === 1) return t('rel.tomorrow'); if (n === -1) return t('rel.yesterday');
  return n > 0 ? t('rel.in', { n }) : t('rel.late', { n: -n });
}
