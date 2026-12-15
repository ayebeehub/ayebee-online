import { defineConfig } from 'astro/config';

// Static build. Every page is HTML on disk; the only client JS is the shelf island on the homepage
// and the two small form handlers. CSS is inlined so pages copied to other hosts (the Lessons home)
// carry their own styles.
export default defineConfig({
  site: 'https://ayebee.online',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  vite: { server: { fs: { allow: ['..'] } } },
});
