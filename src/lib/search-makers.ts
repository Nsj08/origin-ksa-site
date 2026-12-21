import type { Product } from './ui';

type Localized = {en: string; ar: string};
export type SearchMaker = {
  id: string;
  name: Localized;
  productTypes: Localized[];
  groups: string[];
  city: Localized;
  aliases?: Localized[];
};

const path = '../data/makers.json';
const generated = import.meta.glob<SearchMaker[]>('../data/makers.json', {eager:true,import:'default'})[path];

const avkTypes = [
  {en:'Gate valves',ar:'صمامات بوابية'},
  {en:'Butterfly valves',ar:'صمامات فراشة'},
];

export function searchMakers(products: Product[]) {
  if (generated) return generated;
  const makers = new Map<string,SearchMaker>();
  for (const product of products) {
    for (const maker of product.makers) {
      const id = maker.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const existing = makers.get(id);
      if (existing) {
        existing.groups.push(product.hs6);
      } else {
        // The legacy projection has one approved fact covering these types at its named site.
        const avk = maker.name === 'AVK Saudi Valves Manufacturing Co. Ltd.';
        makers.set(id,{
          id,name:{en:maker.name,ar:maker.name_ar||maker.name},groups:[product.hs6],
          productTypes:avk && maker.claim.includes('producer of gate valves and butterfly valves') ? avkTypes : [],
          city:avk && maker.claim.includes('Jeddah factory') ? {en:'Jeddah',ar:'جدة'} : {en:'',ar:''},
        });
      }
    }
  }
  return [...makers.values()];
}

export const makerHasPage = (id: string) => generated?.some(maker=>maker.id===id) ?? false;
