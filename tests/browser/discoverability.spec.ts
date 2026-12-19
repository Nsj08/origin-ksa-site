import { expect, test } from '@playwright/test';
import about from '../../src/content/about.json' with { type: 'json' };
import en from '../../src/i18n/en.json' with { type: 'json' };
import ar from '../../src/i18n/ar.json' with { type: 'json' };

test.use({ viewport: { width: 375, height: 812 } });

for (const lang of ['en', 'ar'] as const) {
  const copy = lang === 'ar' ? ar : en;
  test(`${lang} search metadata and About page authorship`, async ({ page, request }) => {
    await page.goto(`/${lang}/`);
    const title = copy['seo.homeTitle'] + ' | ' + copy['seo.brand'];
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', copy['seo.homeDescription']);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute('href', /\/ar\/$/);
    if (lang === 'ar') {
      const questions = page.locator('header').getByRole('link', { name: copy['common.questions'] });
      await expect(questions).toBeVisible();
      await questions.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/ar\/questions\/$/);
    }
    await page.goto(`/${lang}/about/`);
    const decisions = page.locator('#project-decisions');
    await expect(decisions.getByRole('link', {name: copy['article.projectSearchEvidence']})).toHaveAttribute('href', `/${lang}/methods/#search-quality`);
    const makers = await (await request.get('/makers.json')).json() as {id: string; claim: Record<'en'|'ar', string>}[];
    const avk = makers.find(maker => maker.id === 'avk-saudi');
    const evidence = decisions.getByRole('link', {name: copy['article.projectFactoryEvidence']});
    if (avk) {
      await expect(decisions).toContainText(avk.claim[lang]);
      await expect(evidence).toHaveAttribute('href', `/${lang}/maker/${avk.id}/`);
    } else {
      await expect(evidence).toHaveCount(0);
    }
    await expect(page.locator('#why-origin')).toContainText(copy['article.whyOwnerPlaceholder']);
    await expect(page.locator('#contributions')).toContainText(about[lang].ai);
    await expect(page.locator('#contributions')).toContainText(copy['article.ownerResponsibilities']);
    await expect(page.locator('#contact a[href^="mailto:"]')).toBeVisible();
    await expect(page.locator('#contact a[href$="/issues"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test(`${lang} datasets and approved maker profiles expose microdata`, async ({ page, request }) => {
    for (const [route, downloads] of [
      ['methods', ['/indicators.csv']],
      ['makers', ['/makers.csv', '/makers.json']],
    ] as const) {
      await page.goto(`/${lang}/${route}/`);
      const dataset = page.locator('#dataset[itemtype="https://schema.org/Dataset"]');
      await expect(dataset.locator('[itemprop="name"]')).toBeVisible();
      await expect(dataset.locator('[itemprop="description"]')).toBeVisible();
      const links = dataset.locator('[itemprop="distribution"][itemtype="https://schema.org/DataDownload"] [itemprop="contentUrl"]');
      for (const [i, path] of downloads.entries()) {
        await expect(links.nth(i)).toHaveAttribute('href', path);
      }
      await expect(links).toHaveCount(downloads.length);
      await expect(page.locator('script:not([src])')).toHaveCount(0);
    }

    const response = await request.get('/makers.json');
    expect(response.ok()).toBe(true);
    const makers = await response.json() as { id: string; name: Record<'en'|'ar', string> }[];
    const links = page.locator('.maker-list a');
    await expect(links).toHaveCount(makers.length);
    for (const maker of makers) {
      await page.goto(`/${lang}/maker/${maker.id}/`);
      const org = page.locator('article[itemtype="https://schema.org/Organization"]');
      await expect(org.locator('[itemprop="name"]')).toHaveText(maker.name[lang]);
      await expect(org.locator('[itemprop="addressLocality"]')).toBeVisible();
      await expect(page.locator('script:not([src])')).toHaveCount(0);
    }
  });
}
