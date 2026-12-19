import { test, expect, type Locator, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import ar from '../../src/i18n/ar.json' with { type:'json' };
import en from '../../src/i18n/en.json' with { type:'json' };
import makers from '../../src/data/makers.json' with {type:'json'};

const a = '[data-quote="a"]', b = '[data-quote="b"]';
const marker = 'demo-private-92';
const avk = makers.find(m=>m.id==='avk-saudi')!;
const oms = makers.find(m=>m.id==='oms-saleri-saudia')!;
async function expectSource(card:Locator, maker:typeof makers[number], lang:'en'|'ar') {
  const source = card.locator('[data-types]:visible');
  await expect(source).toHaveCount(1);
  await expect(source).toContainText(maker.claim[lang]);
  await expect(source.locator('a:visible')).toHaveAttribute('href',maker.source);
  await expect(card.locator('[data-note="covered"]')).toBeVisible();
  await expect(card.locator('[data-note="uncovered"]')).toBeHidden();
}
const example = async (page:Page) => {
  await page.locator(a+' [data-type]').selectOption('gate');
  await page.locator(a+' [data-ref]').fill('G-15 '+marker+' <b>x</b>');
  await page.locator(a+' [data-doc="sheet"]').check();
  await page.locator(b+' [data-type]').selectOption('ball');
  await page.locator(b+' [data-ref]').fill('B-32');
};

for (const lang of ['en','ar'] as const) {
  const words = lang === 'ar' ? ar : en;
  const other = lang==='ar' ? 'en' : 'ar';
  const opposite = lang==='ar' ? en : ar;
  test(lang+' scopes each source and each supplier request, even after translation and back',async ({page,context})=>{
    const calls:string[]=[];
    const copies:string[]=[];
    await page.exposeFunction('saveCopy',(s:string)=>{copies.push(s);});
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:(window as any).saveCopy}});
      window.print=()=>{document.documentElement.dataset.printed='called';};
    });
    await page.goto('/'+lang+'/');
    await page.getByRole('link',{name:words['compare.title']}).click();
    page.on('request',r=>calls.push(r.url()+' '+(r.postData()??'')));
    const first=page.locator(a), second=page.locator(b);
    await example(page);
    await expectSource(first,avk,lang);
    await expectSource(second,oms,lang);
    await expect(page.locator('[data-different]')).toBeVisible();
    await expect(first.locator('.scope-line')).toContainText(words['product.checkModel']);
    await expect(second.locator('.scope-line')).toContainText(words['product.checkModel']);
    const draftA=await first.locator('textarea').inputValue();
    const draftB=await second.locator('textarea').inputValue();
    expect(draftA).toContain('G-15');
    expect(draftA).not.toContain('B-32');
    expect(draftA).not.toContain(words['compare.sheet']);
    expect(draftB).toContain(words['compare.sheet']);
    expect(draftB).toContain('B-32');
    expect(draftB).not.toContain(marker);
    await second.getByRole('button',{name:words['compare.copy']}).click();
    await expect.poll(()=>copies).toEqual([draftB]);
    const required=page.locator('[data-required]');
    await required.selectOption('gate');
    await expect(first.locator('[data-mismatch]')).toBeHidden();
    await expect(second.locator('[data-mismatch]')).toBeVisible();
    expect(await first.locator('textarea').inputValue()).toBe(draftA);
    const revised=await second.locator('textarea').inputValue();
    expect(revised).toContain(words['compare.requote'].replace('{type}',words['compare.gate']));
    expect(revised).toContain('B-32');
    expect(revised).not.toContain('G-15');
    await page.locator('[data-output]').selectOption(other);
    expect(await second.locator('textarea').inputValue()).toContain(opposite['compare.ball']);
    await page.locator('[data-tender]').check();
    expect(await second.locator('textarea').inputValue()).toContain(opposite['compare.newTender']);
    await page.locator('.language-switch').click();
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(page).toHaveURL('/'+other+'/compare/');
    await expect(first.locator('[data-ref]')).toHaveValue(/G-15/);
    await expect(first.locator('[data-doc="sheet"]')).toBeChecked();
    await expect(page.locator('[data-tender]')).toBeChecked();
    await expectSource(first,avk,other);
    await expectSource(second,oms,other);
    await page.goBack();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(second.locator('[data-ref]')).toHaveValue('B-32');
    await expect(page.locator('[data-output]')).toHaveValue(other);
    expect(await second.locator('textarea').inputValue()).toContain(opposite['compare.ball']);
    await expect(required).toHaveValue('gate');
    await required.selectOption('');
    expect(await second.locator('textarea').inputValue()).toContain(opposite['compare.tender']);
    await page.locator('[data-output]').selectOption(lang);
    await page.locator('[data-print]').click();
    await expect(page.locator('html')).toHaveAttribute('data-printed','called');
    await page.emulateMedia({media:'print'});
    await expect(first.locator('[data-print-text]')).toBeVisible();
    expect(await first.locator('[data-print-text]').textContent()).toBe(await first.locator('textarea').inputValue());
    await expect(first.locator('[data-print-text] b')).toHaveCount(0);
    await expect(first.locator('[data-types]:visible')).toContainText(avk.claim[lang]);
    await expect(second.locator('[data-types]:visible')).toContainText(oms.claim[lang]);
    await page.emulateMedia({media:'screen'});
    for(const box of await second.locator('[data-doc]').all()) await box.check();
    await expect(second.locator('[data-remaining]')).toHaveText(words['compare.verify']);
    await expect(second.locator('.scope-line')).toContainText(words['product.checkModel']);
    expect(await second.locator('textarea').inputValue()).toContain(words['compare.complete']);
    await second.locator('[data-type]').selectOption('butterfly');
    await expect(second.locator('[data-doc]:checked')).toHaveCount(0);
    await expectSource(second,avk,lang);
    await second.locator('[data-type]').selectOption('globe');
    await expect(second.locator('[data-types]:visible')).toHaveCount(0);
    await expect(second.locator('[data-note="uncovered"]')).toBeVisible();
    await expect(second.locator('[data-note="covered"]')).toBeHidden();
    await expectSource(first,avk,lang);
    await first.locator('[data-ref]').fill('B-32');
    await expect(first.locator('[data-doc]:checked')).toHaveCount(0);
    await expect(page.locator('[data-same]')).toBeVisible();
    await page.locator('[data-clear]').click();
    await expect(first.locator('[data-ref]')).toHaveValue('');
    await expect(second.locator('[data-ref]')).toHaveValue('');
    expect(calls.join(' ')).not.toContain(marker);
    expect(calls.every(url=>url.startsWith(new URL(page.url()).origin+'/'))).toBe(true);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length,history.state])).toEqual([0,0,null]);
  });

  test(lang+' keeps the fallback selected, the unknown item unresolved and the draft on a translation failure',async({page})=>{
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error())}}));
    await page.goto('/'+lang+'/compare/#uncertain');
    const first=page.locator(a);
    await expect(first.locator('[data-type]')).toHaveValue('uncertain');
    await expect(first.locator('[data-documents]')).toBeHidden();
    expect(await first.locator('textarea').inputValue()).toContain(words['compare.askUncertain']);
    await first.locator('[data-copy]').focus();
    await page.keyboard.press('Enter');
    await expect(first.locator('[data-result]')).toHaveText(words['compare.fallback']);
    await expect(first.locator('textarea')).toBeFocused();
    expect(await first.locator('textarea').evaluate((el:HTMLTextAreaElement)=>el.selectionEnd-el.selectionStart===el.value.length)).toBe(true);
    for (const kind of ['seal','actuator','dosing','unknown','848180']) {
      await first.locator('[data-type]').selectOption(kind);
      await expect(first.locator('[data-types]:visible')).toHaveCount(0);
      await expect(first.locator('[data-note]:visible')).toHaveCount(1);
    }
    await first.locator('[data-ref]').fill('ref-42');
    await page.route('**/'+other+'/compare/',async route=>{
      const response = await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace('data-messages=', 'data-incomplete=')});
    });
    await page.locator('.language-switch').click();
    await expect(page.locator('[data-notice]')).toHaveText(words['compare.langError']);
    await expect(first.locator('[data-ref]')).toHaveValue('ref-42');
    await first.locator('[data-ref]').fill('ref-43');
    await expect(page.locator('[data-notice]')).toBeEmpty();
    await page.route('**/'+other+'/compare/',route=>route.abort());
    await page.locator('.language-switch').click();
    await expect(page.locator('[data-notice]')).toHaveText(words['compare.langError']);
    await expect(first.locator('[data-ref]')).toHaveValue('ref-43');
    await first.locator('[data-type]').selectOption('gate');
    await page.locator(b+' [data-type]').selectOption('848180');
    await expect(page.locator('[data-different]')).toBeHidden();
  });

  test(lang+' carries only the selected type from the product page and asks for the known size',async ({page})=>{
    await page.goto('/'+lang+'/product/848180/');
    const quick=page.locator('.answer-grid article').first();
    await expect(quick).toContainText(words['product.checkModel']);
    await expect(quick).not.toContainText(words['product.confirmed']);
    await page.locator('#makers select').selectOption('ball');
    await expect(page.locator('[data-compare-link]')).toHaveAttribute('href','/'+lang+'/compare/#ball');
    await page.locator('[data-sheet-link]').click();
    const source = page.locator('[data-scope]:visible');
    await expect(page.locator('[data-kind]')).toHaveValue('ball');
    await expect(page.locator('[data-uncovered]')).toBeHidden();
    await expect(source).toHaveAttribute('data-scope','ball');
    await expect(source).toContainText(oms.claim[lang]);
    await expect(source.locator('[data-origin-count="maker-source"]')).toHaveAttribute('href',oms.source);
    await page.locator('[data-kind]').selectOption('globe');
    await expect(page.locator('[data-uncovered]')).toBeVisible();
    await expect(source).toHaveCount(0);
    for (const type of ['gate','butterfly']) {
      await page.locator('[data-kind]').selectOption(type);
      await expect(page.locator('[data-uncovered]')).toBeHidden();
      await expect(source).toContainText(avk.claim[lang]);
      await expect(source.locator('[data-origin-count="maker-source"]')).toHaveAttribute('href',avk.source);
    }
    await page.locator('[data-kind]').selectOption('');
    await expect(source).toHaveCount(2);
    await expect(page.locator('[data-uncovered]')).toBeHidden();
    await page.locator('[data-size]').fill('DN50');
    expect(await page.locator('#supplier-message').inputValue()).toContain(words['sheet.askValve']);
    await page.goto('/'+lang+'/supplier-questions/848130/');
    const size=lang==='en'?'2 inch':'بوصتين';
    await page.locator('[data-size]').fill(size);
    const message=await page.locator('#supplier-message').inputValue();
    expect(message).toContain(words['compare.check']);
    expect(message).toContain(size);
    expect(message).toContain(words['sheet.askSized']);
  });

  test(lang+' provides a printable worksheet when scripts are unavailable',async ({browser,baseURL})=>{
    const context=await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:360,height:740}});
    try {
      const page=await context.newPage();
      await page.goto('/'+lang+'/compare/');
      await expect(page.locator('[data-paper] section')).toHaveCount(2);
      await expect(page.locator('[data-paper]')).toContainText(words['compare.paper']);
      for (const maker of [avk,oms]) {
        const row = page.locator('[data-paper] p').filter({hasText:maker.claim[lang]});
        await expect(row).toBeVisible();
        await expect(row.getByRole('link',{name:maker.name[lang]})).toHaveAttribute('href',maker.source);
      }
      await expect(page.locator('[data-live]')).toBeHidden();
      await page.locator('[data-paper] a.touch-link').click();
      await expect(page.locator('#supplier-message')).toBeVisible();
    } finally {await context.close();}
  });
}

