import { useStore } from './store';
import { STRINGS } from './strings';
import type { Lang } from './types';

export function tr(lang: Lang, key: string, vars?: Record<string, string | number>) {
  let s = (STRINGS[lang] as Record<string, string>)[key] ?? (STRINGS.en as Record<string, string>)[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
export function useT() {
  const lang = useStore((s) => s.settings.lang);
  return (key: string, vars?: Record<string, string | number>) => tr(lang, key, vars);
}
export const useLang = () => useStore((s) => s.settings.lang);
