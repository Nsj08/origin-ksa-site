import { normalize } from './search-normalize';

export const valveTypes = {
  gate: ['gate valve','gate valves','صمام بوابي','صمامات بوابية','صمام بوابة'],
  ball: ['ball valve','ball valves','industrial ball valves','صمام كروي','صمامات كروية','صمامات كروية صناعية'],
  butterfly: ['butterfly valve','butterfly valves','صمام فراشة','صمامات فراشة'],
  globe: ['globe valve','globe valves','صمام غلوب','صمامات غلوب'],
} as const;

const normalized = Object.entries(valveTypes).map(([type,terms])=>[type,terms.map(normalize)] as const);
export function matchingValveTypes(productTypes: {en:string;ar:string}[]) {
  const terms = new Set(productTypes.flatMap(({en,ar})=>[normalize(en),normalize(ar)]));
  return normalized.filter(([,aliases])=>aliases.some(alias=>terms.has(alias))).map(([type])=>type);
}
