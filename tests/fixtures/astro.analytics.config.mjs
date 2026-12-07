import {fileURLToPath} from 'node:url';
import {defineConfig} from 'astro/config';
import base from '../../astro.config.mjs';

const settings = fileURLToPath(new URL('./analytics-site.json',import.meta.url));
export default defineConfig({
  ...base,
  base:'/',
  vite:{
    ...base.vite,
    plugins:[{
      name:'origin-analytics-fixture',
      enforce:'pre',
      resolveId(id) {
        if (id.endsWith('/site.config.json')) return settings;
      },
    }],
  },
});
