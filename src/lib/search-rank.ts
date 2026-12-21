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

// Provisional trade names map to existing catalogue hints, never to a tariff decision.
const buyerPhrases = new Map([
  ...['بلف عدم رجوع', 'بلف عدم الرجوع', 'محبس عدم الرجوع', 'صمام عدم الرجوع']
    .map(term => [normalize(term), normalize('صمام عدم رجوع')] as const),
  ...['مضخة جرعات', 'طرمبة جرعات', 'طرمبة حقن']
    .map(term => [normalize(term), normalize('مضخة حقن')] as const),
]);

export const prepareSearchQuery = (value: string) => {
  const normalized = normalizeSearchQuery(value);
  const query = buyerPhrases.get(normalized) ?? normalized;
  const words = tokens(query);
  return {query, words, ambiguous: isGenericWaterPump(query), guidance: searchGuidance(words)};
};

const actuatorQueries = new Set([
  'actuator', 'actuators', 'مشغّل', 'المشغّل', 'مشغّلات', 'المشغّلات',
  'electric actuator', 'pneumatic actuator', 'مشغّل كهربائي', 'مشغّل هوائي',
].map(normalize));
const mechanicalSealQueries = new Set([
  'mechanical seal', 'mechanical seals', 'مانع تسرّب ميكانيكي',
  'مانع التسرب الميكانيكي', 'ختم ميكانيكي', 'الختم الميكانيكي', 'ميكانيكال سيل',
].map(normalize));

const replacementWords = new Set(['replacement', 'spare', 'بديل', 'بديلة', 'احتياطي', 'غيار'].map(normalize));
const sealWords = new Set(['seal', 'seals', 'سيل', 'السيل', 'تسرب', 'التسرب'].map(normalize));

function searchGuidance(words: string[]) {
  const part = words.filter(word => !replacementWords.has(word)).join(' ');
  if (actuatorQueries.has(part)) return 'actuator';
  // A pump mentioned alongside a seal, or a seal without a type, needs clarification.
  // Keep the scope explanation for an explicit mechanical seal on its own.
  if (mechanicalSealQueries.has(part)) return 'seal';
  if (words.some(word => sealWords.has(word))
      || [...mechanicalSealQueries].some(term => (' '+part+' ').includes(' '+term+' '))) return 'uncertain';
  return 'unknown';
}

export function searchOutcome(prepared: ReturnType<typeof prepareSearchQuery>, matches: SearchEntry[]) {
  if (matches.length) return 'ranked';
  if (prepared.guidance === 'seal') return 'out_of_scope';
  if (prepared.guidance === 'actuator' || prepared.guidance === 'uncertain') return 'clarify';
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
  return ({query,words,ambiguous,guidance}: ReturnType<typeof prepareSearchQuery>): SearchEntry[] => {
    if (!words.length || guidance !== 'unknown') return [];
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
