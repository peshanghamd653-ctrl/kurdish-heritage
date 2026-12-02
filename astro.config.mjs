import { defineConfig } from 'astro/config';

// Static site: `npm run build` writes plain HTML, CSS and JS to dist/.
export default defineConfig({
  site: 'https://peshanghamd653-ctrl.github.io', // for the language versions' links (hreflang)
  // GitHub Pages serves the site under /kurdish-heritage/ (set by .github/workflows/pages.yml); locally it is at /.
  base: process.env.BASE_PATH ?? '/',
  vite: {
    build: {
      // The 3D hero chunk (Three.js, ~130 KB gzipped) loads after the page and only where WebGL 2 works.
      chunkSizeWarningLimit: 600,
      // No CSS minifying: lightningcss folds animation-timeline into the animation shorthand
      // ("animation: linear both away --hero"), which browsers reject (Chrome 157 included), so every
      // scroll-driven animation vanished from the built site. Gzipped, the CSS grows by about 4 KB.
      cssMinify: false,
    },
  },
});
