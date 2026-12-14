import { languages, defaultLang, type Lang } from './config';

export const isLang = (v: unknown): v is Lang =>
  typeof v === 'string' && Object.hasOwn(languages, v);

// "he-IL,he;q=0.9,en;q=0.8" -> 'he'
export function fromAcceptLanguage(header: string | null | undefined): Lang | undefined {
  if (!header) return undefined;
  return header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      const code = tag.trim().toLowerCase().split('-')[0].replace(/^iw$/, 'he'); // old Hebrew code
      return { code, q: q ? parseFloat(q.split('=')[1]) : 1 };
    })
    .filter((p) => !Number.isNaN(p.q))
    .sort((a, b) => b.q - a.q)
    .map((p) => p.code)
    .find(isLang);
}

export function pickLang(cookie?: string, acceptLanguage?: string | null): Lang {
  if (isLang(cookie)) return cookie;
  return fromAcceptLanguage(acceptLanguage) ?? defaultLang;
}