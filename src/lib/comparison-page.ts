import { cleanReference, followUp, needsDetail, type Quote, type DocumentKey } from './quotation';

type Draft = { example?: boolean; quotes: Quote[]; tender: boolean; required: string; output?: string };
const get = <T extends HTMLElement = HTMLElement>(node: ParentNode, selector: string) => node.querySelector<T>(selector)!;

function start(doc: Document, draft?: Draft) {
  const root = get(doc, '[data-compare]');
  const example = get(root, '[data-example]');
  example.hidden = !draft?.example;
  const tender = get<HTMLInputElement>(root, '[data-tender]');
  const language = get<HTMLSelectElement>(root, '[data-output]');
  const required = get<HTMLSelectElement>(root, '[data-required]');
  const requested = [...required.options].find(option => option.value && location.hash === '#require-' + option.value);
  required.value = draft?.required ?? requested?.value ?? '';
  let explicitOutput = draft?.output;
  language.value = explicitOutput ?? doc.documentElement.lang;
  const messages = JSON.parse(root.dataset.messages!) as Record<string,Record<string,string>>;
  const notice = get(root, '[data-notice]');
  tender.checked = draft?.tender ?? false;
  const cards = [...root.querySelectorAll<HTMLElement>('[data-quote]')].map((card,index) => {
    const type = get<HTMLSelectElement>(card,'[data-type]');
    const ref = get<HTMLInputElement>(card,'[data-ref]');
    const received = [...card.querySelectorAll<HTMLInputElement>('[data-doc]')];
    const area = get<HTMLTextAreaElement>(card,'textarea');
    const result = get(card,'[data-result]');
    const changed = get(card,'[data-changed]');
    const saved = draft?.quotes[index];
    const hint = index === 0 ? location.hash.slice(1) : '';
    type.value = saved?.type ?? ([...type.options].some(o => o.value === hint) ? hint : 'unknown');
    ref.value = saved?.reference ?? '';
    received.forEach(box => box.checked = saved?.received.includes(box.dataset.doc as DocumentKey) ?? false);

    function read(): Quote {
      return {type:type.value, reference:ref.value, received:received.filter(box=>box.checked).map(box=>box.dataset.doc as DocumentKey)};
    }

    function render() {
      const quote = read();
      const choice = type.selectedOptions[0];
      const value = quote.type;
      const generic = /^\d{6}$/.test(value);
      const code = generic ? value : value === 'check' ? '848130'
        : ['gate','ball','globe','butterfly'].includes(value) ? '848180' : '';
      const mismatch = !!required.value && required.value !== value
        && [...required.options].some(option=>option.value===value);
      get(card,'[data-mismatch]').hidden = !mismatch;
      get(card,'[data-item]').textContent = choice.text;
      get(card,'[data-print-ref]').textContent = cleanReference(quote.reference);
      get(card,'[data-group]').textContent = code ? ' · HS6 ' + code : '';
      let covered = false;
      for (const record of card.querySelectorAll<HTMLElement>('[data-types]')) {
        record.hidden = !record.dataset.types!.split(' ').includes(value);
        covered ||= !record.hidden;
      }
      const state = generic ? 'group' : !code ? value : covered ? 'covered' : 'uncovered';
      for (const note of card.querySelectorAll<HTMLElement>('[data-note]')) {
        note.hidden = note.dataset.note !== state;
      }
      get(card,'[data-documents]').hidden = needsDetail(value);
      const proof = get<HTMLInputElement>(card,'[data-doc="tender"]');
      proof.parentElement!.hidden = !tender.checked;
      if (!tender.checked) proof.checked = false;
      const available = received.filter(box=>!box.parentElement!.hidden);
      const arrived = available.filter(box=>box.checked);
      const left = available.length - arrived.length;
      const status = get(card,'[data-remaining]');
      const list = get(card,'[data-list]');
      list.textContent = arrived.map(box=>box.parentElement!.textContent!.trim()).join(' · ') || list.dataset.none!;
      const heading = mismatch ? status.dataset.original : status.dataset.title;
      status.textContent = left ? heading + ' · ' + left : status.dataset.complete!;
      const lang = language.value;
      const alternative = mismatch ? required.selectedOptions[0].dataset[lang] : undefined;
      const text = followUp(quote,choice.dataset[lang]!,tender.checked,messages[lang],alternative);
      for (const output of [area,get(card,'[data-print-text]')]) {
        output.lang = lang;
        output.dir = lang === 'ar' ? 'rtl' : 'ltr';
      }
      area.value = text;
      get(card,'[data-print-text]').textContent = text;
      result.textContent = '';
    }

    card.addEventListener('input', event => {
      if (event.target === type || event.target === ref) {
        if (received.some(box=>box.checked)) changed.textContent = changed.dataset.text!;
        received.forEach(box=>box.checked = false);
      } else changed.textContent = '';
      update();
    });
    get(card,'[data-copy]').addEventListener('click',async () => {
      const text = area.value;
      try {
        await navigator.clipboard.writeText(text);
        if (area.value === text) result.textContent = result.dataset.ok!;
        card.dispatchEvent(new CustomEvent('origin:buyer-action',{bubbles:true,detail:'question-sheet-copy'}));
      } catch {
        area.focus();
        area.select();
        result.textContent = result.dataset.fail!;
      }
    });
    function clear() {
      type.value = 'unknown';
      ref.value = '';
      received.forEach(box=>box.checked = false);
      changed.textContent = '';
    }
    return {read,render,clear,type};
  });

  function update() {
    notice.textContent = '';
    cards.forEach(card=>card.render());
    const [a,b] = cards.map(card=>card.read());
    const reference = cleanReference(a.reference);
    get(root,'[data-same]').hidden = !reference || reference !== cleanReference(b.reference);
    get(root,'[data-different]').hidden = a.type === b.type || [a,b].some(q=>/^\d{6}$/.test(q.type)) || needsDetail(a.type) || needsDetail(b.type);
  }
  required.addEventListener('change',update);
  tender.addEventListener('change',update);
  language.addEventListener('change',()=>{ explicitOutput = language.value; update(); });
  get(root,'[data-clear]').addEventListener('click',()=>{
    example.hidden = true;
    cards.forEach(card=>card.clear());
    tender.checked = false;
    required.value = '';
    explicitOutput = undefined;
    language.value = document.documentElement.lang;
    update();
    notice.textContent = notice.dataset.clearText!;
    cards[0].type.focus();
  });
  get(root,'[data-print]').addEventListener('click',()=>{
    root.dispatchEvent(new CustomEvent('origin:buyer-action',{bubbles:true,detail:'question-sheet-print'}));
    window.print();
  });
  update();
  get(root,'[data-paper]').hidden = true;
  get(root,'[data-live]').hidden = false;
  return () => ({example:!example.hidden, quotes:cards.map(card=>card.read()), tender:tender.checked, required:required.value, output:explicitOutput});
}

