import { createContext, Fragment, use, type ReactNode } from 'react';

type HashModule = typeof import('./gt-web-hash');
type Catalog = Record<string, string | (string | { k: string; i?: number; v?: string })[]>;

export type WebI18nState = {
  locale: 'en' | 'es';
  catalog: Catalog | null;
  hasher: HashModule | null;
};

export const WebI18nContext = createContext<WebI18nState>({
  locale: 'en',
  catalog: null,
  hasher: null,
});

const SEP = '\uE000';

type MsgOptions = {
  $context?: string;
  $maxChars?: number;
};

/** Encodes optional GT metadata on a string without pulling in gt-i18n on web. */
export function msg(message: string, options?: MsgOptions): string {
  if (!options || (!options.$context && options.$maxChars == null)) return message;
  return `${message}${SEP}${JSON.stringify({ context: options.$context, maxChars: options.$maxChars })}`;
}

function decodeMsg(raw: string): { text: string; context?: string; maxChars?: number } {
  const idx = raw.indexOf(SEP);
  if (idx === -1) return { text: raw };
  try {
    const meta = JSON.parse(raw.slice(idx + 1)) as { context?: string; maxChars?: number };
    return { text: raw.slice(0, idx), context: meta.context, maxChars: meta.maxChars };
  } catch {
    return { text: raw.slice(0, idx) };
  }
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

export function initializeGT(_opts?: unknown) {
  // No-op on web: translations are loaded lazily in language.web.tsx.
}

export function Var({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
(Var as unknown as { __gtVar?: boolean }).__gtVar = true;

export function T({ children }: { children?: ReactNode }) {
  const { locale, catalog, hasher } = use(WebI18nContext);
  if (locale === 'en' || !catalog || !hasher) {
    return <>{children}</>;
  }
  const { source, vars } = hasher.serializeJsx(children);
  const hash = hasher.hashGtSource({ source, dataFormat: 'JSX' });
  const entry = catalog[hash];
  if (!entry) return <>{children}</>;
  if (typeof entry === 'string') return <>{entry}</>;
  return (
    <>
      {entry.map((part, idx) =>
        typeof part === 'string' ? part : <Fragment key={idx}>{vars[part.k] ?? null}</Fragment>
      )}
    </>
  );
}

export function useGT() {
  const { locale, catalog, hasher } = use(WebI18nContext);
  return (text: string, vars?: Record<string, string | number>): string => {
    if (locale === 'en' || !catalog || !hasher) {
      return interpolate(text, vars);
    }
    const hash = hasher.hashGtSource({ source: text, dataFormat: 'ICU' });
    const entry = catalog[hash];
    const resolved = typeof entry === 'string' ? entry : text;
    return interpolate(resolved, vars);
  };
}

export function useMessages() {
  const { locale, catalog, hasher } = use(WebI18nContext);
  return (encoded: string, vars?: Record<string, string | number>): string => {
    const { text, context, maxChars } = decodeMsg(encoded);
    if (locale === 'en' || !catalog || !hasher) {
      return interpolate(text, vars);
    }
    const hash = hasher.hashGtSource({ source: text, context, maxChars, dataFormat: 'ICU' });
    const entry = catalog[hash];
    const resolved = typeof entry === 'string' ? entry : text;
    return interpolate(resolved, vars);
  };
}
