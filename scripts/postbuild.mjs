#!/usr/bin/env node
/**
 * Deploy-agnostic static build helper.
 * Generates dist/404.html for GitHub Pages so SPA deep links (e.g. /heroes/roshan)
 * are redirected through index.html (which restores the path with history.replaceState).
 * Leaves dist/ ready for Cloudflare Pages / Vercel as well.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '..', 'dist');

const indexHtml = path.join(dist, 'index.html');
const notFoundHtml = path.join(dist, '404.html');

await fs.access(indexHtml);

// Match Vite's `base`: e.g. `/crystal-legends-web/` or `/`.
const rawBase = process.env.VITE_BASE ?? '/';
const base = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;
const normalizedBase = base.endsWith('/') ? base : `${base}/`;

const notFoundPage = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex" />
    <title>Redirecting…</title>
    <script>
      // GitHub Pages serves this file (with HTTP 404) for unknown paths.
      // Encode the requested route as ?redirect=... on the app base URL;
      // the inline script in index.html restores it before React mounts.
      (function () {
        var base = ${JSON.stringify(normalizedBase)};
        var pathname = window.location.pathname;
        var rel = pathname.indexOf(base) === 0
          ? pathname.slice(base.length)
          : pathname.replace(/^\\/+/, '');
        var target = '/' + rel + window.location.search + window.location.hash;
        window.location.replace(base + '?redirect=' + encodeURIComponent(target));
      })();
    </script>
  </head>
  <body></body>
</html>
`;

await fs.writeFile(notFoundHtml, notFoundPage, 'utf8');

console.log(
  `postbuild: wrote dist/404.html (base ${normalizedBase}) for SPA deep-link redirect`,
);
