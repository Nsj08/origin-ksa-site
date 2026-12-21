import products from '../data/products.json';
import synonyms from '../data/synonyms.json';
import { url } from '../lib/site';
import { normalize } from '../lib/search-normalize';
import { makerHasPage, searchMakers } from '../lib/search-makers';
import type { SearchEntry } from '../lib/search-rank';
import { languages, type Product } from '../lib/ui';

export function GET() {
  const entries: SearchEntry[] = (products as Product[]).flatMap(product => {
    const row = synonyms.find(entry=>product.hs6===entry.hs6);
    const hrefs = {en:url(`en/product/${product.hs6}/`),ar:url(`ar/product/${product.hs6}/`)};
    return languages.flatMap(lang=>[
      ...[...(row?.[lang] ?? []),...(row?.ownerSeed?.[lang] ?? [])]
        .map(term=>({term,normalized:normalize(term),lang,isAlias:true})),
      ...[product.name[lang],product.hs6].map(term=>({term,normalized:normalize(term),lang,isAlias:false})),
    ]).map(entry=>({...entry,kind:'product',hs6:product.hs6,names:product.name,hrefs}));
  });
  for (const maker of searchMakers(products as Product[])) {
    if (!maker.groups.length) continue;
    const path = makerHasPage(maker.id) ? `maker/${maker.id}/` : `product/${maker.groups[0]}/#makers`;
    const hrefs = {en:url('en/'+path),ar:url('ar/'+path)};
    const firstWord = maker.name.en.split(' ')[0];
    // AVK is the short name used on its official site. Do not infer brand aliases for other makers.
    const brand = firstWord === 'AVK' ? [{en:'AVK',ar:'إيه في كيه'},{en:'AVK Saudi',ar:'ايه في كيه السعودية'}] : [];
    for (const lang of languages) {
      for (const [index,term] of [maker.name[lang],...(maker.aliases ?? []).map(alias=>alias[lang]),...brand.map(alias=>alias[lang])].entries()) {
        const normalized = normalize(term);
        if (normalized) entries.push({kind:'maker',id:maker.id,lang,term,normalized,isAlias:index>0,names:maker.name,hrefs});
      }
    }
  }
  return Response.json(entries);
}
