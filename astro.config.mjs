// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://sabrinaorlandi.it',
  output: 'static',
  build: { format: 'file' },
  integrations: [sitemap()],
});
