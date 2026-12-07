import { expect, test } from '@playwright/test';

for (const lang of ['en','ar']) {
  test(`${lang} directory narrows by city and product, and identifies the approved facility`, async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    await page.goto(`/${lang}/makers/`);
    await page.locator('[data-filter-city]').selectOption({index:1});
    await page.locator('[data-filter-type]').selectOption({index:1});
    const profile=page.locator('.maker-list li:visible a').first();
    await expect(profile).toBeVisible();
    await profile.click();
    await expect(page.locator('[data-origin-count="maker-source"]')).toHaveAttribute('href',/^https:\/\//);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if(lang==='ar') await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  });
}

test('maker downloads contain approved public fields only',async ({request})=>{
  const entries=await (await request.get('/makers.json')).json();
  expect(entries.length).toBeGreaterThan(0);
  for(const maker of entries) {
    expect(Object.keys(maker).sort()).toEqual(['activity','checked','city','claim','groups','id','name','productTypes','recheck','source','zone'].sort());
    expect(maker.groups.every((hs:string)=>/^\d{6}$/.test(hs))).toBe(true);
  }
  const csv=await (await request.get('/makers.csv')).text();
  expect(csv.split('\r\n')[0]).not.toMatch(/quote|notes|evidence|approved|archive/i);
});
