import Fuse from 'fuse.js';
import { isGenericWaterPump, normalize, normalizeSearchQuery } from './search-normalize';

type Localized = {en: string; ar: string};
type SearchTerm = {
  term: string;
  normalized: string;
  lang: string;
  names: Localized;
  hrefs: Localized;
  isAlias: boolean;
};
export type ProductEntry = SearchTerm & {kind: 'product'; hs6: string};
export type MakerEntry = SearchTerm & {kind: 'maker'; id: string; hs6?: never};
export type SearchEntry = ProductEntry | MakerEntry;

const filler = new Set(['a','for','of','the','لل','في','من']);
const tradeWords = new Map([
  ['balf','بلف'],['blf','بلف'],['valf','بلف'],
  ['tormba','طرمبه'],['tromba','طرمبه'],['tarmba','طرمبه'],
  ['dynamo','دينمو'],['dinamo','دينمو'],['dinmo','دينمو'],
  ['ghattas','غطاس'],['ghatas','غطاس'],['raddad','رداد'],
]);
const tokens = (query: string) => query.split(' ').filter(token=>token && !filler.has(token))
  .map(token=>tradeWords.get(token) ?? token);

export const prepareSearchQuery = (value: string) => {
  const query = normalizeSearchQuery(value);
  const words = tokens(query);
  return {query, words, ambiguous: isGenericWaterPump(query)};
};

const actuatorQueries = new Set([
  'actuator', 'actuators', 'مشغّل', 'المشغّل', 'مشغّلات', 'المشغّلات',
].map(normalize));
const mechanicalSealQueries = new Set([
  'mechanical seal', 'mechanical seals', 'مانع تسرّب ميكانيكي',
  'مانع التسرب الميكانيكي', 'ختم ميكانيكي', 'الختم الميكانيكي', 'ميكانيكال سيل',
].map(normalize));

export function searchOutcome(prepared: ReturnType<typeof prepareSearchQuery>, matches: SearchEntry[]) {
  if (matches.length) return 'ranked';
  if (actuatorQueries.has(prepared.query)) return 'clarify';
  if (mechanicalSealQueries.has(prepared.query)) return 'out_of_scope';
  return 'no_match';
}

function productGroups(matches: ProductEntry[]) {
  const used = new Set<string>();
  return matches.filter(item => {
    if (used.has(item.hs6)) return false;
    used.add(item.hs6);
    return true;
  }).slice(0,8);
}

// A product match can contain one mistyped token. Multiple missing tokens
// may instead be a brand or model the approved catalogue does not recognize.
function oneEdit(left: string, right: string) {
  if (Math.abs(left.length-right.length) > 1 || Math.min(left.length,right.length) < 2) return false;
  const [shorter,longer] = left.length<=right.length ? [left,right] : [right,left];
  let mismatch = 0;
  while (mismatch<shorter.length && shorter[mismatch]===longer[mismatch]) mismatch++;
  if (shorter.length<longer.length) return shorter.slice(mismatch)===longer.slice(mismatch+1);
  if (shorter.slice(mismatch+1)===longer.slice(mismatch+1)) return true;
  return shorter[mismatch]===longer[mismatch+1] && shorter[mismatch+1]===longer[mismatch]
    && shorter.slice(mismatch+2)===longer.slice(mismatch+2);
}

export function createSearch(entries: SearchEntry[]) {
  const products = entries.filter((entry): entry is ProductEntry => entry.kind === 'product');
  const makers = entries.filter((entry): entry is MakerEntry => entry.kind === 'maker');
  const searchable = products.map(item=>({item,words:new Set(tokens(item.normalized))}));
  const fuse = new Fuse(products, {keys:['normalized'],threshold:.36,ignoreLocation:true});
  return ({query,words,ambiguous}: ReturnType<typeof prepareSearchQuery>): SearchEntry[] => {
    if (!words.length) return [];
    if (ambiguous) {
      return products.filter(item=>item.hs6==='841370' && !item.isAlias && item.term === '841370').slice(0,1);
    }

    const exactMakers = new Map<string,MakerEntry>();
    for (const maker of makers) {
      if (maker.normalized === query || (maker.normalized.length>=3 && query.startsWith(maker.normalized+' '))) {
        if (!exactMakers.has(maker.id) || maker.normalized === query) exactMakers.set(maker.id,maker);
      }
    }
    if (exactMakers.size) return Array.from(exactMakers.values()).slice(0,8);

    const exact = products.filter(item=>item.normalized===query);
    if (exact.length) return productGroups(exact);

    // Match the complete intent. Shorter matching entries are more specific on this catalogue.
    const lexical = searchable.filter(candidate=>words.every(word=>candidate.words.has(word)))
      .sort((left,right)=>left.words.size-right.words.size);
    if (lexical.length) return productGroups(lexical.map(({item})=>item));

    return productGroups(fuse.search(words.join(' ')).flatMap(({item,refIndex})=>{
      const candidate = searchable[refIndex].words;
      const unmatched = words.filter(word=>!candidate.has(word));
      return unmatched.length===1 && [...candidate].some(word=>oneEdit(word,unmatched[0])) ? [item] : [];
    }));
  };
}
