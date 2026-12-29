#!/usr/bin/env node
/**
 * Crystal Legends Global — real artwork fetcher.
 *
 * Downloads real hero portraits, mythic equipment art and boss portraits from
 * the owner's public Notion pages and crops each screenshot down to the
 * artwork plate so cards never show text-only placeholders or game UI labels.
 * Divine Staffs are not released in the Global build, so no staff art is
 * downloaded or shipped.
 *
 *   public/images/heroes/<slug>.jpg      328x526 portrait from each hero page
 *   public/images/equipment/<slug>.jpg   415x273 item art from each item page
 *   public/images/bosses/<slug>.jpg      9 Eternal Dream bosses mapped to real
 *                                        Notion hero portraits
 *   public/images/bosses/<slug>.svg      3 bespoke boss illustrations
 *
 * It also writes the `image` fields into src/data/*.json.
 *
 * Usage:
 *   node scripts/fetch-images.mjs            # fetch missing files, update JSON
 *   node scripts/fetch-images.mjs --force    # re-download everything
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { BESPOKE_BOSS_ART, BOSS_NOTION_PORTRAIT_MAP } from './boss-art.mjs';
import { UNRELEASED_EQUIPMENT_SLUGS } from './global-cutoff.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');

const BASE_URL = 'https://tungtt96.notion.site';
const USER_AGENT = 'curl/8.0';
const CONCURRENCY = 5;
const REQUEST_GAP_MS = 70;
const FORCE = new Set(process.argv.slice(2)).has('--force');

// Crops applied to the original Notion screenshots (all sizes verified).
const HERO_CROP = { w: 328, h: 526, x: 10, y: 6, srcW: 1123, srcH: 609 };
const EQUIP_CROP = { w: 415, h: 273, x: 245, y: 95, srcW: 802, srcH: 656 };
const GENERIC_IMAGE_TITLE = /^(?:image\.|img[_-]?\d)/i;
const CJK_RE = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Bespoke Sunlit Sanctuary RPG illustration fallback for gear without Notion art. */
function gearFallbackSvg(item) {
  const name = escapeXml(item.name || item.nameEn || item.slug);
  const nameEn = escapeXml(item.nameEn || '');
  const isCommon = item.category === 'common';
  const accent = isCommon ? '#1A96AA' : '#D48622';
  const accentWash = isCommon ? '#DDEEF0' : '#F6E3C4';
  const label = isCommon ? 'COMMON GEAR' : 'UNIQUE GEAR';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 415 273" width="415" height="273" role="img" aria-label="${name}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="72%">
      <stop offset="0%" stop-color="${accentWash}"/>
      <stop offset="58%" stop-color="#F0E4C8"/>
      <stop offset="100%" stop-color="#D4BE8E"/>
    </radialGradient>
    <linearGradient id="wedge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#3A2616"/>
    </linearGradient>
  </defs>
  <rect width="415" height="273" fill="url(#bg)"/>
  <circle cx="207" cy="108" r="78" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="207" cy="108" r="62" fill="none" stroke="#3A2616" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="6 7"/>
  <g transform="translate(207 108) rotate(45)">
    <rect x="-26" y="-68" width="52" height="136" rx="12" fill="url(#wedge)"/>
    <rect x="-12" y="-58" width="24" height="112" rx="8" fill="#FAF3DF" fill-opacity="0.22"/>
    <rect x="-46" y="-13" width="92" height="26" rx="10" fill="#3A2616"/>
    <rect x="-8" y="68" width="16" height="42" rx="7" fill="#3A2616"/>
  </g>
  <path d="M24 24h34" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
  <path d="M24 36h18" stroke="#755E45" stroke-width="2" stroke-linecap="round"/>
  <text x="24" y="202" font-family="'Be Vietnam Pro',Arial,sans-serif" font-size="13" font-weight="700" fill="#127A8C" letter-spacing="1.5">${escapeXml(label)}</text>
  <text x="24" y="233" font-family="'Be Vietnam Pro',Arial,sans-serif" font-size="25" font-weight="800" fill="#3A2616">${name}</text>
  ${nameEn && nameEn !== name ? `<text x="24" y="254" font-family="'Be Vietnam Pro',Arial,sans-serif" font-size="13" font-weight="500" fill="#755E45">${nameEn}</text>` : ''}
</svg>
`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assertNoCjk(label, value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  if (CJK_RE.test(text)) throw new Error(`[CJK guard] ${label} contains CJK characters`);
}

async function curlPostJson(endpoint, body) {
  const args = [
    '-sS',
    '-m',
    '60',
    '-A',
    USER_AGENT,
    '-X',
    'POST',
    `${BASE_URL}${endpoint}`,
    '-H',
    'Content-Type: application/json',
    '-H',
    'Accept: application/json',
    '--data-binary',
    JSON.stringify(body),
  ];
  const { stdout } = await execFileAsync('curl', args, { maxBuffer: 64 * 1024 * 1024 });
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error(`Non-JSON response from ${endpoint}: ${String(stdout).slice(0, 160)}`);
  }
  if (parsed && parsed.isNotionError) {
    throw new Error(`Notion error on ${endpoint}: ${parsed.name}: ${parsed.debugMessage || parsed.message}`);
  }
  return parsed;
}

async function withRetry(label, fn, attempts = 4) {
  let lastErr;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < attempts) {
        const waitMs = 500 * attempt + Math.floor(Math.random() * 300);
        console.warn(`  ! ${label} failed (attempt ${attempt}/${attempts}): ${err.message}. Retrying in ${waitMs}ms`);
        await sleep(waitMs);
      }
    }
  }
  throw new Error(`${label} failed after ${attempts} attempts: ${lastErr?.message}`);
}

async function loadPageChunk(pageId) {
  return withRetry(`loadPageChunk ${pageId}`, () =>
    curlPostJson('/api/v3/loadPageChunk', {
      pageId,
      limit: 200,
      cursor: { stack: [] },
      chunkNumber: 0,
      verticalColumns: false,
    }),
  );
}

/**
 * Collect image blocks in page content order (falls back to record order when
 * the root content list is unavailable).
 */
function extractImageBlocks(recordMap, pageId) {
  const blocks = recordMap?.block || {};
  const unwrap = (rec) => {
    const v = rec?.value;
    if (v && typeof v === 'object' && v.value && typeof v.value === 'object') return v.value;
    return v;
  };
  const pick = (blockId) => {
    const b = unwrap(blocks[blockId]);
    if (!b || b.type !== 'image') return null;
    const title = b.properties?.title?.[0]?.[0] || '';
    const src = b.properties?.source?.[0]?.[0] || b.format?.display_source || '';
    if (!src) return null;
    return { id: blockId, title, src };
  };

  const ordered = [];
  const seen = new Set();
  const walk = (blockId) => {
    if (seen.has(blockId)) return;
    seen.add(blockId);
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const image = pick(blockId);
    if (image) ordered.push(image);
    for (const childId of block.content || []) walk(childId);
  };
  const root = unwrap(blocks[pageId]);
  if (root && Array.isArray(root.content)) {
    for (const childId of root.content) walk(childId);
  }
  if (ordered.length > 0) return ordered;

  for (const id of Object.keys(blocks)) {
    const image = pick(id);
    if (image && !ordered.some((item) => item.id === image.id)) ordered.push(image);
  }
  return ordered;
}

function chooseHeroImage(images) {
  if (images.length === 0) return null;
  return images.find((img) => !GENERIC_IMAGE_TITLE.test(img.title || '')) || images[0];
}

async function downloadToFile(url, outPath) {
  await withRetry(`download ${path.basename(outPath)}`, async () => {
    await execFileAsync('curl', ['-sSL', '--fail', '-m', '90', '-A', USER_AGENT, '-o', outPath, url], {
      maxBuffer: 1024 * 1024,
    });
    const stat = await fs.stat(outPath).catch(() => null);
    if (!stat || stat.size < 2000) throw new Error('empty image response');
  });
}

async function imageSize(file) {
  const { stdout } = await execFileAsync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]);
  const w = Number(/pixelWidth:\s*(\d+)/.exec(stdout)?.[1]);
  const h = Number(/pixelHeight:\s*(\d+)/.exec(stdout)?.[1]);
  return { w, h };
}

async function convertImage(input, output, crop) {
  const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86'];
  if (crop) {
    args.push('-c', String(crop.h), String(crop.w), '--cropOffset', String(crop.y), String(crop.x));
  } else {
    args.push('-Z', '720');
  }
  args.push(input, '--out', output);
  await execFileAsync('sips', args);
  const stat = await fs.stat(output).catch(() => null);
  if (!stat || stat.size < 1500) throw new Error(`sips produced an empty file for ${path.basename(output)}`);
}

async function exists(file) {
  try {
    const stat = await fs.stat(file);
    return stat.isFile() && stat.size > 1500;
  } catch {
    return false;
  }
}

/** Process a page image -> local cropped JPEG. */
async function fetchPageArt({ page, pageId, outFile, kind, tempDir }) {
  const recordMap = page?.recordMap;
  const images = extractImageBlocks(recordMap, pageId);
  if (images.length === 0) return { ok: false, reason: 'no image block' };

  const chosen = kind === 'hero' ? chooseHeroImage(images) : images[0];
  if (!chosen) return { ok: false, reason: 'no usable image' };

  const rawFile = path.join(tempDir, `${path.basename(outFile)}.raw`);
  const url = `${BASE_URL}/image/${encodeURIComponent(chosen.src)}?table=block&id=${chosen.id}&cache=v2`;
  await downloadToFile(url, rawFile);

  const { w, h } = await imageSize(rawFile);
  let crop = null;
  if (kind === 'hero') {
    if (w === HERO_CROP.srcW && h === HERO_CROP.srcH) {
      crop = HERO_CROP;
    } else if (w / h > 1.2) {
      // Unknown screenshot template: keep the left portrait area proportionally.
      const cw = Math.round((w * HERO_CROP.w) / HERO_CROP.srcW);
      const ch = Math.round((h * HERO_CROP.h) / HERO_CROP.srcH);
      crop = { w: cw, h: ch, x: Math.round((w * HERO_CROP.x) / HERO_CROP.srcW), y: Math.round((h * HERO_CROP.y) / HERO_CROP.srcH) };
    }
  } else if (kind === 'equipment') {
    if (w === EQUIP_CROP.srcW && h === EQUIP_CROP.srcH) {
      crop = EQUIP_CROP;
    } else if (w / h > 1.05) {
      const cw = Math.round((w * EQUIP_CROP.w) / EQUIP_CROP.srcW);
      const ch = Math.round((h * EQUIP_CROP.h) / EQUIP_CROP.srcH);
      crop = { w: cw, h: ch, x: Math.round((w * EQUIP_CROP.x) / EQUIP_CROP.srcW), y: Math.round((h * EQUIP_CROP.y) / EQUIP_CROP.srcH) };
    }
  }

  await convertImage(rawFile, outFile, crop);
  await fs.rm(rawFile, { force: true });
  return { ok: true, sourceSize: `${w}x${h}`, title: chosen.title };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const current = next;
      next += 1;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

async function readJson(name) {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, name), 'utf8'));
}

async function writeJson(name, data) {
  assertNoCjk(name, data);
  await fs.writeFile(path.join(DATA_DIR, name), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

async function main() {
  const startedAt = Date.now();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'crystal-legends-images-'));
  const [heroesFile, equipmentFile, bossesFile] = await Promise.all([
    readJson('heroes.json'),
    readJson('equipment.json'),
    readJson('bosses.json'),
  ]);
  let releasesFile = null;
  try {
    releasesFile = await readJson('releases.json');
  } catch {
    // Releases data is optional for image fetching.
  }

  for (const dir of ['heroes', 'equipment', 'bosses']) {
    await fs.mkdir(path.join(IMAGES_DIR, dir), { recursive: true });
  }

  const heroDir = path.join(IMAGES_DIR, 'heroes');
  const equipmentDir = path.join(IMAGES_DIR, 'equipment');
  const bossDir = path.join(IMAGES_DIR, 'bosses');

  // ---- Heroes -----------------------------------------------------------
  const heroJobs = await filterMissing(
    heroesFile.heroes.map((hero) => ({
      hero,
      outFile: path.join(heroDir, `${hero.slug}.jpg`),
    })),
  );
  if (releasesFile) {
    const known = new Set(heroesFile.heroes.map((hero) => hero.slug));
    const releaseRefs = [...(releasesFile.current || []), ...(releasesFile.upcoming || [])]
      .flatMap((release) => release.featured || []);
    for (const ref of releaseRefs) {
      if (!ref.slug || !ref.sourceId || known.has(ref.slug)) continue;
      known.add(ref.slug);
      const outFile = path.join(heroDir, `${ref.slug}.jpg`);
      if (FORCE || !(await exists(outFile))) {
        heroJobs.push({ hero: { id: ref.sourceId, slug: ref.slug }, outFile });
      }
    }
  }

  console.log(`Hero portraits: ${heroesFile.heroes.length} heroes, ${heroJobs.length} to download...`);
  let heroDone = 0;
  const heroFailures = [];
  await mapWithConcurrency(heroJobs, CONCURRENCY, async (job) => {
    const page = await loadPageChunk(job.hero.id);
    await sleep(REQUEST_GAP_MS);
    try {
      const result = await fetchPageArt({
        page,
        pageId: job.hero.id,
        outFile: job.outFile,
        kind: 'hero',
        tempDir,
      });
      if (!result.ok) heroFailures.push({ slug: job.hero.slug, reason: result.reason });
    } catch (err) {
      heroFailures.push({ slug: job.hero.slug, reason: err.message });
    }
    heroDone += 1;
    if (heroDone % 20 === 0 || heroDone === heroJobs.length) {
      console.log(`  hero art ${heroDone}/${heroJobs.length}`);
    }
  });
  if (heroFailures.length) {
    throw new Error(`Hero portrait failures: ${JSON.stringify(heroFailures.slice(0, 10))}`);
  }

  // ---- Equipment --------------------------------------------------------
  const equipJobs = await filterMissing(
    equipmentFile.items.map((item) => ({ item, outFile: path.join(equipmentDir, `${item.slug}.jpg`) })),
  );
  console.log(`Mythic equipment art: ${equipmentFile.items.length} items, ${equipJobs.length} to download...`);
  // Unreleased Common Gear (Faerie Fire, Yasha, Kaya) must never keep artwork
  // in the shipped bundle.
  for (const slug of UNRELEASED_EQUIPMENT_SLUGS) {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'svg']) {
      await fs.rm(path.join(equipmentDir, `${slug}.${ext}`), { force: true });
    }
  }
  const equipFailures = [];
  const equipFallbacks = new Set();
  await mapWithConcurrency(equipJobs, CONCURRENCY, async (job) => {
    const page = await loadPageChunk(job.item.id);
    await sleep(REQUEST_GAP_MS);
    try {
      const result = await fetchPageArt({
        page,
        pageId: job.item.id,
        outFile: job.outFile,
        kind: 'equipment',
        tempDir,
      });
      if (!result.ok) throw new Error(result.reason || 'no usable image');
    } catch (err) {
      equipFailures.push({ slug: job.item.slug, reason: err.message });
      const svgFile = path.join(equipmentDir, `${job.item.slug}.svg`);
      await fs.writeFile(svgFile, gearFallbackSvg(job.item), 'utf8');
      equipFallbacks.add(job.item.slug);
    }
  });
  if (equipFailures.length > 0) {
    console.warn(
      `  ${equipFailures.length} gear item(s) used bespoke SVG fallback: ${equipFailures
        .map((item) => item.slug)
        .join(', ')}`,
    );
  }

  // ---- Bosses -----------------------------------------------------------
  let bossNotionCount = 0;
  let bossBespokeCount = 0;
  for (const boss of bossesFile.bosses) {
    const mappedHeroSlug = BOSS_NOTION_PORTRAIT_MAP[boss.slug];
    if (mappedHeroSlug) {
      const src = path.join(heroDir, `${mappedHeroSlug}.jpg`);
      const dst = path.join(bossDir, `${boss.slug}.jpg`);
      if (!(await exists(src))) throw new Error(`Missing hero portrait for boss ${boss.slug}: ${mappedHeroSlug}`);
      await fs.copyFile(src, dst);
      boss.image = `images/bosses/${boss.slug}.jpg`;
      boss.imageSource = `hero:${mappedHeroSlug}`;
      bossNotionCount += 1;
      continue;
    }
    const bespoke = BESPOKE_BOSS_ART[boss.slug];
    if (!bespoke) throw new Error(`No artwork configured for boss ${boss.slug}`);
    await fs.writeFile(path.join(bossDir, bespoke.file), bespoke.svg, 'utf8');
    boss.image = `images/bosses/${bespoke.file}`;
    boss.imageSource = 'bespoke';
    bossBespokeCount += 1;
  }
  console.log(`Boss art: ${bossNotionCount} real Notion portraits + ${bossBespokeCount} bespoke SVG illustrations.`);

  // ---- Write image pointers back into JSON ------------------------------
  for (const hero of heroesFile.heroes) {
    hero.image = `images/heroes/${hero.slug}.jpg`;
  }
  heroesFile.meta.withImages = heroesFile.heroes.length;

  for (const item of equipmentFile.items) {
    item.image = equipFallbacks.has(item.slug)
      ? `images/equipment/${item.slug}.svg`
      : `images/equipment/${item.slug}.jpg`;
  }
  equipmentFile.meta.withImages = equipmentFile.items.length;

  bossesFile.meta.withImages = bossesFile.bosses.length;
  bossesFile.meta.imageSources = { notionPortrait: bossNotionCount, bespokeSvg: bossBespokeCount };

  await Promise.all([
    writeJson('heroes.json', heroesFile),
    writeJson('equipment.json', equipmentFile),
    writeJson('bosses.json', bossesFile),
  ]);

  await fs.rm(tempDir, { recursive: true, force: true });

  const heroFiles = (await fs.readdir(heroDir)).filter((f) => f.endsWith('.jpg')).length;
  const equipFiles = (await fs.readdir(equipmentDir)).filter((f) => /\.(jpg|svg)$/.test(f)).length;
  const bossFiles = (await fs.readdir(bossDir)).filter((f) => /\.(jpg|svg)$/.test(f)).length;

  console.log('\nImage fetch summary:');
  console.log(`  Heroes downloaded:    ${heroFiles} / ${heroesFile.heroes.length} (${HERO_CROP.w}x${HERO_CROP.h} portraits)`);
  console.log(`  Equipment downloaded: ${equipFiles} / ${equipmentFile.items.length} (${EQUIP_CROP.w}x${EQUIP_CROP.h} item art)`);
  console.log(`  Bosses:               ${bossFiles} / ${bossesFile.bosses.length} (${bossNotionCount} jpg + ${bossBespokeCount} svg)`);
  console.log(`  Elapsed:              ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

async function filterMissing(jobs) {
  const keep = await Promise.all(
    jobs.map(async (job) => (FORCE || !(await exists(job.outFile)) ? job : null)),
  );
  return keep.filter(Boolean);
}

main().catch((err) => {
  console.error('\nImage fetch failed:', err?.stack || err);
  process.exit(1);
});
