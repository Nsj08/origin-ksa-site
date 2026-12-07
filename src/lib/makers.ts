import data from '../data/makers.json';
import type { Language } from './ui';
type Labels = Record<Language, string>;
export interface DirectoryMaker {
  id: string; groups: string[]; name: Labels; claim: Labels; city: Labels; zone: Labels | null;
  activity: string; productTypes: Labels[]; source: string; checked: string; recheck: string;
}
export const makers: DirectoryMaker[] = data;
