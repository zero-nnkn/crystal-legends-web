#!/usr/bin/env node
/**
 * Crystal Legends Global — real artwork fetcher.
 *
 * Downloads real hero portraits, mythic equipment art and divine staff art
 * from the owner's public Notion pages and crops each screenshot down to the
 * artwork plate so cards never show text-only placeholders or game UI labels.
 *
 *   public/images/heroes/<slug>.jpg      328x526 portrait from each hero page
 *   public/images/equipment/<slug>.jpg   415x273 item art from each item page
 *   public/images/staffs/<slug>.jpg      368x416/458 staff art from each staff page
 *   public/images/bosses/<slug>.jpg      9 Eternal Dream bosses mapped to real
 *                                        Notion hero portraits
 *   public/images/bosses/<slug>.svg      3 bespoke boss illustrations
 *
 * It also writes the `image` / `heroImage` fields into src/data/*.json.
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
const STAFF_OPEN_CROP = { w: 368, h: 458, x: 322, y: 58, srcW: 1000, srcH: 527 };
const STAFF_LOCKED_CROP = { w: 368, h: 416, x: 322, y: 100, srcW: 1000, srcH: 527 };

// Staff screenshots whose top strip carries the "(unsealed)" overlay. Cropping
// slightly lower removes that overlay while keeping the full staff artwork.
const LOCKED_STAFF_SLUGS = new Set([
  'divine-bull',
  'dragon-knight',
  'electric-soul',
  'necromancer',
  'shadow-fiend',
  'sniper',
  'venom-dragon',
]);

const GENERIC_IMAGE_TITLE = /^(?:image\.|img[_-]?\d)/i;
const CJK_RE = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;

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

function chooseStaffImage(images) {
  if (images.length === 0) return null;
  const byName = images.find((img) => /staff/i.test(img.title || '') || /staff/i.test(img.src || ''));
  if (byName) return byName;
  return images[images.length - 1];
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

  let chosen;
  if (kind === 'hero') chosen = chooseHeroImage(images);
  else if (kind === 'staff') chosen = chooseStaffImage(images);
  else chosen = images[0];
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
  } else if (kind === 'staff') {
    const base = LOCKED_STAFF_SLUGS.has(path.basename(outFile, '.jpg')) ? STAFF_LOCKED_CROP : STAFF_OPEN_CROP;
    if (w === base.srcW && h === base.srcH) {
      crop = base;
    } else if (w / h > 1.2) {
      const cw = Math.round((w * base.w) / base.srcW);
      const ch = Math.round((h * base.h) / base.srcH);
      crop = { w: cw, h: ch, x: Math.round((w * base.x) / base.srcW), y: Math.round((h * base.y) / base.srcH) };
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
  const [heroesFile, equipmentFile, staffsFile, bossesFile] = await Promise.all([
    readJson('heroes.json'),
    readJson('equipment.json'),
    readJson('staffs.json'),
    readJson('bosses.json'),
  ]);

  for (const dir of ['heroes', 'equipment', 'staffs', 'bosses']) {
    await fs.mkdir(path.join(IMAGES_DIR, dir), { recursive: true });
  }

  const heroDir = path.join(IMAGES_DIR, 'heroes');
  const equipmentDir = path.join(IMAGES_DIR, 'equipment');
  const staffDir = path.join(IMAGES_DIR, 'staffs');
  const bossDir = path.join(IMAGES_DIR, 'bosses');

  // ---- Heroes -----------------------------------------------------------
  const heroJobs = await filterMissing(
    heroesFile.heroes.map((hero) => ({
      hero,
      outFile: path.join(heroDir, `${hero.slug}.jpg`),
    })),
  );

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
  const equipFailures = [];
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
      if (!result.ok) equipFailures.push({ slug: job.item.slug, reason: result.reason });
    } catch (err) {
      equipFailures.push({ slug: job.item.slug, reason: err.message });
    }
  });
  if (equipFailures.length) {
    throw new Error(`Equipment image failures: ${JSON.stringify(equipFailures)}`);
  }

  // ---- Divine Staffs ----------------------------------------------------
  const staffJobs = await filterMissing(
    staffsFile.staffs.map((staff) => ({ staff, outFile: path.join(staffDir, `${staff.slug}.jpg`) })),
  );
  console.log(`Divine Staff art: ${staffsFile.staffs.length} staffs, ${staffJobs.length} to download...`);
  const staffFailures = [];
  await mapWithConcurrency(staffJobs, CONCURRENCY, async (job) => {
    const page = await loadPageChunk(job.staff.id);
    await sleep(REQUEST_GAP_MS);
    try {
      const result = await fetchPageArt({
        page,
        pageId: job.staff.id,
        outFile: job.outFile,
        kind: 'staff',
        tempDir,
      });
      if (!result.ok) staffFailures.push({ slug: job.staff.slug, reason: result.reason });
    } catch (err) {
      staffFailures.push({ slug: job.staff.slug, reason: err.message });
    }
  });
  if (staffFailures.length) {
    throw new Error(`Staff image failures: ${JSON.stringify(staffFailures)}`);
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
    item.image = `images/equipment/${item.slug}.jpg`;
  }
  equipmentFile.meta.withImages = equipmentFile.items.length;

  for (const staff of staffsFile.staffs) {
    staff.image = `images/staffs/${staff.slug}.jpg`;
    staff.heroImage = staff.heroSlug ? `images/heroes/${staff.heroSlug}.jpg` : null;
  }
  staffsFile.meta.withImages = staffsFile.staffs.length;

  bossesFile.meta.withImages = bossesFile.bosses.length;
  bossesFile.meta.imageSources = { notionPortrait: bossNotionCount, bespokeSvg: bossBespokeCount };

  await Promise.all([
    writeJson('heroes.json', heroesFile),
    writeJson('equipment.json', equipmentFile),
    writeJson('staffs.json', staffsFile),
    writeJson('bosses.json', bossesFile),
  ]);

  await fs.rm(tempDir, { recursive: true, force: true });

  const heroFiles = (await fs.readdir(heroDir)).filter((f) => f.endsWith('.jpg')).length;
  const equipFiles = (await fs.readdir(equipmentDir)).filter((f) => f.endsWith('.jpg')).length;
  const staffFiles = (await fs.readdir(staffDir)).filter((f) => f.endsWith('.jpg')).length;
  const bossFiles = (await fs.readdir(bossDir)).filter((f) => /\.(jpg|svg)$/.test(f)).length;

  console.log('\nImage fetch summary:');
  console.log(`  Heroes downloaded:    ${heroFiles} / ${heroesFile.heroes.length} (${HERO_CROP.w}x${HERO_CROP.h} portraits)`);
  console.log(`  Equipment downloaded: ${equipFiles} / ${equipmentFile.items.length} (${EQUIP_CROP.w}x${EQUIP_CROP.h} item art)`);
  console.log(`  Staffs downloaded:    ${staffFiles} / ${staffsFile.staffs.length} (cropped staff art)`);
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
