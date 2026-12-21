import { expect, test } from '@playwright/test';
import makers from '../../src/data/makers.json' with {type:'json'};

const avk = makers.find(m=>m.id==='avk-saudi')!;
const oms = makers.find(m=>m.id==='oms-saleri-saudia')!;

for (const lang of ['en','ar'] as const) {
  test(`${lang} directory narrows by city and product, and identifies the approved facility`, async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    const links=page.locator('.maker-list li:visible a');
    const city=page.locator('[data-filter-city]');
    const type=page.locator('[data-filter-type]');
    for (const [maker,other] of [[avk,oms],[oms,avk]]) {
      await page.goto(`/${lang}/makers/`);
      await city.selectOption({label:other.city[lang]});
      await type.selectOption({label:maker.productTypes[0][lang]});
      await expect(links).toHaveCount(0);
      await expect(page.locator('[data-no-makers]')).toBeVisible();
      await city.selectOption({label:maker.city[lang]});
      await expect(page.locator('[data-no-makers]')).toBeHidden();
      await expect(links).toHaveCount(1);
      await expect(links).toHaveText(maker.name[lang]);
      await links.click();
      await expect(page).toHaveURL(`/${lang}/maker/${maker.id}/`);
      await expect(page.locator('[itemprop="addressLocality"]')).toHaveText(maker.city[lang]);
      await expect(page.locator('[itemprop="description"]')).toHaveText(maker.claim[lang]);
      const source=page.locator('[data-origin-count="maker-source"]');
      await expect(source).toHaveAttribute('href',/^https:\/\//);
      await expect(source).toHaveAttribute('href',maker.source);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if(lang==='ar') await expect(page.locator('html')).toHaveAttribute('dir','rtl');
    }
  });
}

test('maker downloads contain approved public fields only',async ({request})=>{
  const entries=await (await request.get('/makers.json')).json();
  expect(entries).toEqual(expect.arrayContaining([avk,oms]));
  for(const maker of entries) {
    expect(Object.keys(maker).sort()).toEqual(['activity','checked','city','claim','groups','id','name','productTypes','recheck','source','zone'].sort());
    expect(maker.groups.every((hs:string)=>/^\d{6}$/.test(hs))).toBe(true);
  }
  const csv=await (await request.get('/makers.csv')).text();
  expect(csv.split('\r\n')[0]).not.toMatch(/quote|notes|evidence|approved|archive/i);
  for (const maker of [avk,oms]) {
    const row=csv.split('\r\n').find(line=>line.startsWith(`"${maker.id}",`));
    for (const value of [maker.city.en,maker.city.ar,maker.claim.en,maker.claim.ar,maker.source]) {
      expect(row).toContain('"'+value.replaceAll('"','""')+'"');
    }
  }
});
