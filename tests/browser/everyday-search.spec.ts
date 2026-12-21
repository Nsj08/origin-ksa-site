import { expect, test } from '@playwright/test';

import en from '../../src/i18n/en.json' with {type:'json'};
import ar from '../../src/i18n/ar.json' with {type:'json'};
import directory from '../../src/data/makers.json' with {type:'json'};

for (const lang of ['en', 'ar'] as const) {
  test(`${lang} water search offers a likely group and keeps the mechanism guidance`, async ({page}) => {
    await page.goto(`/${lang}/`);
    const input = page.getByRole('combobox');
    const refinement = await page.locator('origin-search').getAttribute('data-water');
    for (const term of ['مضخات ماء', 'مضخة موية', 'طرمبة للموية', '٢ بوصة طرمبات المويه', 'water pump 2"', '2 inch water pumps']) {
      await input.fill(term);
      const result = page.getByRole('option');
      await expect(result).toHaveCount(1);
      await expect(result).toContainText(refinement!);
      await expect(result).toHaveAttribute('href',`/${lang}/product/841370/`);
    }
    await input.press('Enter');
    await expect(page).toHaveURL(`/${lang}/product/841370/`);
  });

  test(`${lang} search matches token order, a middle size, and transliterated trade words`,async ({page})=>{
    await page.goto(`/${lang}/`);
    const input = page.getByRole('combobox');
    const result = page.getByRole('option').first();
    for(const [term,code] of [
      ['pump for sewage','841370'], ['محبس عدم رجوع ٢ بوصة','848130'],
      ['ball 2 inches valve','848180'], ['balf','848180'], ['raddad','848130'],
      ['liquid elevator','841382'], ['parts for liquid lifting equipment','841392'],
    ]) {
      await input.fill(term);
      await expect(result).toHaveAttribute('href',`/${lang}/product/${code}/`);
    }
    await input.fill('Unknowncounterbrand926 valve');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await expect(page.locator('[data-empty] a').last()).toHaveAttribute('href',`/${lang}/about/#contact`);
  });

  test(`${lang} explains ambiguous and out-of-catalogue purchases without ranking a product`, async ({page}) => {
    const copy = lang === 'ar' ? ar : en;
    await page.goto(`/${lang}/`);
    const input = page.getByRole('combobox');
    const empty = page.locator('[data-empty]');
    for (const [term, message] of [
      ['actuator', copy['search.clarifyActuator']],
      ['المشغّل', copy['search.clarifyActuator']],
      ['mechanical seal', copy['search.mechanicalSeal']],
      ['مانع تسرّب ميكانيكي', copy['search.mechanicalSeal']],
      ['Unknowncounterbrand926', copy['search.empty']],
    ]) {
      await input.fill(term);
      await expect(empty.locator('[data-empty-message]')).toHaveText(message);
      await expect(empty).toBeVisible();
      await expect(page.getByRole('option')).toHaveCount(0);
      await expect(page.locator('[data-announcement]')).toHaveText(message);
      await expect(empty.getByRole('link', {name:copy['common.request']})).toHaveAttribute('href',`/${lang}/about/#contact`);
    }
    await input.fill('valve body');
    await expect(page.getByRole('option').first()).toHaveAttribute('href',`/${lang}/product/848190/`);
    await expect(empty).toBeHidden();
  });

  test(`${lang} maker search and valve filter use only approved coverage`,async ({page})=>{
    await page.goto(`/${lang}/`);
    const input = page.getByRole('combobox');
    await input.fill('AVK');
    const result = page.getByRole('option').first();
    await expect(result).toContainText('AVK Saudi');
    await expect(result).toHaveAttribute('href',new RegExp(`^/${lang}/(?:product/848180/#makers|maker/[a-z0-9-]+/)$`));
    const maker = directory.find(m=>m.id==='oms-saleri-saudia')!;
    await input.fill(maker.name[lang]);
    await expect(result).toContainText(maker.name[lang]);
    await expect(result).toHaveAttribute('href',`/${lang}/maker/${maker.id}/`);
    await page.goto(`/${lang}/product/848180/#makers`);
    const makers = page.locator('#makers');
    const filter = makers.getByRole('combobox');
    const avk=makers.getByRole('row').filter({hasText:'AVK Saudi'});
    const oms=makers.getByRole('row').filter({hasText:maker.name[lang]});
    await expect(avk).toBeVisible();
    await expect(oms).toBeVisible();
    for (const type of ['gate','butterfly']) {
      await filter.selectOption(type);
      await expect(avk).toBeVisible();
      await expect(oms).toBeHidden();
      await expect(makers.getByRole('status')).toBeHidden();
    }
    await filter.selectOption('ball');
    await expect(makers.getByRole('status')).toBeHidden();
    await expect(avk).toBeHidden();
    await expect(oms).toBeVisible();
    await expect(oms).toContainText(maker.claim[lang]);
    await expect(oms.locator('[data-origin-count="maker-source"]')).toHaveAttribute('href',maker.source);
    await filter.selectOption('globe');
    await expect(makers.getByRole('status')).toBeVisible();
    await expect(avk).toBeHidden();
    await expect(oms).toBeHidden();
    await expect(makers.locator('[data-maker-hs]:visible')).toHaveCount(0);
    await filter.selectOption('');
    await expect(avk).toBeVisible();
    await expect(oms).toBeVisible();
    await expect(makers.getByRole('status')).toBeHidden();
  });

  test(`${lang} ball valve plurals and sizes resolve to 848180 with keyboard navigation`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    const input = page.getByRole('combobox');
    const result = page.getByRole('option');
    for (const term of [
      'صمامات كروية', 'محابس كروية', 'صمام كروي ٢٥ مم', '٢٥ مم محابس كروية',
      'ball valves', '2 inch ball valve', 'ball valve 1/2 inch', '1-1/2 inch ball valve',
      'ball valve 2"', '2″ ball valve', 'ball valve 2.5 in', 'ball valve (2 in.)',
    ]) {
      await input.fill(term);
      await expect(result).toHaveCount(1);
      await expect(result).toHaveAttribute('href', `/${lang}/product/848180/`);
    }

    await input.press('Escape');
    await expect(result).not.toBeVisible();
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', 'product-result-848180');
    await input.press('Enter');
    await expect(page).toHaveURL(`/${lang}/product/848180/`);
  });
}
