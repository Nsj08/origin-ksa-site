import { t, type Language } from './ui';

const sections = new Set([
  'browse', 'makers', 'methods', 'questions', 'glossary', 'about',
  'impact', 'changelog', 'privacy', 'terms',
]);

export function pageMetadata(lang: Language, path: string, title: string, description: string, chooser = false) {
  const route = path.replace(/\/$/, '');
  let name = title;
  let summary = description;
  if (chooser || !route || sections.has(route)) {
    const key = chooser ? 'chooser' : route || 'home';
    name = t(lang, `seo.${key}Title`);
    summary = t(lang, `seo.${key}Description`);
  } else if (/^(product|maker)\//.test(route)) {
    name = t(lang, 'seo.saudiTitle').replace('{name}', title);
  }
  return { title: `${name} | ${t(lang,'seo.brand')}`, description: summary };
}
