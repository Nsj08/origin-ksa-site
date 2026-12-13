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
