import { promises as fs } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const INTERNAL_PROVENANCE_KEYS = new Set([
  'source',
  'notionBlockId',
  'spaceId',
  'notionPortrait',
]);

function stripInternalKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripInternalKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (INTERNAL_PROVENANCE_KEYS.has(k)) continue;
      out[k] = stripInternalKeys(v);
    }
    return out;
  }
  return value;
}

/**
 * Build-time privacy filter for src/data/*.json:
 * - Excludes unpublished guides (`published === false`) from the browser bundle
 *   so hidden drafts stay only in repo source and never ship in dist/.
 * - Strips internal provenance metadata (`source`, `notionBlockId`, `spaceId`,
 *   `notionPortrait`) from all bundled JSON payloads.
 */
function stripPrivateDataPlugin(): Plugin {
  const dataDir = path.resolve(__dirname, 'src', 'data') + path.sep;
  return {
    name: 'strip-private-data',
    enforce: 'pre',
    async load(id) {
      const cleanId = id.split('?')[0];
      if (!cleanId.startsWith(dataDir) || !cleanId.endsWith('.json')) return null;
      const raw = await fs.readFile(cleanId, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const cleaned = stripInternalKeys(parsed) as Record<string, unknown>;
      if (path.basename(cleanId) === 'guides.json' && Array.isArray(cleaned.guides)) {
        const publishedGuides = cleaned.guides.filter(
          (g) => g && typeof g === 'object' && (g as { published?: boolean }).published !== false,
        );
        cleaned.guides = publishedGuides;
        if (cleaned.meta && typeof cleaned.meta === 'object') {
          (cleaned.meta as Record<string, unknown>).guideCount = publishedGuides.length;
        }
      }
      // Return raw JSON so Vite's built-in json plugin handles ESM conversion cleanly.
      return JSON.stringify(cleaned);
    },
  };
}

// `VITE_BASE` lets the same static build be deployed at a domain root
// (Cloudflare Pages / Vercel) or under a repository sub-path (GitHub Pages).
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [stripPrivateDataPlugin(), react(), tailwindcss()],
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  preview: {
    port: 4173,
    host: '127.0.0.1',
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
  },
});