test('every Arabic route fits 360, 375 and 1440 CSS pixels, plus comparisons at 200% text',async({page},info)=>{
  test.skip(info.project.name!=='chromium-360','One full route matrix per build.');
  test.setTimeout(180000);
  const routes=readdirSync('dist/ar',{recursive:true,encoding:'utf8'}).filter(path=>path.endsWith('index.html'));
  expect(routes.length).toBeGreaterThanOrEqual(52);
  for(const width of [360,375,1440]){
    await page.setViewportSize({width,height:900});
    for(const path of routes){
      const route='/ar/'+path.replace(/index\.html$/,'');
      await page.goto(route);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator('html')).toHaveAttribute('dir','rtl');
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),route+' '+width).toBeLessThanOrEqual(width+1);
    }
  }
  for(const lang of ['en','ar']){
    await page.setViewportSize({width:360,height:840});
    await page.goto('/'+lang+'/compare/');
    await example(page);
    await page.evaluate(()=>{document.documentElement.style.fontSize='34px';});
    expect(await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize))).toBe(34);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
  }
});

test('both filled comparisons print on one A4 page',async({page},info)=>{
  test.skip(info.project.name!=='chromium-360','Chromium PDF generation once per build.');
  for(const lang of ['en','ar']){
    await page.goto('/'+lang+'/compare/');
    await example(page);
    await page.locator('[data-tender]').check();
    for(const requirement of ['', 'gate']){
      await page.locator('[data-required]').selectOption(requirement);
      await page.emulateMedia({media:'print'});
      await page.evaluate(()=>document.fonts.ready);
      const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});
      expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
      await page.emulateMedia({media:'screen'});
    }
  }
});
