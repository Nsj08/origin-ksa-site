import {expect, test} from '@playwright/test';
import en from '../../src/i18n/en.json' with {type:'json'};
import ar from '../../src/i18n/ar.json' with {type:'json'};

const examples = [
  ['841391','2382','B379:F379','impeller','المروحة'],
  ['848110','2061','B75:F75','pressure-reducing','خفض الضغط'],
  ['848130','2120','B145:F145','ANSI','ANSI'],
  ['848180','2370','B367:F367','Needle','إبرية'],
  ['848190','2398','B395:F395','stem','ساق الصمام'],
] as const;

for (const lang of ['en','ar'] as const) {
  const copy = lang === 'ar' ? ar : en;
  test(lang+' procurement examples stay item-specific, dated and separate from manufacturer evidence',async ({page})=>{
    await page.goto('/'+lang+'/browse/');
    for (const [hs, code] of examples) {
      const note = page.locator('[data-list-hs="'+hs+'"]');
      await expect(note).toContainText(code);
      await expect(note).toContainText(copy['product.listScope']);
    }
    for (const [hs, code, cells, english, arabic] of examples) {
      await page.goto('/'+lang+'/product/'+hs+'/');
      const answer = page.locator('.answer').filter({has:page.locator('[data-list-hs="'+hs+'"]')});
      await expect(answer.locator('.status.recorded')).toHaveText(copy['product.listed']);
      await expect(answer.locator('[data-list-status="listed"]')).toContainText(lang==='ar'?arabic:english);
      await expect(answer).toContainText(copy['product.listScope']);
      await expect(answer).toContainText(code);
      await expect(answer).toContainText('2026-10');
      await expect(answer.locator('q')).toHaveCount(0);
      await answer.locator('summary').click();
      await expect(answer.locator('details')).toContainText(cells);
      await expect(answer.locator('details a').first()).toHaveAttribute('href','https://lcgpa.gov.sa/p/ar_SA/MandatoryListNationalProducts/Documents');
      await expect(answer).not.toContainText(/AVK|OMS Saleri/);
      if (hs==='848130') {
        for (const term of ['2500','300',...(lang==='en'?['2 inches','4 inches']:['بوصتين','أربع بوصات'])]) {
          await expect(answer).toContainText(term);
        }
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await page.goto('/'+lang+'/product/841370/');
    await expect(page.locator('[data-list-hs]')).toHaveCount(0);
    await expect(page.locator('main')).toContainText(copy['product.listPendingAnswer']);
  });
}
