import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwind from '@tailwindcss/vite';
import './sync-art.mjs';

export default defineConfig({
  site: 'https://rakhaftn.github.io',
  base: '/rakhaftn/',
  trailingSlash: 'always',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwind()],
    build: { rolldownOptions: { output: { comments: { legal: true } } } },
  },
});
