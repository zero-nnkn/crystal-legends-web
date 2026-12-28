#!/usr/bin/env node
/**
 * Zero-CJK guard.
 * Scans generated JSON data plus all UI source files for Chinese / CJK
 * ideographs and CJK punctuation. Exits non-zero when anything is found.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// CJK ideographs + extension A + compatibility + CJK punctuation + fullwidth forms.
// (No literal CJK text lives in this repo; only this escape-based detector.)
const CJK_SOURCE = '\\u3000-\\u303f\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uff00-\\uffef';
const CJK_RE = new RegExp(`[${CJK_SOURCE}]`, 'g');
const STRICT_IDEOGRAPH_RE = /[\u3400-\u4dbf\u4e00-\u9fff]/g;

const TARGETS = [
  'src/data',
  'src/pages',
  'src/components',
  'src/lib',
  'src/App.tsx',
  'src/main.tsx',
  'src/index.css',
  'index.html',
  'README.md',
];

async function collect(targetPath) {
  const stat = await fs.stat(targetPath).catch(() => null);
  if (!stat) return [];
  if (stat.isFile()) {
    return /\.(json|ts|tsx|css|html|md|mjs|js)$/i.test(targetPath) ? [targetPath] : [];
  }
  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => collect(path.join(targetPath, e.name))));
  return nested.flat();
}

const files = (
  await Promise.all(TARGETS.map((t) => collect(path.join(ROOT, t))))
).flat();

let totalHits = 0;
let jsonIdeographHits = 0;
const offenders = [];

for (const file of files) {
  const text = await fs.readFile(file, 'utf8');
  const matches = text.match(CJK_RE);
  if (!matches) continue;
  const rel = path.relative(ROOT, file);
  const ideographs = text.match(STRICT_IDEOGRAPH_RE);
  if (rel.startsWith('src/data/') && ideographs) jsonIdeographHits += ideographs.length;
  totalHits += matches.length;

  // Locate first few offending positions for debugging.
  const lines = text.split('\n');
  const samples = [];
  for (let i = 0; i < lines.length && samples.length < 3; i += 1) {
    if (new RegExp(`[${CJK_SOURCE}]`).test(lines[i])) {
      samples.push(`line ${i + 1}: ${lines[i].trim().slice(0, 140)}`);
    }
  }
  offenders.push({ rel, count: matches.length, samples });
}

const jsonFiles = files.filter((f) => f.startsWith(path.join(ROOT, 'src', 'data') + path.sep));
const dataFileCount = jsonFiles.filter((f) => f.endsWith('.json')).length;

if (totalHits > 0) {
  console.error(`CJK check FAILED: ${totalHits} CJK character(s) found (${jsonIdeographHits} ideographs in src/data).`);
  for (const o of offenders) {
    console.error(`\n${o.rel} (${o.count} hit${o.count > 1 ? 's' : ''}):`);
    for (const s of o.samples) console.error(`  ${s}`);
  }
  process.exit(1);
}

console.log(
  `CJK check passed: 0 CJK characters across ${files.length} scanned files (${dataFileCount} data JSON files included).`,
);
