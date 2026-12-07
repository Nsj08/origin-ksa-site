import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import base from '../../astro.config.mjs';

const configModule = '\0origin-config-fixture';
const siteConfig = JSON.parse(readFileSync(new URL('../../site.config.json', import.meta.url), 'utf8'));
const fixture = fileURLToPath(new URL('./browser-products.json', import.meta.url));

export default defineConfig({
  ...base,
  base: '/',
  vite: {
    ...base.vite,
    plugins: [{
      name: 'origin-browser-fixture',
      enforce: 'pre',
      resolveId(id) {
        if (/(?:^|\/)data\/products\.json$/.test(id)) return fixture;
        if (id.endsWith('/impact/pilot-summary.json')) return fileURLToPath(new URL('./buyer-pilot.json', import.meta.url));
        if (id === '../../site.config.json') return configModule;
      },
      load(id) {
        if (id === configModule) return 'export default ' + JSON.stringify({
          ...siteConfig,
          feedbackFormUrl: 'https://feedback.example.invalid/form?source=preview',
          feedbackQueryParameter: 'entry.123456789',
        });
      },
    }],
  },
});
