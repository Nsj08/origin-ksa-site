// Fixed event names. Never add query text, page URLs, or DOM text here.
const events = new Set([
  'search-performed','search-no-result','maker-source','official-link','question-sheet-copy',
  'question-sheet-print','csv-download','useful-yes','useful-no',
]);

export function countEvent(event: unknown) {
  if (typeof event !== 'string' || !events.has(event)) return;
  const origin = document.querySelector<HTMLElement>('[data-counter-origin]')?.dataset.counterOrigin;
  if (!origin) return;
  const args = new URLSearchParams({p:event,e:'true',rnd:crypto.randomUUID()});
  void fetch(`${origin}/count?${args}`, {
    mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
  }).catch(()=>{});
}
