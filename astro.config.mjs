// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Pagine volutamente fuori dalla navigazione: restano nel codice ma non entrano nella
// sitemap, così i motori di ricerca non le scoprono. Per riattivarne una, togli qui il percorso.
const hiddenPages = new Set(['/pages/experience-buffet', '/pages/i-miei-buffet']);

export default defineConfig({
  site: 'https://sabrinaorlandi.it',
  output: 'static',
  build: { format: 'file' },
  integrations: [
    sitemap({ filter: (page) => !hiddenPages.has(new URL(page).pathname.replace(/\/$/, '')) }),
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Libre Baskerville',
      cssVariable: '--font-serif',
      weights: [400, 700],
      styles: ['normal', 'italic'],
      fallbacks: ['Georgia', 'serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Open Sans',
      cssVariable: '--font-sans',
      weights: [400, 600],
      styles: ['normal'],
      fallbacks: ['Arial', 'sans-serif'],
    },
  ],
});
