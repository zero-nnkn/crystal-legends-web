#!/usr/bin/env node
/**
 * Deploy-agnostic static build helper.
 * Copies dist/index.html to dist/404.html so SPA deep links (e.g. /heroes/roshan)
 * work on GitHub Pages, and leaves dist/ ready for Cloudflare Pages / Vercel.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '..', 'dist');

const indexHtml = path.join(dist, 'index.html');
const notFoundHtml = path.join(dist, '404.html');

await fs.access(indexHtml);
await fs.copyFile(indexHtml, notFoundHtml);

console.log('postbuild: copied dist/index.html -> dist/404.html (SPA deep-link fallback)');
