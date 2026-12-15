// Copies the self-hosted font files from node_modules into public/fonts/ (no Google Fonts request).
import { mkdirSync, copyFileSync } from 'node:fs';
const files = [
  ['@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-400-normal.woff2', 'bricolage-400.woff2'],
  ['@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff2', 'bricolage-600.woff2'],
  ['@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2', 'bricolage-700.woff2'],
  ['@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2', 'bricolage-800.woff2'],
  ['@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2', 'dmmono-400.woff2'],
  ['@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2', 'dmmono-500.woff2'],
];
mkdirSync('public/fonts', { recursive: true });
for (const [from, to] of files) copyFileSync(`node_modules/${from}`, `public/fonts/${to}`);
console.log(`fonts: ${files.length} files in public/fonts/`);
