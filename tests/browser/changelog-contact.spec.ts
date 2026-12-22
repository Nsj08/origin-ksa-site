import { expect, test } from '@playwright/test';
import changelog from '../../src/content/changelog.json' with { type: 'json' };
import en from '../../src/i18n/en.json' with { type: 'json' };
import ar from '../../src/i18n/ar.json' with { type: 'json' };

test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });

test('bilingual changelog and correction routes work at 375px without JavaScript', async ({ page }) => {
  const changes = [...changelog].sort((a, b) => b.date.localeCompare(a.date));
  expect(changes.length).toBeGreaterThanOrEqual(2);
  for (const lang of ['en', 'ar'] as const) {
    const copy = lang === 'en' ? en : ar;
    await page.goto(`/${lang}/changelog/`);
    const entries = page.locator('article section');
    await expect(entries).toHaveCount(changes.length);
    for (const [i, entry] of changes.entries()) {
      await expect(entries.nth(i).locator('time')).toHaveAttribute('datetime', entry.date);
      await expect(entries.nth(i)).toContainText(entry.text[lang]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

    await page.goto(`/${lang}/about/#contact`);
    const links = page.locator('#contact a');
    await expect(links.first()).toHaveAttribute('href', 'mailto:hello@originksa.com');
    await expect(page.locator('#contact').getByRole('link', { name: copy['common.publicFeedbackLink'] }))
      .toHaveAttribute('href', 'https://github.com/Nsj08/origin-ksa-site/issues');

    await page.goto(`/${lang}/privacy/`);
    await expect(page.getByText(copy['article.emailPrivacyBody'])).toBeVisible();
    await expect(page.getByRole('link', { name: copy['article.mailProviderPrivacy'] }))
      .toHaveAttribute('href', 'https://www.namecheap.com/legal/general/privacy-policy/');
  }
});
