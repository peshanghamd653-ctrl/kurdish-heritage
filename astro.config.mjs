import { defineConfig } from 'astro/config';

// Static site: `npm run build` writes plain HTML, CSS and JS to dist/.
export default defineConfig({
  vite: {
    build: {
      // The 3D hero chunk (Three.js, ~130 KB gzipped) loads after the page and only where WebGL 2 works.
      chunkSizeWarningLimit: 600,
    },
  },
});
