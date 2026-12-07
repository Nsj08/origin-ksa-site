import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import path from 'node:path';
import {test,expect} from '@playwright/test';

test('enabled counters send only fixed paths or allowlisted events',async ({page},info)=>{
  test.skip(!['chromium-360','chrome-375'].includes(info.project.name),'The analytics fixture build runs once.');
  const cache=path.resolve('.astro');
  mkdirSync(cache,{recursive:true});
  const out=mkdtempSync(path.join(cache,'analytics-fixture-'));
  const base='https://analytics.example.invalid';
  const counter='https://origin-analytics-fixture.goatcounter.com';
  const privateInput='local-only-buyer-wording-7f5b';
  try {
    execFileSync(process.execPath,[
      'node_modules/astro/bin/astro.mjs','build','--config','tests/fixtures/astro.analytics.config.mjs','--outDir',out,
    ],{env:{...process.env,SITE_URL:base,ASTRO_TELEMETRY_DISABLED:'1'}});
    const requests: {url:URL;referrer?:string;cookie?:string}[]=[];
    await page.context().route('**/*',async route=>{
      const request=route.request();
      const url=new URL(request.url());
      if (url.origin===counter) {
        const headers=await request.allHeaders();
        requests.push({url,referrer:headers.referer,cookie:headers.cookie});
        return route.fulfill({status:200,headers:{'access-control-allow-origin':base},body:''});
      }
      if (url.origin!==base) return route.abort();
      if (!request.isNavigationRequest()) expect(url.toString()).not.toContain(privateInput);
      const filename=url.pathname.endsWith('/') ? url.pathname+'index.html' : url.pathname;
      return route.fulfill({path:path.join(out,filename)});
    });
    await page.goto(base+'/en/?local='+privateInput);
    const input=page.getByRole('combobox');
    await input.fill(privateInput);
    await expect(page.locator('[data-empty]')).toBeVisible();
    expect(requests.filter(item=>item.url.searchParams.has('e'))).toHaveLength(0);
    await input.press('Enter');
    await expect.poll(()=>requests.filter(item=>item.url.searchParams.has('e')).length).toBe(2);
    await input.fill('ball valve');
    await page.getByRole('option').first().click();
    await expect(page).toHaveURL(base+'/en/product/848180/');
    const vote=page.locator('[data-useful]');
    await vote.getByRole('button',{name:'Yes'}).click();
    await expect(vote.getByRole('status')).toBeVisible();
    await expect(vote.getByRole('button',{name:'No'})).toBeDisabled();
    await page.evaluate(()=>{
      document.dispatchEvent(new CustomEvent('origin:buyer-action',{detail:'question-sheet-copy'}));
      document.dispatchEvent(new CustomEvent('origin:buyer-action',{detail:'question-sheet-print'}));
      document.dispatchEvent(new CustomEvent('origin:buyer-action',{detail:'local-only-buyer-wording-7f5b'}));
      document.querySelectorAll<HTMLElement>('[data-origin-count="maker-source"],[data-origin-count="official-link"]')
        .forEach(li=>li.addEventListener('click',event=>event.preventDefault(),{once:true}));
      document.querySelector<HTMLElement>('[data-origin-count="maker-source"]')!.click();
      document.querySelector<HTMLElement>('[data-origin-count="official-link"]')!.click();
    });
    await page.goto(base+'/en/browse/');
    await page.evaluate(()=>{
      const csv=document.querySelector<HTMLElement>('[data-origin-count="csv-download"]')!;
      csv.addEventListener('click',event=>event.preventDefault(),{once:true});
      csv.click();
    });
    await expect.poll(()=>requests.filter(item=>item.url.searchParams.has('e')).length).toBe(9);
    expect(requests.filter(item=>item.url.searchParams.has('e')).map(item=>item.url.searchParams.get('p')).sort()).toEqual([
      'csv-download','maker-source','official-link','question-sheet-copy','question-sheet-print',
      'search-no-result','search-performed','search-performed','useful-yes',
    ]);
    expect(requests.filter(item=>!item.url.searchParams.has('e')).map(item=>item.url.searchParams.get('p'))).toContain('en/');
    for (const {url,referrer,cookie} of requests) {
      expect(url.pathname).toBe('/count');
      expect(url.toString()).not.toContain(privateInput);
      expect([...url.searchParams.keys()].every(key=>['p','e','rnd'].includes(key))).toBeTruthy();
      expect(referrer).toBeUndefined();
      expect(cookie).toBeUndefined();
    }
  } finally {
    rmSync(out,{recursive:true,force:true});
  }
});

const reportedInputs = JSON.parse(readFileSync(new URL('../../impact/reported.json',import.meta.url),'utf8'));
const correctionRows = JSON.parse(readFileSync(new URL('../../impact/corrections.json',import.meta.url),'utf8'));
const ownerReview = JSON.parse(readFileSync(new URL('../../eval/results/2026-12-08-03-owner-review.json',import.meta.url),'utf8'));
for (const lang of ['en','ar']) {
  test(`${lang} impact shows computed measures and leaves missing figures unavailable`,async ({page})=>{
    await page.goto(`/${lang}/impact/`);
    const reported=page.locator('section[aria-labelledby="impact-reported"]');
    await expect(reported.locator('dd:first-of-type')).toHaveCount(5);
    await expect(reported.locator('time')).toHaveCount(Object.values(reportedInputs).filter(value=>value!=null).length);
    const computed=page.locator('section[aria-labelledby="impact-computed"]');
    const strings=JSON.parse(readFileSync(new URL(`../../src/i18n/${lang}.json`,import.meta.url),'utf8'));
    const guidance=computed.locator('dl > div').filter({has:page.getByText(strings['impact.guidance'],{exact:true})});
    await expect(guidance.locator('strong')).toHaveText(`${ownerReview.metrics.guidance.correct} / ${ownerReview.metrics.guidance.queries}`);
    await expect(guidance.locator('time')).toHaveAttribute('datetime',ownerReview.date);
    await expect(computed.locator('time')).toHaveCount(7 + Number(ownerReview.metrics.guidance.queries>0) + Number(correctionRows.length>0));
    await expect(page.locator('section[aria-labelledby="impact-computed"]')).toContainText(lang==='ar'?'97٪':'97%');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
  });
}
