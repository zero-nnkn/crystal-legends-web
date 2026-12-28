#!/usr/bin/env node
/**
 * Global cutoff + artwork guard.
 * Enforces the owner-approved final spec on src/data/*.json and public/images:
 *  - 115 Global heroes up to 2025-11-04 (Dome & Morphling)
 *  - the 17 CN-future heroes are absent from heroes.json and schedule.json
 *  - 7 Tier-1 Mythic items ending at Dagon; no post-Dagon / Tier-2 items
 *  - next-patch awakening tag + preview only on Zeus and Doomsday Envoy
 *  - every hero, equipment, staff and boss has a local image file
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
// Name patterns for the 17 removed CN-future heroes. The base Phantom
// Assassin, Lina and Swordmaster heroes are part of the Global roster, so only
// their removed variants are matched here.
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
const KEPT_EQUIPMENT = [
  'heart-of-tarrasque',
  'shiva-s-guard',
  'manta-style',
  'blade-mail',
  'radiance',
  'maelstrom',
  'dagon',
];
const EXCLUDED_EQUIPMENT = [
  'ghost-scepter',
  'desolator',
  'scythe-of-vyse',
  'orchid-malevolence',
  'butterfly',
  'crimson-guard',
  'vanguard',
  'veil-of-discord',
  'oblivion-staff',
  'falcon-blade',
  'sange',
  'faerie-fire',
  'yasha',
  'kaya',
];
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
const staffsFile = await readJson('staffs.json');
const bossesFile = await readJson('bosses.json');

const heroes = heroesFile.heroes;
const schedule = scheduleFile.entries;
const equipment = equipmentFile.items;
const staffs = staffsFile.staffs;
const bosses = bossesFile.bosses;

// ---- Counts ---------------------------------------------------------------
check(heroes.length === 115, `expected 115 heroes, found ${heroes.length}`);
check(schedule.length === 39, `expected 39 schedule rows, found ${schedule.length}`);
check(equipment.length === 7, `expected 7 equipment items, found ${equipment.length}`);
check(staffs.length === 14, `expected 14 Divine Staffs, found ${staffs.length}`);
check(bosses.length === 12, `expected 12 Eternal Dream bosses, found ${bosses.length}`);
check(heroesFile.meta.count === heroes.length, 'heroes.json meta.count is stale');
check(scheduleFile.meta.count === schedule.length, 'schedule.json meta.count is stale');
check(equipmentFile.meta.count === equipment.length, 'equipment.json meta.count is stale');
check(staffsFile.meta.count === staffs.length, 'staffs.json meta.count is stale');

// ---- Hero cutoff ----------------------------------------------------------
const heroSlugs = new Set(heroes.map((hero) => hero.slug));
for (const slug of REMOVED_HERO_SLUGS) {
  check(!heroSlugs.has(slug), `CN-future hero still present in heroes.json: ${slug}`);
  check(
    !schedule.some((entry) => entry.heroSlug === slug || entry.slug === slug),
    `CN-future hero still present in schedule.json: ${slug}`,
  );
}
for (const hero of heroes) {
  check(
    !REMOVED_NAME_PATTERNS.some((pattern) => pattern.test(hero.name)),
    `CN-future hero name still present: ${hero.name}`,
  );
}
for (const entry of schedule) check(entry.limitedStart <= HERO_CUTOFF_DATE, `schedule entry after cutoff: ${entry.name} (${entry.limitedStart})`);
for (const hero of heroes) {
  check(!hero.startDate || hero.startDate <= HERO_CUTOFF_DATE, `hero startDate after cutoff: ${hero.name} (${hero.startDate})`);
}

// ---- Release badges -------------------------------------------------------
const dome = heroes.find((hero) => hero.slug === 'dome');
const morphling = heroes.find((hero) => hero.slug === 'morphling');
check(Boolean(dome?.tags.includes('latest')), 'Dome must be tagged latest');
check(Boolean(morphling?.tags.includes('next-week')), 'Morphling must be tagged next-week');

// ---- Awakening cutoff -----------------------------------------------------
const awakeningTagged = heroes.filter((hero) => hero.tags.includes('next-patch-awakening')).map((hero) => hero.slug).sort();
check(
  JSON.stringify(awakeningTagged) === JSON.stringify(['doomsday-envoy', 'zeus']),
  `next-patch-awakening must be only on Zeus + Doomsday Envoy, found ${awakeningTagged.join(', ')}`,
);
const withAwakeningData = heroes.filter((hero) => hero.awakening.length > 0).map((hero) => hero.slug).sort();
check(
  JSON.stringify(withAwakeningData) === JSON.stringify(['doomsday-envoy', 'zeus']),
  `awakening preview data must exist only for Zeus + Doomsday Envoy, found ${withAwakeningData.join(', ')}`,
);
for (const hero of heroes) {
  check(!hero.tags.includes('awakening'), `hero still carries the old active awakening tag: ${hero.name}`);
}

// ---- Equipment cutoff -----------------------------------------------------
check(
  JSON.stringify(equipment.map((item) => item.slug)) === JSON.stringify(KEPT_EQUIPMENT),
  `equipment must be the 7 kept Tier-1 items ending at Dagon, found ${equipment.map((item) => item.slug).join(', ')}`,
);
for (const slug of EXCLUDED_EQUIPMENT) {
  check(!equipment.some((item) => item.slug === slug), `excluded / post-Dagon item present: ${slug}`);
}
check(equipment.every((item) => item.tier === 1), 'equipment must only contain Tier-1 items');

// ---- Artwork --------------------------------------------------------------
for (const hero of heroes) {
  check(Boolean(hero.image) && hero.image.startsWith('images/heroes/'), `hero image path missing: ${hero.slug}`);
  check(await fileOk(hero.image), `hero image file missing: ${hero.slug} (${hero.image})`);
}
for (const item of equipment) {
  check(Boolean(item.image) && item.image.startsWith('images/equipment/'), `equipment image path missing: ${item.slug}`);
  check(await fileOk(item.image), `equipment image file missing: ${item.slug} (${item.image})`);
}
for (const staff of staffs) {
  check(Boolean(staff.image) && staff.image.startsWith('images/staffs/'), `staff image path missing: ${staff.slug}`);
  check(await fileOk(staff.image), `staff image file missing: ${staff.slug} (${staff.image})`);
  check(Boolean(staff.heroImage) && staff.heroImage.startsWith('images/heroes/'), `staff hero portrait path missing: ${staff.slug}`);
  check(await fileOk(staff.heroImage), `staff hero portrait file missing: ${staff.slug} (${staff.heroImage})`);
  check(Boolean(staff.heroSlug && heroSlugs.has(staff.heroSlug)), `staff owner is not in the Global roster: ${staff.slug}`);
}
for (const boss of bosses) {
  check(Boolean(boss.image) && boss.image.startsWith('images/bosses/'), `boss image path missing: ${boss.slug}`);
  check(await fileOk(boss.image), `boss image file missing: ${boss.slug} (${boss.image})`);
}

// ---- Zero CJK in data + filenames ----------------------------------------
check(!CJK_RE.test(JSON.stringify([heroesFile, scheduleFile, equipmentFile, staffsFile, bossesFile])), 'CJK characters found in src/data/*.json');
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
  `Data check passed: ${heroes.length} Global heroes (cutoff ${HERO_CUTOFF_DATE}), ${schedule.length} schedule rows, ` +
    `${equipment.length} Tier-1 items ending at Dagon, ${staffs.length} Divine Staffs, ${bosses.length} bosses ` +
    `(${bossJpg} Notion portraits + ${bossSvg} bespoke SVG); all local artwork present; 0 CJK.`,
);
