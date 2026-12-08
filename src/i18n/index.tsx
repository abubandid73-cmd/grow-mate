import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { uz, TranslationKey } from './uz';
import { en } from './en';
import type { LocalizedText } from '../types';

export type Locale = 'uz' | 'en';
export type { TranslationKey };

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'uz', label: "O'zbekcha" },
  { id: 'en', label: 'English' },
];

/** Locales that render right-to-left. Add e.g. 'ar' here when its dictionary ships. */
const RTL_LOCALES = ['ar', 'fa', 'he', 'ur'];

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { uz, en };
const STORAGE_KEY = 'growmate_locale';

type Params = Record<string, string | number>;

interface I18nValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  setLocale: (locale: Locale) => void;
  /** Translate a UI key with optional `{param}` interpolation. */
  t: (key: TranslationKey, params?: Params) => string;
  /** Pick the current locale from bundled localized data (e.g. categories). */
  l: (text: LocalizedText) => string;
  formatRelative: (iso: string) => string;
  formatNumber: (n: number) => string;
}

const I18nContext = createContext<I18nValue | undefined>(undefined);

const interpolate = (template: string, params?: Params) =>
  params ? template.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`)) : template;

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    return saved && saved in dictionaries ? saved : 'uz';
  });

  const dir: 'ltr' | 'rtl' = RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const t = useCallback(
    (key: TranslationKey, params?: Params) => interpolate(dictionaries[locale][key] ?? uz[key] ?? key, params),
    [locale]
  );

  const l = useCallback((text: LocalizedText) => text[locale] ?? text.uz, [locale]);

  const formatRelative = useCallback(
    (iso: string) => {
      const diffMs = new Date(iso).getTime() - Date.now();
      const minutes = Math.round(diffMs / 60000);
      let rtf: Intl.RelativeTimeFormat;
      try {
        rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
      } catch {
        rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
      }
      if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
      const hours = Math.round(minutes / 60);
      if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
      return rtf.format(Math.round(hours / 24), 'day');
    },
    [locale]
  );

  const formatNumber = useCallback((n: number) => new Intl.NumberFormat(locale).format(n), [locale]);

  const value = useMemo(
    () => ({ locale, dir, setLocale: setLocaleState, t, l, formatRelative, formatNumber }),
    [locale, dir, t, l, formatRelative, formatNumber]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
};

