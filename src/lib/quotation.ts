export const documents = ['sheet', 'factory', 'licence', 'link', 'tender'] as const;
export type DocumentKey = typeof documents[number];
export type Quote = {
  type: string;
  reference: string;
  received: DocumentKey[];
};
export const needsDetail = (type: string) => ['unknown','actuator','uncertain'].includes(type);
export const cleanReference = (value: string) => value.replace(/[\u0000-\u001f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,'').trim();

// No score: receipt changes only the next request. Neither a check nor a name is proof.
export function followUp(quote: Quote, item: string, tender: boolean, words: Record<string,string>, replacement?: string) {
  const {type, received} = quote;
  const reminder = ({
    unknown: 'askUnknown', actuator:'askActuator', uncertain:'askUncertain',
    seal:'askSeal', dosing:'askDosing',
  } as Record<string,string>)[type] ?? (/^\d{6}$/.test(type) ? 'askGroup' : undefined);
  const reference = cleanReference(quote.reference);
  const lines = [words.hello, item + (reference ? ' · \u2068' + reference + '\u2069' : '')];
  if (replacement) {
    lines.push(words.requote.replace('{type}',replacement),words.newModel);
    if (tender) lines.push(words.newTender);
    return lines.join('\n');
  }
  if (needsDetail(type) && reminder) {
    return [words.clarify, reference && '\u2068' + reference + '\u2069', words[reminder]].filter(Boolean).join('\n');
  }
  if (reminder) lines.push(words[reminder]);
  if (!needsDetail(type)) {
    const request = (keys: DocumentKey[], label: string) => {
      const missing = keys.filter(key => !received.includes(key));
      if (missing.length) lines.push(label, ...missing.map(key => '• ' + words[key]));
    };
    request(tender ? ['sheet','factory','tender'] : ['sheet','factory'], words.request);
    request(['licence','link'], words.ifSaudi);
    if (documents.every(key => (key === 'tender' && !tender) || received.includes(key))) lines.push(words.complete);
  }
  return lines.join('\n');
}
