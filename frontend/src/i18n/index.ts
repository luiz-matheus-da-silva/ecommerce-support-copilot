import { createI18n } from 'vue-i18n';
import enUS from './locales/en-US.ts';
import ptBR from './locales/pt-BR.ts';
import es from './locales/es.ts';

// The three languages the chatbot can actually reply in — this list is sent
// to the backend too (see chatApiService.ts), not just used for UI text.
export const SUPPORTED_LOCALES = ['pt-BR', 'en-US', 'es'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

const STORAGE_KEY = 'app_locale';
const DEFAULT_LOCALE: AppLocale = 'en-US';

function isSupportedLocale(value: string | null): value is AppLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? '');
}

function detectInitialLocale(): AppLocale {
  const stored = localStorage.getItem(STORAGE_KEY);
  return isSupportedLocale(stored) ? stored : DEFAULT_LOCALE;
}

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    'en-US': enUS,
    'pt-BR': ptBR,
    es,
  },
});

// Store/service layer helpers: Pinia stores and fetch wrappers aren't Vue
// components, so they read/write the global i18n instance directly instead
// of the useI18n() composable (which expects component setup context).
export function getAppLocale(): AppLocale {
  return i18n.global.locale.value as AppLocale;
}

export function setAppLocale(locale: AppLocale) {
  i18n.global.locale.value = locale;
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
}
