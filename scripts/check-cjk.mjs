#!/usr/bin/env node
/**
 * Zero-CJK guard.
 * Scans all shippable source files (src/, public/, index.html, README.md) plus
 * the built dist/ output (when present) for Chinese / CJK ideographs and CJK
 * punctuation. Exits non-zero when anything is found.
 *
 * The internal-only `data/promotion-zh-map.json` intentionally lives outside
 * these targets: root `data/` is never shipped, never imported by src/ and
 * never copied into dist/. This script also fails if dist/ ever references or
 * contains that file.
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
  'src',
  'public',
  'index.html',
  'README.md',
  'dist',
];

const TEXT_EXTENSIONS = /\.(json|ts|tsx|js|jsx|mjs|cjs|css|html|md|svg|txt|xml|webmanifest)$/i;
const INTERNAL_MAP_REF = /promotion-zh-map/i;

async function collect(targetPath) {
  const stat = await fs.stat(targetPath).catch(() => null);
  if (!stat) return [];
  if (stat.isFile()) {
    return TEXT_EXTENSIONS.test(targetPath) ? [targetPath] : [];
  }
  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => collect(path.join(targetPath, e.name))));
  return nested.flat();
}

async function collectAllFiles(targetPath) {
  const stat = await fs.stat(targetPath).catch(() => null);
  if (!stat) return [];
  if (stat.isFile()) return [targetPath];
  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => collectAllFiles(path.join(targetPath, e.name))));
  return nested.flat();
}

const files = (
  await Promise.all(TARGETS.map((t) => collect(path.join(ROOT, t))))
).flat();

let totalHits = 0;
let jsonIdeographHits = 0;
const offenders = [];
const distForbiddenRefs = [];
const distDir = path.join(ROOT, 'dist') + path.sep;

for (const file of files) {
  const text = await fs.readFile(file, 'utf8');
  const rel = path.relative(ROOT, file);
  if (file.startsWith(distDir) && INTERNAL_MAP_REF.test(text)) {
    distForbiddenRefs.push(rel);
  }
  const matches = text.match(CJK_RE);
  if (!matches) continue;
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
const distFiles = files.filter((f) => f.startsWith(distDir));
const distAllFiles = await collectAllFiles(path.join(ROOT, 'dist'));
for (const file of distAllFiles) {
  if (INTERNAL_MAP_REF.test(path.basename(file))) {
    distForbiddenRefs.push(path.relative(ROOT, file));
  }
}

if (distForbiddenRefs.length > 0) {
  console.error(
    `CJK check FAILED: dist/ must never contain or reference promotion-zh-map (${distForbiddenRefs.join(', ')}).`,
  );
  process.exit(1);
}

if (totalHits > 0) {
  console.error(`CJK check FAILED: ${totalHits} CJK character(s) found (${jsonIdeographHits} ideographs in src/data).`);
  for (const o of offenders) {
    console.error(`\n${o.rel} (${o.count} hit${o.count > 1 ? 's' : ''}):`);
    for (const s of o.samples) console.error(`  ${s}`);
  }
  process.exit(1);
}

console.log(
  `CJK check passed: 0 CJK characters across ${files.length} scanned files ` +
    `(${dataFileCount} data JSON files included; ${distFiles.length} dist text files checked, ` +
    `${distAllFiles.length} dist files total with 0 promotion-zh-map references).`,
);
