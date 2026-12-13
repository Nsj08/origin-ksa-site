function normalizeCharacters(value: string): string {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىی]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) - (digit >= '۰' ? 0x6f0 : 0x660)));
}

function normalizeSeparators(value: string): string {
  return value.replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function normalize(value: string): string {
  return normalizeSeparators(normalizeCharacters(value));
}

const sizeValue = String.raw`(?:\d+(?:\s*[- ]\s*\d+)?\s*[/⁄]\s*\d+|\d+(?:[.,٫]\d+)?)`;
const sizeUnit = String.raw`(?:millimetres?|millimeters?|mm|inches|inch|in|ملم|مم|بوصه|بوصات|انش|انشات)`;
// NFKC folds the inch symbol (double prime) into two single primes.
const inchMark = String.raw`(?:["“”]|′′)`;
// Keep worded dimensions bounded. A number without its unit may be part of a model or a customs code.
const inchWords = String.raw`(?:(?:one|two|three|four|six|eight|ten|twelve)[\s‐‑-]+inch(?:es)?|ب?(?:بوصتين|بوصتان|انشين|انشان))`;
const measure = String.raw`(?:${sizeValue}\s*(?:[‐‑-]\s*)?(?:${sizeUnit}|${inchMark})|${inchWords})`;
const size = new RegExp(String.raw`(^|[^\p{L}\p{N}])(?:(?:ب?مقاس|size)\s+)?${measure}(?=[^\p{L}\p{N}]|$)`, 'gu');

export function normalizeSearchQuery(value: string): string {
  return normalizeSeparators(normalizeCharacters(value).trim().replace(size, '$1'));
}

const genericWaterPumps = new Set([
  'water pump', 'water pumps',
  ...['مضخة', 'مضخات', 'طرمبة', 'طرمبات'].flatMap(noun =>
    ['ماء', 'مياه', 'موية', 'ميه'].flatMap(water =>
      [water, 'ال' + water, 'ل' + water, 'لل' + water].map(form => `${noun} ${form}`)
    )
  ),
].map(normalize));

export function isGenericWaterPump(query: string): boolean {
  return genericWaterPumps.has(query);
}
