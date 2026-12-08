// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://sabrinaorlandi.it',
  output: 'static',
  build: { format: 'file' },
  integrations: [
    // /pages/experience-buffet resta nel codice ma non è più nel menu: la escludiamo
    // dalla sitemap così i motori di ricerca non la scoprono finché non viene riattivata.
    sitemap({ filter: (page) => !page.endsWith('/pages/experience-buffet') }),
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
