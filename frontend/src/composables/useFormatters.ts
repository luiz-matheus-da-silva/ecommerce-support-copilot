import { useI18n } from 'vue-i18n';

export function useFormatters() {
  const { locale } = useI18n();

  // Store's base currency stays BRL regardless of UI language — the catalog
  // is Brazilian data — only the formatting rules follow the switcher.
  function money(cents: number) {
    return new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'BRL' }).format(cents / 100);
  }

  function date(iso: string | null) {
    if (!iso) return '—';
    return new Intl.DateTimeFormat(locale.value, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
  }

  return { money, date };
}
