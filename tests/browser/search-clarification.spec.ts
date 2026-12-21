import {expect, test} from '@playwright/test';
import en from '../../src/i18n/en.json' with {type:'json'};
import ar from '../../src/i18n/ar.json' with {type:'json'};

for (const lang of ['en', 'ar'] as const) {
  const copy = lang === 'ar' ? ar : en;

  test(`${lang} keeps worded dimensions separate from product type`, async ({page}) => {
    await page.goto(`/${lang}/`);
    const search = page.getByRole('combobox');
    const result = page.getByRole('option').first();
    for (const query of [
      'محبس عدم رجوع بوصتين', 'بلف عدم الرجوع ٢ إنش', 'رداد مقاس إنشين',
      'two inch check valve', 'check valve two inches', 'two-inch check valve', '2-inch check valve',
    ]) {
      await search.fill(query);
      await expect(result).toHaveAttribute('href', `/${lang}/product/848130/`);
      await expect(search).toHaveValue(query);
    }
    for (const query of ['dosing pump', 'مضخة حقن', 'طرمبة جرعات']) {
      await search.fill(query);
      await expect(result).toHaveAttribute('href', `/${lang}/product/841350/`);
      await expect(result).toContainText(copy['search.dosingNote']);
    }
  });

  test(`${lang} offers a local next step without guessing a seal type or exposing the query`, async ({page}) => {
    await page.goto(`/${lang}/`);
    const search = page.getByRole('combobox');
    const empty = page.locator('[data-empty]');
    const link = empty.getByRole('link', {name:copy['search.nextStep'], exact:true});
    for (const [query, key, next] of [
      ['replacement mechanical seal', 'search.mechanicalSeal', 'seal'],
      ['ميكانيكال سيل بديل', 'search.mechanicalSeal', 'seal'],
      ['مشغّل', 'search.clarifyActuator', 'actuator'],
      ['electric actuator', 'search.clarifyActuator', 'actuator'],
      ['مضخة جرعات أم ختم ميكانيكي', 'search.clarifyPart', 'uncertain'],
      ['replacement seal', 'search.clarifyPart', 'uncertain'],
      ['مضخة حقن أو مانع تسرب بديل', 'search.clarifyPart', 'uncertain'],
      ['private-example-781', 'search.empty', 'unknown'],
      ['dosing pump or replacement seal', 'search.clarifyPart', 'uncertain'],
    ] as const) {
      await search.fill(query);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', `/${lang}/compare/#${next}`);
      await expect(empty.locator('[data-empty-message]')).toHaveText(copy[key]);
      await expect(page.locator('[data-announcement]')).toHaveText(copy[key]);
      await expect(page.getByRole('option')).toHaveCount(0);
    }
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`/${lang}/compare/#uncertain`);
    await expect(page.locator('h1')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(`/${lang}/`);
  });
}

for (const lang of ['en','ar'] as const) {
  const copy = lang === 'en' ? en : ar;
  const other = lang === 'en' ? 'ar' : 'en';
  const translated = lang === 'en' ? ar : en;

  test(lang+' asks about dosing mechanism before including a customs group in the message', async ({page,browser,baseURL})=>{
    const sheet='/'+lang+'/supplier-questions/841350/';
    const plain=await browser.newPage({baseURL,javaScriptEnabled:false});
    try {
      await plain.goto(sheet);
      const question = await plain.locator('#supplier-message').inputValue();
      expect(question).toContain(copy['sheet.pumpDetail']);
      expect(question).not.toContain('841350');
    } finally { await plain.close(); }
    await page.goto('/'+lang+'/');
    const search=page.getByRole('combobox');
    const action=page.getByRole('link',{name:copy['search.askMechanism']});
    for (const query of ['طرمبة جرعات','مضخة حقن','مضخة جرعات','طرمبة حقن']) {
      await search.fill(query);
      await expect(action).toHaveAttribute('href',query.includes('جرعات')?sheet+'#dosing':sheet);
      if (query.includes('جرعات')) await expect(page.getByRole('option').first()).toContainText(copy['compare.dosing']);
    }
    await action.click();
    expect(await page.locator('#supplier-message').inputValue()).toContain(copy['sheet.pumpClarify']);
    expect(await page.locator('#supplier-message').inputValue()).not.toContain(copy['sheet.dosingClarify']);
    await page.goto('/'+lang+'/');
    await search.fill(lang==='en'?'dosing pump':'مضخة جرعات');
    await page.getByRole('link',{name:copy['search.askMechanism']}).click();
    await expect(page).toHaveURL(sheet+'#dosing');
    const confirm=page.locator('[data-pump-confirm]');
    const message=page.locator('#supplier-message');
    const tender=page.locator('#tender-enquiry');
    await expect(tender).toBeHidden();
    await expect(confirm).not.toBeChecked();
    expect(await message.inputValue()).toContain(copy['sheet.pumpDetail']);
    await page.locator('#model-reference').fill('DEMO-05');
    await page.locator('[data-sheet-language]').selectOption(other);
    expect(await message.inputValue()).toContain(translated['sheet.pumpDetail']);
    expect(await message.inputValue()).toContain(translated['sheet.dosingClarify']);
    expect(await message.inputValue()).not.toContain('841350');
    await confirm.check();
    await tender.check();
    const request=await message.inputValue();
    for (const term of ['841350','DEMO-05',translated['sheet.askTender'],translated['sheet.askOrigin']]) expect(request).toContain(term);
    await confirm.uncheck();
    const reset=await message.inputValue();
    expect(reset).not.toContain('841350');
    expect(reset).not.toContain(translated['sheet.askTender']);
    expect(reset).toContain(translated['sheet.pumpDetail']);
    await expect(page.locator('[data-print-message]')).toHaveText(reset);
    await expect(page).toHaveURL(sheet+'#dosing');
  });

  test(lang+' buyer can choose the requested type without inventing an offered type', async ({page})=>{
    await page.goto('/'+lang+'/');
    const input=page.getByRole('combobox');
    const requirement=page.locator('[data-require]');
    await input.fill(lang==='ar'?'صمام بوابي':'gate valve');
    await expect(requirement).toHaveAttribute('href','/'+lang+'/compare/#require-gate');
    await input.fill('848180');
    await expect(requirement).toBeHidden();
    await input.fill(lang==='ar'?'صمام بوابي':'gate valve');
    await requirement.click();
    await expect(page.locator('[data-required]')).toHaveValue('gate');
    for (const key of ['a','b']) await expect(page.locator('[data-quote="'+key+'"] [data-type]')).toHaveValue('unknown');
    await page.locator('[data-quote="b"] [data-type]').selectOption('ball');
    await expect(page.locator('[data-quote="b"] [data-mismatch]')).toBeVisible();
    await page.locator('[data-clear]').click();
    await expect(page.locator('[data-required]')).toHaveValue('');
  });
}
