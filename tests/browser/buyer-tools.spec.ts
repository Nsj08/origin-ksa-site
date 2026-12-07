import { expect, test } from '@playwright/test';
import products from '../../src/data/products.json' with { type: 'json' };
import en from '../../src/i18n/en.json' with { type: 'json' };
import ar from '../../src/i18n/ar.json' with { type: 'json' };

const code = '848180';
const product = products.find(entry => entry.hs6 === code)!;
const latest = product.years.at(-1)!;

for (const lang of ['en', 'ar'] as const) {
  test(`${lang} supplier sheet copy, printing, public share and SAR conversion`, async ({ page }) => {
    const copy = lang === 'ar' ? ar : en;
    const actions: string[] = [];
    await page.exposeFunction('recordBuyerAction', (detail: string) => { actions.push(detail); });
    await page.addInitScript(() => {
      const api = window as unknown as { recordBuyerAction: (detail: string) => void };
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => api.recordBuyerAction(text) },
      });
      window.print = () => api.recordBuyerAction('print called');
      document.addEventListener('origin:buyer-action', event => api.recordBuyerAction((event as CustomEvent).detail));
    });

    await page.goto(`/${lang}/product/${code}/`);
    const whatsapp = page.getByRole('link', { name: copy['common.whatsAppShare'] });
    const shareUrl = new URL((await whatsapp.getAttribute('href'))!);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(shareUrl.origin).toBe('https://wa.me');
    expect(shareUrl.searchParams.get('text')).toBe(product.name[lang] + '\n' + canonical);

    const imports = page.locator(`[data-chart-year="${latest.year}"]`);
    await imports.locator('summary').click();
    const riyals = Math.round(latest.partners[0].value * 3.75).toLocaleString('en-US');
    await expect(imports.locator('tbody tr').first().locator('td').last()).toHaveText(`${riyals} ${copy['product.sar']}`);

    await page.getByRole('link', { name: copy['sheet.title'] }).click();
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy['sheet.title']);
    await expect(page.locator('main ol li')).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    const message = await page.getByRole('textbox', { name: copy['sheet.messageLabel'] }).inputValue();
    expect(message).toContain(code);
    await page.getByRole('button', { name: copy['sheet.copy'] }).click();
    await expect(page.getByText(copy['sheet.copied'])).toBeVisible();
    await page.getByRole('button', { name: copy['sheet.print'] }).click();
    await expect.poll(() => actions).toEqual([message, 'question-sheet-copy', 'question-sheet-print', 'print called']);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('main ol')).toBeVisible();
    await expect(page.getByRole('button', { name: copy['sheet.print'] })).toBeHidden();
  });
}

test('supplier question sheets fit a single A4 page', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-360', 'Chromium PDF output checks both languages.');
  await page.emulateMedia({ media: 'print' });
  for (const lang of ['en', 'ar']) {
    for (const { hs6 } of products) {
      const route = `/${lang}/supplier-questions/${hs6}/`;
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
      expect.soft(pdf.toString('latin1'), route).toMatch(/\/Count 1\b/);
    }
  }
});
