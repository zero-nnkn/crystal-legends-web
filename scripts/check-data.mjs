#!/usr/bin/env node
/**
 * Global cutoff + artwork guard (v2.1 owner feedback spec).
 *
 * Enforces:
 *  - 114 released Global heroes up to Dome (2025-11-04); Morphling and the 17
 *    CN-future heroes stay out of heroes.json
 *  - no upcoming badges or awakening previews on hero records
 *  - 7 Unique Gear items up to Dagon + 8 Common Gear items = 15 total
 *  - releases.json has 1 LIVE current (Dome), 2 UPCOMING (Morphling +
 *    Zeus & Doomsday Envoy Awakening) and the 37 earlier releases
 *  - Divine Staffs are not released Global, so no staff data/tags/images ship
 *  - every hero, equipment item, release hero and boss has a local image file
 *  - zero CJK characters in data or image filenames
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');

const HERO_CUTOFF_DATE = '2025-11-04';
const REMOVED_HERO_SLUGS = [
  'weaver',
  'abyss-lord',
  'swordmaster-kenshin-syu',
  'chen',
  'earth-spirit',
  'puppet-butcher-sbut',
  'jim',
  'gyrocopter',
  'naix',
  'phantom-assassin-reverse-blade-spa',
  'roshan',
  'visage',
  'legion-commander',
  'batrider',
  'flame-lizard',
  'lina-nirvana',
  'black-dragon',
];
const REMOVED_NAME_PATTERNS = [
  /^Weaver$/i,
  /^Abyss Lord$/i,
  /^Swordmaster Kenshin/i,
  /^Chen$/i,
  /^Earth Spirit$/i,
  /^Puppet Butcher/i,
  /^Jim$/i,
  /^Gyrocopter$/i,
  /^Naix$/i,
  /^Phantom Assassin.*Reverse Blade/i,
  /^Roshan$/i,
  /^Visage$/i,
  /^Legion Commander$/i,
  /^Batrider$/i,
  /^Flame Lizard$/i,
  /^Lina.*Nirvana/i,
  /^Black Dragon$/i,
];
const UNIQUE_EQUIPMENT = [
  'heart-of-tarrasque',
  'shiva-s-guard',
  'manta-style',
  'blade-mail',
  'radiance',
  'maelstrom',
  'dagon',
];
const COMMON_EQUIPMENT = [
  'vanguard',
  'veil-of-discord',
  'oblivion-staff',
  'falcon-blade',
  'sange',
  'faerie-fire',
  'yasha',
  'kaya',
];
const EXCLUDED_EQUIPMENT = [
  'ghost-scepter',
  'desolator',
  'scythe-of-vyse',
  'orchid-malevolence',
  'butterfly',
  'crimson-guard',
];
const UPCOMING_HERO_SLUGS = ['morphling'];
const FORBIDDEN_HERO_TAGS = ['latest', 'next-week', 'next-patch-awakening', 'awakening', 'divine-staff'];
const CJK_RE = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}

async function readJson(name) {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, name), 'utf8'));
}

async function fileOk(relPath) {
  if (!relPath) return false;
  const full = path.join(ROOT, 'public', relPath);
  try {
    const stat = await fs.stat(full);
    return stat.isFile() && stat.size > 1200;
  } catch {
    return false;
  }
}

const heroesFile = await readJson('heroes.json');
const scheduleFile = await readJson('schedule.json');
const equipmentFile = await readJson('equipment.json');
const bossesFile = await readJson('bosses.json');
const releasesFile = await readJson('releases.json');

const heroes = heroesFile.heroes;
const schedule = scheduleFile.entries;
const equipment = equipmentFile.items;
const bosses = bossesFile.bosses;
const currentReleases = releasesFile.current || [];
const upcomingReleases = releasesFile.upcoming || [];
const pastReleases = releasesFile.past || [];

// ---- Counts ---------------------------------------------------------------
check(heroes.length === 114, `expected 114 released heroes, found ${heroes.length}`);
check(schedule.length === 39, `expected 39 schedule archive rows, found ${schedule.length}`);
check(equipment.length === 15, `expected 15 gear items (7 Unique + 8 Common), found ${equipment.length}`);
check(bosses.length === 12, `expected 12 Eternal Dream bosses, found ${bosses.length}`);
check(heroesFile.meta.count === heroes.length, 'heroes.json meta.count is stale');
check(scheduleFile.meta.count === schedule.length, 'schedule.json meta.count is stale');
check(equipmentFile.meta.count === equipment.length, 'equipment.json meta.count is stale');
check(equipmentFile.meta.unique === 7 && equipmentFile.meta.common === 8, 'equipment.json meta unique/common counts are stale');
check(currentReleases.length === 1, `expected 1 LIVE release, found ${currentReleases.length}`);
check(upcomingReleases.length === 2, `expected 2 upcoming releases, found ${upcomingReleases.length}`);
check(pastReleases.length === 37, `expected 37 past releases, found ${pastReleases.length}`);

// ---- Hero cutoff ----------------------------------------------------------
const heroSlugs = new Set(heroes.map((hero) => hero.slug));
for (const slug of REMOVED_HERO_SLUGS) {
  check(!heroSlugs.has(slug), `CN-future hero still present in heroes.json: ${slug}`);
  check(
    !schedule.some((entry) => entry.heroSlug === slug || entry.slug === slug),
    `CN-future hero still present in schedule.json: ${slug}`,
  );
}
for (const slug of UPCOMING_HERO_SLUGS) {
  check(!heroSlugs.has(slug), `upcoming hero must not be in released heroes.json: ${slug}`);
}
for (const hero of heroes) {
  check(
    !REMOVED_NAME_PATTERNS.some((pattern) => pattern.test(hero.name)),
    `CN-future hero name still present: ${hero.name}`,
  );
  check(!hero.startDate || hero.startDate <= HERO_CUTOFF_DATE, `hero startDate after cutoff: ${hero.name} (${hero.startDate})`);
}
for (const entry of schedule) {
  check(entry.limitedStart <= HERO_CUTOFF_DATE, `schedule entry after cutoff: ${entry.name} (${entry.limitedStart})`);
}
check(heroSlugs.has('dome'), 'Dome must be in the released heroes roster');
check(heroSlugs.has('zeus') && heroSlugs.has('doomsday-envoy'), 'Zeus and Doomsday Envoy must stay in the released roster');

// ---- No upcoming badges / awakening previews on heroes --------------------
for (const hero of heroes) {
  for (const tag of FORBIDDEN_HERO_TAGS) {
    check(!hero.tags.includes(tag), `hero still carries forbidden badge tag "${tag}": ${hero.name}`);
  }
  const allowedTags = hero.tags.filter((tag) => tag === 'anniversary');
  check(allowedTags.length === hero.tags.length, `unexpected hero tags on ${hero.name}: ${hero.tags.join(', ')}`);
  check(Array.isArray(hero.awakening) && hero.awakening.length === 0, `awakening preview must be empty on hero: ${hero.name}`);
}

// ---- Releases -------------------------------------------------------------
const domeRelease = currentReleases[0];
check(domeRelease?.id === 'dome', 'current release must be Dome');
check(domeRelease?.status === 'live', 'current release must be LIVE');
check(domeRelease?.featured?.some((ref) => ref.slug === 'dome'), 'current release must feature Dome artwork');
check(
  upcomingReleases.some((release) => release.id === 'morphling' && release.featured?.some((ref) => ref.slug === 'morphling')),
  'upcoming releases must include Morphling',
);
const awakeningRelease = upcomingReleases.find((release) => release.id === 'zeus-doomsday-awakening');
check(Boolean(awakeningRelease), 'upcoming releases must include Zeus & Doomsday Envoy Awakening');
check(
  awakeningRelease?.featured?.some((ref) => ref.slug === 'zeus') &&
    awakeningRelease?.featured?.some((ref) => ref.slug === 'doomsday-envoy'),
  'awakening release must feature Zeus and Doomsday Envoy artwork',
);
for (const release of [...currentReleases, ...upcomingReleases]) {
  check(release.status === 'live' || release.status === 'upcoming', `release ${release.id} has invalid status`);
  check(Boolean(release.title?.vi && release.title?.en), `release ${release.id} title is not bilingual`);
  check(Boolean(release.summary?.vi && release.summary?.en), `release ${release.id} summary is not bilingual`);
  check(await fileOk(release.banner), `release ${release.id} banner image missing: ${release.banner}`);
  for (const featured of release.featured || []) {
    check(await fileOk(featured.image), `release ${release.id} featured image missing: ${featured.slug}`);
  }
}
for (const past of pastReleases) {
  check(Boolean(past.name && past.dateLabel), `past release ${past.slug} is missing name/date`);
  check(await fileOk(past.image), `past release image missing: ${past.slug} (${past.image})`);
}

// ---- Equipment cutoff -----------------------------------------------------
const uniqueSlugs = equipment.filter((item) => item.category === 'unique').map((item) => item.slug);
const commonSlugs = equipment.filter((item) => item.category === 'common').map((item) => item.slug);
check(
  JSON.stringify(uniqueSlugs) === JSON.stringify(UNIQUE_EQUIPMENT),
  `Unique Gear must be the 7 items ending at Dagon, found ${uniqueSlugs.join(', ')}`,
);
check(
  JSON.stringify(commonSlugs) === JSON.stringify(COMMON_EQUIPMENT),
  `Common Gear must be the 8 Tier-2 items, found ${commonSlugs.join(', ')}`,
);
for (const item of equipment) {
  check(item.tier === 1 || item.tier === 2, `equipment item has invalid tier: ${item.slug}`);
  check(
    (item.category === 'unique' && item.tier === 1) || (item.category === 'common' && item.tier === 2),
    `equipment category/tier mismatch: ${item.slug}`,
  );
}
for (const slug of EXCLUDED_EQUIPMENT) {
  check(!equipment.some((item) => item.slug === slug), `excluded / post-Dagon item present: ${slug}`);
}

// ---- Divine Staffs --------------------------------------------------------
check(
  !(await fs
    .access(path.join(DATA_DIR, 'staffs.json'))
    .then(() => true)
    .catch(() => false)),
  'src/data/staffs.json must not exist (Divine Staffs are not released Global)',
);
check(
  !(await fs
    .stat(path.join(IMAGES_DIR, 'staffs'))
    .then(() => true)
    .catch(() => false)),
  'public/images/staffs must not exist (Divine Staffs are not released Global)',
);

// ---- Artwork --------------------------------------------------------------
for (const hero of heroes) {
  check(Boolean(hero.image) && hero.image.startsWith('images/heroes/'), `hero image path missing: ${hero.slug}`);
  check(await fileOk(hero.image), `hero image file missing: ${hero.slug} (${hero.image})`);
}
for (const item of equipment) {
  check(Boolean(item.image) && item.image.startsWith('images/equipment/'), `equipment image path missing: ${item.slug}`);
  check(await fileOk(item.image), `equipment image file missing: ${item.slug} (${item.image})`);
}
for (const boss of bosses) {
  check(Boolean(boss.image) && boss.image.startsWith('images/bosses/'), `boss image path missing: ${boss.slug}`);
  check(await fileOk(boss.image), `boss image file missing: ${boss.slug} (${boss.image})`);
}

// ---- Zero CJK in data + filenames ----------------------------------------
check(
  !CJK_RE.test(JSON.stringify([heroesFile, scheduleFile, equipmentFile, bossesFile, releasesFile])),
  'CJK characters found in src/data/*.json',
);
async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    check(!CJK_RE.test(entry.name), `CJK character in filename: ${path.relative(ROOT, full)}`);
    if (entry.isDirectory()) await walk(full);
  }
}
await walk(IMAGES_DIR);

if (failures.length > 0) {
  console.error(`Data check FAILED (${failures.length} issue${failures.length > 1 ? 's' : ''}):`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}

const bossJpg = bosses.filter((boss) => boss.image.endsWith('.jpg')).length;
const bossSvg = bosses.filter((boss) => boss.image.endsWith('.svg')).length;
console.log(
  `Data check passed: ${heroes.length} released Global heroes (up to Dome, cutoff ${HERO_CUTOFF_DATE}); ` +
    `${equipment.length} gear items (${uniqueSlugs.length} Unique + ${commonSlugs.length} Common); ` +
    `${currentReleases.length} live / ${upcomingReleases.length} upcoming / ${pastReleases.length} past releases; ` +
    `${bosses.length} bosses (${bossJpg} Notion portraits + ${bossSvg} bespoke SVG); ` +
    `no Divine Staff data; all local artwork present; 0 CJK.`,
);
