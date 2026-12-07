import Fuse from 'fuse.js';
import { isGenericWaterPump, normalizeSearchQuery } from './search-normalize';

export type SearchEntry = {
  term: string;
  normalized: string;
  lang: string;
  hs6: string;
  names: {en: string; ar: string};
  hrefs: {en: string; ar: string};
  isAlias: boolean;
};

export const prepareSearchQuery = (value: string) => {
  const query = normalizeSearchQuery(value);
  return {query, ambiguous: isGenericWaterPump(query)};
};

export function createSearch(entries: SearchEntry[]) {
  const fuse = new Fuse(entries, { keys: ['normalized'], threshold: .36, ignoreLocation: true });
  return ({query, ambiguous}: ReturnType<typeof prepareSearchQuery>) => {
    if (!query || ambiguous) return [];
    const raw = fuse.search(query);
    const exact = raw.filter(({item}) => item.normalized === query);
    const used = new Set<string>();
    const matches: SearchEntry[] = [];
    for (const {item} of exact.length ? exact : raw) {
      if (!used.has(item.hs6)) {
        matches.push(item);
        used.add(item.hs6);
      }
      if (matches.length === 8) break;
    }
    return matches;
  };
}
