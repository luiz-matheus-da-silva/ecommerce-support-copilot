import { useI18n } from 'vue-i18n';
import { SUPPORTED_LOCALES, setAppLocale, type AppLocale } from '../i18n/index.ts';

// Thin wrapper so components never import setAppLocale/i18n directly — same
// bridge pattern as useChat/useDataExplorer for their stores.
export function useAppLocale() {
  const { locale, t } = useI18n({ useScope: 'global' });

  return {
    locale,
    t,
    locales: SUPPORTED_LOCALES,
    setLocale: (next: AppLocale) => setAppLocale(next),
  };
}
