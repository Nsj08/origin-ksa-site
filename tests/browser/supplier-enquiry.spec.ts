import {expect, test} from '@playwright/test';
import en from '../../src/i18n/en.json' with {type:'json'};
import ar from '../../src/i18n/ar.json' with {type:'json'};
import products from '../../src/data/products.json' with {type:'json'};
import makers from '../../src/data/makers.json' with {type:'json'};

test.use({viewport:{width:375,height:812}});

for (const lang of ['en','ar'] as const) {
  const copy = lang === 'ar' ? ar : en;

  test(`${lang} prepares a private model-specific enquiry and preserves the maker claim’s scope`, async ({page}) => {
    const reference = 'P-241/B <b>buyer-ref-8176</b> $&';
    const records = products.find(row => row.hs6 === '848180')!.makers;
    const copied: string[] = [];
    await page.exposeFunction('captureSupplierClipboard',(value: string) => { copied.push(value); });
    await page.addInitScript(() => {
      const api = window as unknown as {captureSupplierClipboard:(text:string)=>Promise<void>};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:api.captureSupplierClipboard}});
    });
    await page.goto(`/${lang}/supplier-questions/848180/`);
    const evidence = page.getByRole('region',{name:copy['sheet.evidenceTitle']});
    await expect(evidence.locator('[data-scope]:visible')).toHaveCount(records.length);
    for (const maker of records) {
      const claim = lang === 'ar' ? maker.claim_ar : maker.claim;
      const row = evidence.locator('[data-scope]').filter({hasText:claim});
      await expect(row.getByText(claim,{exact:true})).toBeVisible();
      await expect(row.getByRole('link',{name:copy['sheet.makerSource']})).toHaveAttribute('href',maker.source);
    }
    await expect(evidence.locator('[data-uncovered]')).toBeHidden();
    await expect(evidence).toContainText(copy['sheet.broadValveLimit']);

    const requests: string[] = [];
    page.on('request', request => requests.push(request.url() + (request.postData() || '')));
    const model = page.getByLabel(copy['sheet.modelLabel']);
    const tender = page.getByLabel(copy['sheet.forTender']);
    const message = page.getByRole('textbox',{name:copy['sheet.messageLabel']});
    const before = await message.inputValue();
    expect(before).toContain(copy['sheet.askValve']);
    expect(before).not.toContain(copy['sheet.askTender']);
    await model.fill(reference);
    await tender.check();
    const text = await message.inputValue();
    expect(text).toContain(reference);
    expect(text).toContain(copy['sheet.askTender']);
    await page.getByRole('button',{name:copy['sheet.copy']}).click();
    await expect.poll(() => copied).toEqual([text]);
    await page.emulateMedia({media:'print'});
    const printed = page.locator('[data-print-message]');
    await expect(printed).toHaveText(text);
    expect(await printed.innerHTML()).not.toContain('<b>');
    await expect(printed).toBeVisible();
    await expect(model).toBeHidden();

    await page.emulateMedia({media:'screen'});
    await model.fill('');
    await tender.uncheck();
    await expect(message).toHaveValue(before);
    expect(requests.every(request => !request.includes('buyer-ref-8176'))).toBeTruthy();
    expect(page.url()).not.toContain('buyer-ref-8176');
    expect(await page.locator('a').evaluateAll(links => links.some(link => link.getAttribute('href')?.includes('buyer-ref-8176')))).toBe(false);
    expect(await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]))).not.toContain('buyer-ref-8176');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test(`${lang} supplier language keeps the buyer's model, size, type and tender choice local`, async ({page}) => {
    const other = lang === 'ar' ? 'en' : 'ar';
    const words = lang === 'ar' ? en : ar;
    const requests: string[] = [];
    const copies: string[] = [];
    await page.exposeFunction('saveSupplierCopy',(s:string)=>{ copies.push(s); });
    await page.addInitScript(()=>{
      const api = window as unknown as {saveSupplierCopy:(s:string)=>Promise<void>};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:api.saveSupplierCopy}});
    });
    page.on('request',r=>requests.push(r.url()+' '+(r.postData()||'')));
    for (const code of ['848180','848130','841370','841391','841382']) {
      await page.goto('/'+lang+'/supplier-questions/'+code+'/');
      const field = page.getByLabel(copy['sheet.language']);
      const message = page.locator('#supplier-message');
      const ref = 'buyer-ref-8176';
      await expect(field).toHaveValue(lang);
      if (code === '848180') await page.locator('[data-kind]').selectOption('ball');
      if (code.startsWith('848')) await page.locator('[data-size]').fill('DN50');
      await page.locator('#model-reference').fill(ref);
      await page.locator('#tender-enquiry').check();
      const before = await message.inputValue();
      await field.selectOption(other);
      await expect(page.locator('html')).toHaveAttribute('lang',lang);
      await expect(message).toHaveAttribute('lang',other);
      await expect(message).toHaveAttribute('dir',other==='ar'?'rtl':'ltr');
      const translated = await message.inputValue();
      expect(translated).toContain(words['sheet.askOrigin']);
      expect(translated).toContain(words['sheet.askTender']);
      expect(translated).toContain(ref);
      if (code === '848180' || code === '848130') {
        expect(translated).toContain('DN50');
        expect(translated).toContain(words[code==='848180'?'compare.ball':'compare.check']);
        expect(translated).toContain(words['sheet.askSized']);
      } else {
        expect(translated).toContain(words[code==='841370'?'sheet.askPump':code==='841391'?'sheet.askPart':'sheet.askElevator']);
        expect(translated).toContain(products.find(p=>p.hs6===code)!.name[other]);
      }
      if (code==='848180') {
        const oms = makers.find(m=>m.id==='oms-saleri-saudia')!;
        await expect(page.locator('[data-uncovered]')).toBeHidden();
        await expect(page.locator('[data-scope]:visible')).toContainText(oms.claim[lang]);
        expect(translated).not.toContain(oms.name[other]);
      }
      await expect(page.locator('[data-print-message]')).toHaveText(translated);
      await expect(page.locator('[data-print-message]')).toHaveAttribute('lang',other);
      await page.locator('[data-question-sheet-copy]').click();
      await expect.poll(()=>copies.at(-1)).toEqual(translated);
      await field.selectOption(lang);
      await expect(message).toHaveValue(before);
      await expect(page.locator('#tender-enquiry')).toBeChecked();
      if (code==='848180') {
        await page.locator('[data-kind]').selectOption('globe');
        await expect(page.locator('[data-uncovered]')).toBeVisible();
        await expect(page.locator('[data-scope]:visible')).toHaveCount(0);
        await field.selectOption(other);
        expect(await message.inputValue()).toContain(words['compare.globe']);
        await expect(page.locator('[data-uncovered]')).toBeVisible();
        await expect(page.getByRole('link',{name:copy['sheet.makerSource']})).toHaveCount(0);
      }
      expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,history.state]))).not.toContain(ref);
      expect(page.url()).not.toContain(ref);
    }
    expect(requests.some(s=>s.includes('buyer-ref-8176'))).toBe(false);
  });

  test(`${lang} supplier can read the request without scripts and buyers see no maker claim for an uncovered group`, async ({browser,baseURL}) => {
    const context = await browser.newContext({baseURL,javaScriptEnabled:false});
    try {
      const page = await context.newPage();
      for (const [code,request] of [['841370','sheet.askPump'],['841391','sheet.askPart'],['841382','sheet.askElevator']] as const) {
        await page.goto(`/${lang}/supplier-questions/${code}/`);
        const evidence=page.getByRole('region',{name:copy['sheet.evidenceTitle']});
        const product=products.find(row=>row.hs6===code)!;
        if (!product.makers.length) {
          await expect(evidence).toContainText(copy['sheet.noEvidence']);
          await expect(evidence.getByRole('link',{name:copy['sheet.makerSource']})).toHaveCount(0);
        }
        await expect(page.getByLabel(copy['sheet.modelLabel'])).toBeHidden();
        const message=page.getByRole('textbox',{name:copy['sheet.messageLabel']});
        await expect(message).toBeVisible();
        expect(await message.inputValue()).toContain(copy[request]);
      }
    } finally {
      await context.close();
    }
  });
}

test('a long reference and tender clause fit the printed A4 enquiry in both languages',async ({page},info) => {
  test.skip(info.project.name !== 'chromium-360','Read the Chromium PDF for both languages once.');
  for (const lang of ['en','ar'] as const) {
    const copy=lang==='ar'?ar:en;
    await page.goto(`/${lang}/supplier-questions/848180/`);
    await page.getByLabel(copy['sheet.modelLabel']).fill('م'.repeat(96));
    await page.getByLabel(copy['sheet.forTender']).check();
    await page.emulateMedia({media:'print'});
    await page.evaluate(()=>document.fonts.ready);
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});
    expect(pdf.toString('latin1')).toMatch(/\/Count 1\b/);
    await page.emulateMedia({media:'screen'});
  }
});
