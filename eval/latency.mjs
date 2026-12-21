import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {chromium} from '@playwright/test';

function statistics(samples) {
  const sorted = [...samples].sort((a,b)=>a-b);
  const middle = Math.floor(sorted.length / 2);
  return {
    samples:sorted.length,
    median_ms:Number(((sorted[middle] + sorted[Math.floor((sorted.length-1)/2)]) / 2).toFixed(2)),
    p95_ms:Number(sorted[Math.ceil(.95*sorted.length)-1].toFixed(2)),
  };
}

export async function measure(queries) {
  const server = spawn('python3',['-u','-c',[
    'from http.server import ThreadingHTTPServer',
    'from scripts.serve import Handler',
    'server = ThreadingHTTPServer(("127.0.0.1",0), Handler)',
    'print(server.server_port)',
    'server.serve_forever()',
  ].join('\n')],{stdio:['ignore','pipe','inherit']});
  let browser;
  try {
    const lines = createInterface({input:server.stdout});
    const [port] = await Promise.race([once(lines,'line'),once(server,'exit').then(()=>{throw new Error('Preview server exited');})]);
    const origin = `http://127.0.0.1:${Number(port)}`;
    browser = await chromium.launch({channel:process.env.EVAL_CHROME_CHANNEL});
    async function pageFor(lang) {
      const page = await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.goto(`${origin}/${lang}/`);
      await page.getByRole('combobox').waitFor();
      return page;
    }
    async function typeAndMeasure(page, query) {
      const input = page.getByRole('combobox');
      const chars = Array.from(query);
      await input.fill(chars.slice(0,-1).join(''));
      await page.evaluate(expected => {
        const abort = new AbortController();
        const field = document.querySelector('[role=combobox]');
        window.measureSearch = new Promise((resolve,reject) => {
          const timer = setTimeout(() => {
            abort.abort();
            reject(new Error('Search rendering did not complete'));
          }, 8000);
          field.addEventListener('input',() => {
            if (field.value !== expected) return;
            const start = performance.now();
            const rendered = () => {
              const panel = document.querySelector('[data-panel]');
              const result = panel.querySelector('[role=listbox]:not([hidden]), [data-empty]:not([hidden])');
              if (panel.hidden || !result) return;
              observer.disconnect();
              requestAnimationFrame(()=>requestAnimationFrame(()=>{
                clearTimeout(timer);
                resolve(performance.now()-start);
              }));
            };
            const observer = new MutationObserver(rendered);
            observer.observe(document.querySelector('[data-panel]'),{subtree:true,attributes:true,childList:true});
          },{capture:true,once:true,signal:abort.signal});
        });
      },query);
      await page.keyboard.insertText(chars.at(-1));
      return page.evaluate(()=>window.measureSearch);
    }

    const byLanguage = {};
    const warm = [];
    for (const lang of ['en','ar']) {
      const page = await pageFor(lang);
      const response = page.waitForResponse(response => response.url().endsWith('/search-index.json') && response.ok());
      await page.getByRole('combobox').fill('848180');
      await response;
      await page.getByRole('option').first().waitFor();
      const samples = [];
      for (const row of queries.filter(row=>row.lang===lang)) {
        const sample = await typeAndMeasure(page,row.query);
        samples.push(sample);
        warm.push(sample);
      }
      byLanguage[lang] = statistics(samples);
      await page.close();
    }

    const settings = {offline:false,latency:150,downloadThroughput:200_000,uploadThroughput:93_750,connectionType:'cellular4g'};
    const cold = [];
    for (let run=0; run<3; run++) {
      const page = await pageFor('en');
      const session = await page.context().newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',settings);
      const url = `${origin}/search-index.json`;
      const response = page.waitForResponse(url);
      await page.getByRole('combobox').fill('848180');
      if (!(await response).ok()) throw new Error('Search index did not load');
      await page.getByRole('option').first().waitFor();
      cold.push(await page.evaluate(url=>performance.getEntriesByName(url)[0].duration,url));
      await page.close();
    }
    return {
      browser:browser.version(),viewport_css_px:[375,812],warm_query_to_paint:statistics(warm),by_language:byLanguage,
      cold_index_resource:statistics(cold),profile:{rtt_ms:settings.latency,download_kbps:1600,upload_kbps:750},
    };
  } finally {
    await browser?.close();
    server.kill();
  }
}
