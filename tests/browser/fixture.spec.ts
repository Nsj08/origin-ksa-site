import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

test('real product UI handles missing, stale and single-country fixture data', async ({page}, info) => {
  test.skip(info.project.name !== 'chromium-360', 'The isolated Astro fixture build runs once.');
  const out = mkdtempSync(path.join(tmpdir(), 'origin-browser-fixture-'));
  try {
    execFileSync(process.execPath, [
      'node_modules/astro/bin/astro.mjs', 'build', '--config', 'tests/fixtures/astro.browser.config.mjs',
      '--outDir', out,
    ], {env:{...process.env, SITE_URL:'https://example.invalid', ASTRO_TELEMETRY_DISABLED:'1'}});
    await page.route('https://example.invalid/**', route => {
      const pathname = new URL(route.request().url()).pathname;
      const file = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
      return route.fulfill({path:path.join(out,file)});
    });
    await page.goto('https://example.invalid/en/product/848180/');
    await expect(page.getByRole('heading',{level:1})).toHaveText('Fixture valve with a single supplier');
    await expect(page.locator('.notice')).toContainText('more than two years old');
    await expect(page.locator('.answer-grid article').nth(2)).toContainText('High');
    await expect(page.locator('.bar-row:visible')).toHaveCount(1);
    await expect(page.locator('.bar-row:visible')).toContainText('100%');
    await expect(page.locator('.scenarios dd')).toHaveText(['0%','0%','0%']);
    await page.locator('select[name=year]').selectOption('2000');
    await expect(page.locator('[data-chart-year="2000"]')).toContainText('No import data for this year');
    await expect(page.locator('.bar-row:visible')).toHaveCount(0);
    await page.goto('https://example.invalid/en/product/841311/');
    await expect(page.getByRole('heading',{level:1})).toHaveText('Fixture pump with no data');
    await expect(page.locator('.answer-grid article').nth(1)).toContainText('Not checked yet');
    await expect(page.locator('[data-year-controls]')).toHaveCount(0);

    await page.route('https://feedback.example.invalid/**', route => route.fulfill({ body: 'Feedback fixture' }));
    let feedbackRequests = 0;
    page.on('request', request => {
      if (new URL(request.url()).hostname === 'feedback.example.invalid') feedbackRequests += 1;
    });
    for (const lang of ['en', 'ar']) {
      await page.goto(`https://example.invalid/${lang}/`);
      const query = 'not-a-product اختبار & extra=do-not-set';
      await page.getByRole('combobox').fill(query);
      const prefill = page.locator('[data-open-prefilled-feedback]');
      await expect(prefill).toBeVisible();
      await expect(page.locator('[data-search-feedback] p')).toBeVisible();
      expect(feedbackRequests).toBe(lang === 'en' ? 0 : 1);
      const blank = page.locator('footer a[href^="https://feedback.example.invalid/"]');
      await expect(blank).toHaveAttribute('href', 'https://feedback.example.invalid/form?source=preview');
      const requestReady = page.waitForRequest('https://feedback.example.invalid/**');
      await prefill.click();
      const request = await requestReady;
      const destination = new URL(request.url());
      expect(destination.searchParams.get('entry.123456789')).toBe(query);
      expect(destination.searchParams.get('source')).toBe('preview');
      expect(destination.searchParams.has('extra')).toBe(false);
      expect(request.headers().referer).toBeUndefined();
    }
    expect(feedbackRequests).toBe(2);
    for (const lang of ['en','ar']) {
      await page.goto(`https://example.invalid/${lang}/impact/`);
      const pilot = page.locator('section[aria-labelledby="buyer-pilot"]');
      const tasks = pilot.locator('dl > div');
      await expect(pilot).toContainText('synthetic-ui-test');
      await expect(tasks).toHaveCount(3);
      await expect(tasks.nth(0)).toContainText('70.5');
      await expect(tasks.nth(1)).toContainText(lang === 'en' ? 'No recorded attempts' : 'لم تُسجّل أي محاولة');
      await expect(tasks.nth(2)).toContainText(lang === 'en' ? 'No timed independent completions' : 'لم يُسجّل وقت');
      await expect(pilot.locator('time').last()).toHaveAttribute('datetime','2026-12-05');
    }
  } finally {
    rmSync(out,{recursive:true,force:true});
  }
});