// Load only the other static translation. Never put drafts into URLs, history or storage.
// The guide can start a fixed example. Never accept references or document flags from a link.
function guideExample(): Draft | undefined {
  if (location.search !== '?example=valves') return;
  history.replaceState(null, '', location.pathname);
  return {
    example: true, required: 'gate', tender: false,
    quotes: ['gate','ball'].map(type => ({type, reference:'', received:[]})),
  };
}
let readDraft = start(document, guideExample());
let turn = 0;
async function translate(destination: URL, push: boolean) {
  const current = ++turn;
  try {
    const response = await fetch(destination.pathname,{credentials:'omit',redirect:'error'});
    if (!response.ok) throw Error();
    const next = new DOMParser().parseFromString(await response.text(),'text/html');
    if (turn !== current) return;
    const lang = next.documentElement.lang;
    if (!['en','ar'].includes(lang) || !next.querySelector('[data-compare]')) throw Error();
    const selectors = ['.site-header','.skip','main','.site-footer','title','link[rel="canonical"]','meta[name="description"]',
      'meta[property="og:title"]','meta[property="og:description"]','meta[property="og:url"]','meta[property="og:locale"]'];
    if (selectors.some(s=>!next.querySelector(s) || !document.querySelector(s))) throw Error();
    // Initialize off-screen first so a broken translation cannot discard a live draft.
    if (next.querySelectorAll('[data-quote]').length !== 2) throw Error();
    const readNext = start(next,readDraft());
    if (push) history.pushState(null,'',destination);
    for (const selector of selectors) document.querySelector(selector)!.replaceWith(next.querySelector(selector)!);
    document.documentElement.lang = lang;
    document.documentElement.dir = next.documentElement.dir;
    readDraft = readNext;
    get(document,'main').focus();
  } catch {
    if (turn !== current) return;
    const notice = get(document,'[data-notice]');
    notice.textContent = notice.dataset.error!;
    notice.tabIndex = -1;
    notice.focus();
    if (!push) history.replaceState(null,'',new URL(get<HTMLLinkElement>(document,'link[rel="canonical"]').href).pathname);
  }
}
document.addEventListener('click',event=>{
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a.language-switch');
  if (!link || link.origin !== location.origin) return;
  event.preventDefault();
  void translate(new URL(link.href),true);
});
window.addEventListener('popstate',()=>{
  ++turn;
  if (!location.pathname.endsWith('/'+document.documentElement.lang+'/compare/')) void translate(new URL(location.href),false);
});
