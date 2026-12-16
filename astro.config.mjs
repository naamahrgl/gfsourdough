// @ts-check
import { defineConfig } from 'astro/config';
import netlify from "@astrojs/netlify";
import icon from 'astro-icon'; // Make sure this is imported

import react from '@astrojs/react';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: "https://gfsourdough.netlify.app/",

  // Always use port 4321 (so you stay logged in and links in emails keep working).
  // If it is busy, Astro stops with an error instead of silently using another port.
  server: { port: 4321, strictPort: true },

  integrations: [react(), sitemap(), icon()],

  vite: {
    plugins: [tailwindcss()]
  },
  adapter: netlify(),
});
