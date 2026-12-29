import { createContext, startTransition, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { WebI18nContext, type WebI18nState } from './gt-react-native.web';

export type Language = 'en' | 'es';
export const languages: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

const STORAGE_KEY = 'language';

function toLanguage(tag: string | null | undefined): Language | null {
  if (!tag) return null;
  const low = tag.toLowerCase();
  return low.startsWith('es') ? 'es' : low.startsWith('en') ? 'en' : null;
}

function savedLanguage(): Language | null {
  if (typeof window === 'undefined') return null;
  try {
    return toLanguage(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function deviceLanguage(): Language {
  if (typeof navigator !== 'undefined') {
    for (const tag of navigator.languages ?? [navigator.language]) {
      const lang = toLanguage(tag);
      if (lang) return lang;
    }
  }
  return 'en';
}

const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({
  language: 'en',
  setLanguage: () => {},
});

export function useLanguage() {
  return use(LanguageContext);
}

/**
 * Lightweight web LanguageProvider:
 * - Static HTML is English, so web starts in 'en' with zero GT runtime or es.json loaded.
 * - Switching to 'es' (or detecting a Spanish browser) lazily loads es.json + the 2 KB hasher.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [esBundle, setEsBundle] = useState<{ catalog: WebI18nState['catalog']; hasher: WebI18nState['hasher'] } | null>(null);

  const ensureSpanishLoaded = useCallback(() => {
    if (esBundle) return;
    Promise.all([import('../_gt/es.json'), import('./gt-web-hash')])
      .then(([catalogMod, hasherMod]) => {
        const catalog = ((catalogMod as { default?: unknown }).default ?? catalogMod) as WebI18nState['catalog'];
        startTransition(() => setEsBundle({ catalog, hasher: hasherMod }));
      })
      .catch(() => {});
  }, [esBundle]);

  useEffect(() => {
    const preferred = savedLanguage() ?? deviceLanguage();
    if (preferred === 'es') {
      ensureSpanishLoaded();
      startTransition(() => setLanguageState('es'));
    }
  }, [ensureSpanishLoaded]);

  useEffect(() => {
    if (typeof document !== 'undefined') document.documentElement.lang = language;
    if (language === 'es') ensureSpanishLoaded();
  }, [language, ensureSpanishLoaded]);

  const setLanguage = useCallback(
    (next: Language) => {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      if (next === 'es') ensureSpanishLoaded();
      startTransition(() => setLanguageState(next));
    },
    [ensureSpanishLoaded]
  );

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  const i18nState = useMemo<WebI18nState>(
    () => ({
      locale: language,
      catalog: language === 'es' ? esBundle?.catalog ?? null : null,
      hasher: language === 'es' ? esBundle?.hasher ?? null : null,
    }),
    [language, esBundle]
  );

  return (
    <LanguageContext value={value}>
      <WebI18nContext value={i18nState}>{children}</WebI18nContext>
    </LanguageContext>
  );
}
