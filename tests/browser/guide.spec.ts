import { expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import ar from '../../src/i18n/ar.json' with { type: 'json' };

for (const lang of ['en','ar'] as const) {
  const copy = lang === 'en' ? en : ar;
  const other = lang === 'en' ? 'ar' : 'en';
  const translated = lang === 'en' ? ar : en;

  test(lang+' quick guide to a fictional mismatch, translation and clean start', async ({page}) => {
    await page.addInitScript(() => {
      window.print = () => { document.documentElement.dataset.printed = 'yes'; };
    });
    await page.goto('/'+lang+'/');
    const guide = page.locator('main').getByRole('link',{name:copy['common.guide']});
    await guide.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/'+lang+'/guide/');
    await expect(page.locator('h1')).toHaveText(copy['guide.title']);
    await expect(page.locator('main ol li')).toHaveCount(4);
    await page.evaluate(()=>document.fonts.ready);
    const numbers = page.locator('.step-num');
    await expect(numbers).toHaveText(['01','02','03','04']);
    expect(await numbers.evaluateAll(items=>items.every(el=>
      el.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight) + 1
    ))).toBe(true);
    await page.locator('[data-guide-print]').click();
    await expect(page.locator('html')).toHaveAttribute('data-printed','yes');
    await page.locator('.language-switch').click();
    await expect(page).toHaveURL('/'+other+'/guide/');
    await expect(page.locator('h1')).toHaveText(translated['guide.title']);
    await page.goBack();
    await page.getByRole('link',{name:copy['guide.try']}).click();
    await expect(page.locator('[data-example]')).toHaveText(copy['guide.exampleNote']);
    await expect(page).toHaveURL('/'+lang+'/compare/');
    await expect(page.locator('[data-required]')).toHaveValue('gate');
    const first = page.locator('[data-quote="a"]');
    const second = page.locator('[data-quote="b"]');
    await expect(first.locator('[data-type]')).toHaveValue('gate');
    await expect(first.locator('[data-note="covered"]')).toBeVisible();
    await expect(second.locator('[data-type]')).toHaveValue('ball');
    await expect(second.locator('[data-note="covered"]')).toBeVisible();
    await expect(second.locator('[data-types]:visible')).toContainText('OMS');
    await expect(first.locator('[data-types]:visible')).toContainText('AVK');
    await second.locator('[data-type]').selectOption('globe');
    await expect(second.locator('[data-note="uncovered"]')).toBeVisible();
    await expect(second.locator('[data-types]:visible')).toHaveCount(0);
    await second.locator('[data-type]').selectOption('ball');
    await expect(second.locator('[data-mismatch]')).toBeVisible();
    expect(await second.locator('textarea').inputValue()).toContain(copy['compare.requote'].replace('{type}',copy['compare.gate']));
    await expect(page.locator('[data-doc]:checked')).toHaveCount(0);
    for (const card of [first,second]) await expect(card.locator('[data-ref]')).toHaveValue('');
    await page.locator('.language-switch').click();
    await expect(page.locator('[data-example]')).toHaveText(translated['guide.exampleNote']);
    await page.locator('[data-clear]').click();
    await expect(page.locator('[data-example]')).toBeHidden();
    await expect(page.locator('[data-required]')).toHaveValue('');
    for (const card of [first,second]) await expect(card.locator('[data-type]')).toHaveValue('unknown');
    await page.reload();
    await expect(page.locator('[data-example]')).toBeHidden();
    await expect(first.locator('[data-type]')).toHaveValue('unknown');
  });

  test(lang+' guide search, type filter and scope of the first offer', async ({page}) => {
    await page.goto('/'+lang+'/guide/');
    await page.getByRole('link',{name:copy['guide.start']}).click();
    const search = page.getByRole('combobox');
    await search.fill(lang === 'en' ? '2 inch check valve' : 'محبس عدم رجوع بوصتين');
    await expect(page.getByRole('option').first()).toHaveAttribute('href','/'+lang+'/product/848130/');
    await search.fill(copy['search.example.ball']);
    await page.locator('#product-result-848180').click();
    await page.getByRole('link',{name:copy['makerFilter.jump']}).click();
    await page.locator('#makers select').selectOption('globe');
    await expect(page.locator('[data-no-maker-type]')).toBeVisible();
    await page.locator('#makers select').selectOption('ball');
    await expect(page.locator('[data-no-maker-type]')).toBeHidden();
    await expect(page.locator('[data-maker-hs]:visible')).toContainText('OMS');
    await expect(page.locator('[data-carry]')).toHaveText(copy['makerFilter.carry']);
    await expect(page.locator('[data-carry]')).toBeVisible();
    await page.locator('[data-compare-link]').click();
    await expect(page.locator('[data-example]')).toBeHidden();
    await expect(page.locator('[data-required]')).toHaveValue('');
    await expect(page.locator('[data-quote="a"] [data-type]')).toHaveValue('ball');
    await expect(page.locator('[data-quote="b"] [data-type]')).toHaveValue('unknown');
  });

  test(lang+' guide and worksheet are readable without scripts', async ({browser,baseURL}) => {
    const page = await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:360,height:780}});
    try {
      await page.goto('/'+lang+'/guide/');
      await expect(page.locator('main')).toContainText(copy['guide.intro']);
      await expect(page.locator('aside')).toContainText(copy['guide.second']);
      await expect(page.locator('[data-try]')).toBeHidden();
      await expect(page.locator('[data-guide-print]')).toBeHidden();
      await page.locator('main').getByRole('link',{name:copy['compare.title']}).click();
      await expect(page.locator('[data-paper]')).toBeVisible();
      await expect(page.locator('[data-live]')).toBeHidden();
    } finally {
      await page.close();
    }
  });
}

test('guide in both languages fits one A4 sheet and reflows at double text size', async ({page}, info) => {
  test.skip(info.project.name !== 'chromium-360','Chromium PDF generation once per build.');
  for (const lang of ['en','ar']) {
    await page.goto('/'+lang+'/guide/');
    await page.emulateMedia({media:'print'});
    await page.evaluate(()=>document.fonts.ready);
    const pdf = await page.pdf({format:'A4',preferCSSPageSize:true});
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>{document.documentElement.style.fontSize='34px';});
    expect(await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize))).toBe(34);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
  }
});
