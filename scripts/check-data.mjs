#!/usr/bin/env node
/**
 * Global cutoff + artwork guard (v2.1 owner feedback spec).
 *
 * Enforces:
 *  - 110 released Global heroes up to Dome (2025-11-04) + the spoiled
 *    upcoming Morphling (111 total) with its full 4-skill kit, `upcoming: true`,
 *    attribute agility, position mid, 3 initial stars and `awakening: null`;
 *    the 17 CN-future heroes and the 4 unreleased heroes (Eye of Watcher,
 *    Golem, Thorn, Spider Maiden) stay out of heroes.json, artwork and UI data
 *  - no pre-release badge tags or awakening previews on hero records
 *  - 7 Unique Gear items up to Dagon + 5 released Common Gear items = 12 total
 *  - Faerie Fire, Yasha and Kaya (unreleased Common Gear) are fully removed
 *    from data and images
 *  - Hero and Gear proper names stay in their original English form
 *  - Every Hero skill and every Gear section/text has clean English text with
 *    zero Vietnamese diacritics
 *  - releases.json is a curated 3-week Release Hub with only 2 releases:
 *    1 upcoming release (Morphling, Jan 4 2027 at index 0) and 1 LIVE release
 *    (Dome, Dec 14 2026); the 37 older pre-Dome schedule entries are not
 *    exposed as releases. Morphling is a hero teaser with a banner linking to
 *    /heroes/morphling and pending official Patch Notes — no unconfirmed
 *    Zeus / Doomsday Envoy awakenings; Dome carries valid stages, New Hero
 *    banner, Hero Balance, System Updates, Events and Bug Fixes in both
 *    Vietnamese and English, with zero Vietnamese diacritics in EN.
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
const UNRELEASED_HERO_SLUGS = [
  'eye-of-watcher',
  'golem',
  'thorn',
  'spider-maiden',
];
const UNRELEASED_HERO_NAMES = ['Eye of Watcher', 'Golem', 'Thorn', 'Spider Maiden'];
const BONE_ARCHER_SLUG = 'bone-archer';
const BONE_ARCHER_STARS = 3;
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
];
const UNRELEASED_EQUIPMENT = [
  'faerie-fire',
  'yasha',
  'kaya',
];
const EQUIPMENT_ENGLISH_NAMES = {
  'heart-of-tarrasque': 'Heart of Tarrasque',
  'shiva-s-guard': "Shiva's Guard",
  'manta-style': 'Manta Style',
  'blade-mail': 'Blade Mail',
  radiance: 'Radiance',
  maelstrom: 'Maelstrom',
  dagon: 'Dagon',
  vanguard: 'Vanguard',
  'veil-of-discord': 'Veil of Discord',
  'oblivion-staff': 'Oblivion Staff',
  'falcon-blade': 'Falcon Blade',
  sange: 'Sange',
};
const EXCLUDED_EQUIPMENT = [
  'ghost-scepter',
  'desolator',
  'scythe-of-vyse',
  'orchid-malevolence',
  'butterfly',
  'crimson-guard',
];
const UPCOMING_HERO_SLUGS = ['morphling'];
const CURATED_RELEASE_SLUGS = ['morphling', 'dome'];
const TOTAL_HERO_COUNT = 111;
const RELEASED_HERO_COUNT = 110;
const FORBIDDEN_HERO_TAGS = ['latest', 'next-week', 'next-patch-awakening', 'awakening', 'divine-staff'];
const CJK_RE = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const VI_DIACRITIC_RE =
  /[ăâđêôơưĂÂĐÊÔƠƯáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/u;

const EXPECTED_GUIDES = {
  newbie: ['summon-rules', 'wish-goddess'],
  modes: ['eternal-dream', 'super-arena', 'underground-expedition', 'tower-of-mirage', 'ancient-forge'],
  achievements: ['hidden-achievements'],
};
const EXPECTED_GUIDE_BLOCKS = {
  'summon-rules': '44119b6f-d193-81c8-97f9-cbd03b19184d',
  'wish-goddess': '44119b6f-d193-81ca-a45d-cccf2359916b',
  'super-arena': '38319b6f-d193-801d-b00b-daabfea19155',
  'underground-expedition': '38319b6f-d193-807d-bd87-ded2367dac2a',
  'tower-of-mirage': '39819b6f-d193-80b8-841d-f7016fd46565',
  'ancient-forge': '3b219b6f-d193-8084-9dab-c4ad2e73874c',
  'hidden-achievements': '3de19b6f-d193-803a-840f-da231c53005e',
};
const CODE_BLOCK_ID = '44119b6f-d193-819b-af95-e122b6c6adba';
const EXPECTED_CODES = [
  'pis666',
  'sppa',
  'sf666',
  'xbbdqq',
  'xbbcq99',
  'greedisgood',
  'randomdraft',
  'whosyourdaddy',
  'showmethemoney',
  'lilith13th',
];
const CODE_STATUSES = ['active', 'check-in-game'];
const FORBIDDEN_GLOBAL_TERMS = ['Bàn Cờ Ác Ma', 'Thần Vực Mê Cung', 'Gói nạp'];
const FORBIDDEN_GLOBAL_TERMS_EN = [
  'Demon Board',
  'Demon Chess',
  'Top-up',
  'Top up',
  'Divine Realm Maze',
  'God Realm Maze',
];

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

async function fileExists(fullPath) {
  try {
    return (await fs.stat(fullPath)).isFile();
  } catch {
    return false;
  }
}

const heroesFile = await readJson('heroes.json');
const scheduleFile = await readJson('schedule.json');
const equipmentFile = await readJson('equipment.json');
const bossesFile = await readJson('bosses.json');
const releasesFile = await readJson('releases.json');
const guidesFile = await readJson('guides.json');
const codesFile = await readJson('codes.json');

const heroes = heroesFile.heroes;
const schedule = scheduleFile.entries;
const equipment = equipmentFile.items;
const bosses = bossesFile.bosses;
const releases = releasesFile.releases || [];
const currentReleases = releases.filter((release) => release.status === 'live');
const upcomingReleases = releases.filter((release) => release.status === 'upcoming');
const pastReleases = releasesFile.past || [];

// ---- Counts ---------------------------------------------------------------
check(
  heroes.length === TOTAL_HERO_COUNT,
  `expected ${TOTAL_HERO_COUNT} Global heroes (110 released + upcoming Morphling), found ${heroes.length}`,
);
check(schedule.length === 39, `expected 39 schedule archive rows, found ${schedule.length}`);
check(equipment.length === 12, `expected 12 gear items (7 Unique + 5 Common), found ${equipment.length}`);
check(bosses.length === 12, `expected 12 Eternal Dream bosses, found ${bosses.length}`);
check(heroesFile.meta.count === heroes.length, 'heroes.json meta.count is stale');
check(heroesFile.meta.withImages === heroes.length, 'heroes.json meta.withImages is stale');
check(heroesFile.meta.cutoff?.removedUnreleasedHeroes === UNRELEASED_HERO_SLUGS.length, 'heroes.json meta.cutoff.removedUnreleasedHeroes is stale');
check(scheduleFile.meta.count === schedule.length, 'schedule.json meta.count is stale');
check(equipmentFile.meta.count === equipment.length, 'equipment.json meta.count is stale');
check(equipmentFile.meta.unique === 7 && equipmentFile.meta.common === 5, 'equipment.json meta unique/common counts are stale');
check(equipmentFile.meta.cutoff?.commonGear === 5, 'equipment.json meta.cutoff.commonGear is stale');
check(Array.isArray(releasesFile.releases), 'releases.json must expose a releases array');
check(releases.length === 2, `expected 2 release hub entries, found ${releases.length}`);
check(currentReleases.length === 1, `expected 1 LIVE release, found ${currentReleases.length}`);
check(upcomingReleases.length === 1, `expected 1 upcoming release, found ${upcomingReleases.length}`);
check(
  pastReleases.length === 0,
  `expected no pre-Dome past releases, found ${pastReleases.length}`,
);
check(
  CURATED_RELEASE_SLUGS.every((slug) => releases.some((release) => release.slug === slug)) &&
    releases.length === CURATED_RELEASE_SLUGS.length,
  `expected only curated releases ${CURATED_RELEASE_SLUGS.join(', ')}, found ${releases.map((release) => release.slug).join(', ')}`,
);
check(releases[0]?.status === 'upcoming', 'releases[0] must be the upcoming Morphling release');
check(releasesFile.meta.currentCount === currentReleases.length, 'releases.json meta.currentCount is stale');
check(releasesFile.meta.upcomingCount === upcomingReleases.length, 'releases.json meta.upcomingCount is stale');
check(releasesFile.meta.upcomingVersion === 'Morphling', 'releases.json meta.upcomingVersion must be Morphling');
check(releasesFile.meta.pastCount === pastReleases.length, 'releases.json meta.pastCount is stale');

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
  check(heroSlugs.has(slug), `upcoming hero must be published in heroes.json: ${slug}`);
}
for (const slug of UNRELEASED_HERO_SLUGS) {
  check(!heroSlugs.has(slug), `unreleased hero still present in heroes.json: ${slug}`);
  check(
    !schedule.some((entry) => entry.heroSlug === slug || entry.slug === slug),
    `unreleased hero still present in schedule.json: ${slug}`,
  );
  for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'svg']) {
    check(
      !(await fileExists(path.join(IMAGES_DIR, 'heroes', `${slug}.${ext}`))),
      `unreleased hero image still present: ${slug}.${ext}`,
    );
  }
}
for (const hero of heroes) {
  check(
    !UNRELEASED_HERO_NAMES.some((name) => name.toLowerCase() === String(hero.name || '').trim().toLowerCase()),
    `unreleased hero name still present: ${hero.name}`,
  );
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
const boneArcher = heroes.find((hero) => hero.slug === BONE_ARCHER_SLUG);
check(Boolean(boneArcher), 'Bone Archer must be in the released heroes roster');
check(
  boneArcher?.initialStars === BONE_ARCHER_STARS,
  `Bone Archer must start at ${BONE_ARCHER_STARS} stars (found ${boneArcher?.initialStars})`,
);
check(heroSlugs.has('zeus') && heroSlugs.has('doomsday-envoy'), 'Zeus and Doomsday Envoy must stay in the released roster');

// ---- Published upcoming hero + no awakening previews ----------------------
const releasedHeroes = heroes.filter((hero) => hero.upcoming !== true);
const upcomingHeroes = heroes.filter((hero) => hero.upcoming === true);
check(
  releasedHeroes.length === RELEASED_HERO_COUNT,
  `expected ${RELEASED_HERO_COUNT} released heroes, found ${releasedHeroes.length}`,
);
check(
  upcomingHeroes.length === UPCOMING_HERO_SLUGS.length &&
    UPCOMING_HERO_SLUGS.every((slug) => upcomingHeroes.some((hero) => hero.slug === slug)),
  `expected upcoming heroes ${UPCOMING_HERO_SLUGS.join(', ')}, found ${upcomingHeroes.map((hero) => hero.slug).join(', ')}`,
);
const morphling = heroes.find((hero) => hero.slug === 'morphling');
check(Boolean(morphling), 'Morphling must be published in heroes.json');
if (morphling) {
  check(morphling.upcoming === true, 'Morphling must carry upcoming: true');
  check(morphling.attribute === 'agility', `Morphling attribute must be agility: ${morphling.attribute}`);
  check(morphling.position === 'mid', `Morphling position must be mid: ${morphling.position}`);
  check(morphling.initialStars === 3, `Morphling initialStars must be 3: ${morphling.initialStars}`);
  check(morphling.awakening === null, 'Morphling awakening must be null (unconfirmed)');
  check(morphling.image === 'images/heroes/morphling.jpg', `Morphling image mismatch: ${morphling.image}`);
  check(morphling.skills.length === 4, `Morphling must have 4 skills, found ${morphling.skills.length}`);
  check(
    morphling.skills.map((skill) => skill.slot).join(',') === '1,2,3,4',
    `Morphling skills must cover slots 1-4: ${morphling.skills.map((skill) => skill.slot).join(', ')}`,
  );
  check(
    morphling.skills.every(
      (skill) =>
        skill.description.length > 0 &&
        skill.descriptionEn.length === skill.description.length &&
        skill.upgrades.length > 0 &&
        skill.upgradesEn.length === skill.upgrades.length,
    ),
    'Morphling skills must include descriptions and upgrade tiers in both VI and EN',
  );
}

for (const hero of heroes) {
  if (hero.upcoming) {
    check(hero.slug === 'morphling', `unexpected upcoming hero: ${hero.slug}`);
  } else {
    check(!hero.upcoming, `released hero must not carry upcoming badge: ${hero.name}`);
  }
  for (const tag of FORBIDDEN_HERO_TAGS) {
    check(!hero.tags.includes(tag), `hero still carries forbidden badge tag "${tag}": ${hero.name}`);
  }
  const allowedTags = hero.tags.filter((tag) => tag === 'anniversary');
  check(allowedTags.length === hero.tags.length, `unexpected hero tags on ${hero.name}: ${hero.tags.join(', ')}`);
  if (hero.upcoming) {
    check(hero.awakening === null, `upcoming hero awakening must be null: ${hero.name}`);
  } else {
    check(
      Array.isArray(hero.awakening) && hero.awakening.length === 0,
      `awakening preview must be empty on hero: ${hero.name}`,
    );
  }
  check(!VI_DIACRITIC_RE.test(hero.name), `hero proper name must stay English: ${hero.name}`);
  for (const skill of hero.skills) {
    check(Boolean(skill.nameEn), `missing English skill name on ${hero.name}: ${skill.name}`);
    check(
      Array.isArray(skill.descriptionEn) && skill.descriptionEn.length === skill.description.length,
      `descriptionEn length mismatch on ${hero.name}: ${skill.name}`,
    );
    check(
      Array.isArray(skill.upgradesEn) && skill.upgradesEn.length === skill.upgrades.length,
      `upgradesEn length mismatch on ${hero.name}: ${skill.name}`,
    );
    for (const line of [skill.nameEn, ...(skill.descriptionEn || []), ...(skill.upgradesEn || [])]) {
      check(Boolean(line && line.trim()), `empty English skill text on ${hero.name}: ${skill.name}`);
      check(
        !VI_DIACRITIC_RE.test(line || ''),
        `Vietnamese text leaked into English skill on ${hero.name}: ${line}`,
      );
    }
  }
}

// ---- Hero position & initial stars ---------------------------------------
const VALID_POSITIONS = ['front', 'mid', 'back'];
const VALID_STARS = [1, 2, 3];
const limitedHeroSlugs = new Set(schedule.map((entry) => entry.heroSlug || entry.slug));
const positionCounts = { front: 0, mid: 0, back: 0 };
const starCounts = { 1: 0, 2: 0, 3: 0 };
for (const hero of heroes) {
  check(
    VALID_POSITIONS.includes(hero.position),
    `invalid or missing position on hero: ${hero.name} (${hero.position})`,
  );
  check(
    Number.isInteger(hero.initialStars) && VALID_STARS.includes(hero.initialStars),
    `invalid or missing initialStars on hero: ${hero.name} (${hero.initialStars})`,
  );
  if (hero.position in positionCounts) positionCounts[hero.position] += 1;
  if (hero.initialStars in starCounts) starCounts[hero.initialStars] += 1;
  if (limitedHeroSlugs.has(hero.slug)) {
    check(hero.initialStars === 3, `post-launch limited hero must start at 3 stars: ${hero.name} (${hero.initialStars})`);
  }
}
check(
  positionCounts.front + positionCounts.mid + positionCounts.back === heroes.length,
  'every hero must have a valid position',
);
check(
  starCounts[1] + starCounts[2] + starCounts[3] === heroes.length,
  'every hero must have a valid initial star tier',
);

// ---- Releases -------------------------------------------------------------
function walkReleaseText(node, label) {
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node)) {
    const nextLabel = `${label}.${key}`;
    if (key === 'en' && typeof value === 'string') {
      check(Boolean(value.trim()), `empty English text at ${nextLabel}`);
      check(!VI_DIACRITIC_RE.test(value), `Vietnamese diacritics in English text at ${nextLabel}: ${value}`);
      check(!CJK_RE.test(value), `CJK text in English text at ${nextLabel}: ${value}`);
    } else if (key === 'vi' && typeof value === 'string') {
      check(Boolean(value.trim()), `empty Vietnamese text at ${nextLabel}`);
      check(!CJK_RE.test(value), `CJK text in Vietnamese text at ${nextLabel}: ${value}`);
    } else if (value && typeof value === 'object') {
      walkReleaseText(value, nextLabel);
    } else if (typeof value === 'string') {
      check(!CJK_RE.test(value), `CJK text at ${nextLabel}: ${value}`);
    }
  }
}

const VALID_RELEASE_STATUSES = ['upcoming', 'live', 'past'];
for (const release of releases) {
  check(VALID_RELEASE_STATUSES.includes(release.status), `release ${release.id} has invalid status: ${release.status}`);
  check(Boolean(release.id && release.slug && release.releaseDate), `release ${release.id} is missing id/slug/releaseDate`);
  check(
    Boolean(release.releaseDate && /^\d{4}-\d{2}-\d{2}$/.test(release.releaseDate)),
    `release ${release.id} releaseDate must be YYYY-MM-DD`,
  );
  check(Boolean(release.title?.vi?.trim() && release.title?.en?.trim()), `release ${release.id} title is not bilingual`);
  check(
    Boolean(release.maintenanceWindow?.vi?.trim() && release.maintenanceWindow?.en?.trim()),
    `release ${release.id} maintenanceWindow is not bilingual`,
  );
  check(
    typeof release.stages?.heroTeaser === 'boolean' &&
      typeof release.stages?.awakeningTeaser === 'boolean' &&
      typeof release.stages?.patchNotes === 'boolean',
    `release ${release.id} stages must expose heroTeaser/awakeningTeaser/patchNotes booleans`,
  );
  check(Array.isArray(release.awakenings), `release ${release.id} awakenings must be an array`);
  check(
    !release.stages?.awakeningTeaser || (release.awakenings || []).length > 0,
    `release ${release.id} has awakeningTeaser=true but no awakenings`,
  );
  check(
    release.stages?.awakeningTeaser || (release.awakenings || []).length === 0,
    `release ${release.id} has awakenings while awakeningTeaser=false`,
  );
  check(Array.isArray(release.balanceChanges), `release ${release.id} balanceChanges must be an array`);
  check(Array.isArray(release.updates), `release ${release.id} updates must be an array`);
  check(Array.isArray(release.events), `release ${release.id} events must be an array`);
  check(Array.isArray(release.bugFixes), `release ${release.id} bugFixes must be an array`);
  if (release.newServer) {
    check(typeof release.newServer.active === 'boolean', `release ${release.id} newServer.active must be boolean`);
    if (release.newServer.active) {
      check(
        Boolean(release.newServer.title?.vi?.trim() && release.newServer.title?.en?.trim()),
        `release ${release.id} active newServer title is not bilingual`,
      );
      check(Boolean(release.newServer.openTime?.trim()), `release ${release.id} active newServer missing openTime`);
      check(
        Boolean(release.newServer.note?.vi?.trim() && release.newServer.note?.en?.trim()),
        `release ${release.id} active newServer note is not bilingual`,
      );
    }
  }
  walkReleaseText(release, `release.${release.id}`);
}

const domeRelease = currentReleases[0];
check(domeRelease?.id === 'dome', 'current release must be Dome');
check(domeRelease?.slug === 'dome', 'current Dome release slug must be dome');
check(domeRelease?.status === 'live', 'Dome release must be LIVE');
check(
  domeRelease?.title?.vi === 'Bản cập nhật Dome (14/12/2026)',
  `Dome vi title mismatch: ${domeRelease?.title?.vi}`,
);
check(
  domeRelease?.title?.en === 'Dome Update (Dec 14, 2026)',
  `Dome en title mismatch: ${domeRelease?.title?.en}`,
);
check(domeRelease?.releaseDate === '2026-12-14', `Dome releaseDate mismatch: ${domeRelease?.releaseDate}`);
check(
  domeRelease?.stages?.heroTeaser === true &&
    domeRelease?.stages?.awakeningTeaser === false &&
    domeRelease?.stages?.patchNotes === true,
  'Dome stages must be { heroTeaser: true, awakeningTeaser: false, patchNotes: true }',
);
check(
  !domeRelease?.newServer || domeRelease.newServer.active === false,
  'Dome release must not render a New Server Alert',
);
check((domeRelease?.awakenings || []).length === 0, 'Dome release has no Awakening wave');

const upcomingRelease = upcomingReleases[0];
check(upcomingRelease?.id === 'morphling', 'upcoming release must be Morphling');
check(upcomingRelease?.slug === 'morphling', 'upcoming Morphling release slug must be morphling');
check(upcomingRelease?.status === 'upcoming', 'Morphling release must be upcoming');
check(
  upcomingRelease?.title?.vi === 'Bản cập nhật Morphling (04/01/2027)',
  `Morphling vi title mismatch: ${upcomingRelease?.title?.vi}`,
);
check(
  upcomingRelease?.title?.en === 'Morphling Update (Jan 4, 2027)',
  `Morphling en title mismatch: ${upcomingRelease?.title?.en}`,
);
check(upcomingRelease?.releaseDate === '2027-01-04', `Morphling releaseDate mismatch: ${upcomingRelease?.releaseDate}`);
check(
  upcomingRelease?.maintenanceWindow?.vi ===
    'Dự kiến bảo trì Thứ 2, 04/01/2027 · Tướng mới ra mắt Thứ 3, 05/01/2027',
  `Morphling vi maintenanceWindow mismatch: ${upcomingRelease?.maintenanceWindow?.vi}`,
);
check(
  upcomingRelease?.maintenanceWindow?.en ===
    'Expected maintenance Mon, Jan 4, 2027 · New hero banner Tue, Jan 5, 2027',
  `Morphling en maintenanceWindow mismatch: ${upcomingRelease?.maintenanceWindow?.en}`,
);
check(
  upcomingRelease?.stages?.heroTeaser === true &&
    upcomingRelease?.stages?.awakeningTeaser === false &&
    upcomingRelease?.stages?.patchNotes === false,
  'Morphling stages must be { heroTeaser: true, awakeningTeaser: false, patchNotes: false }',
);

const morphlingBanner = upcomingRelease?.heroBanner;
check(Boolean(morphlingBanner), 'Morphling release is missing heroBanner');
if (morphlingBanner) {
  check(
    morphlingBanner.heroSlug === 'morphling',
    `Morphling banner heroSlug mismatch: ${morphlingBanner.heroSlug}`,
  );
  check(heroSlugs.has('morphling'), 'Morphling banner must link to the published hero: morphling');
  check(morphlingBanner.heroName === 'Morphling', `Morphling banner heroName mismatch: ${morphlingBanner.heroName}`);
  check(
    morphlingBanner.image === 'images/releases/morphling.jpg',
    `Morphling banner image mismatch: ${morphlingBanner.image}`,
  );
  check(await fileOk(morphlingBanner.image), `Morphling banner image missing: ${morphlingBanner.image}`);
  check(
    morphlingBanner.window?.vi === 'Dự kiến mở quay: Thứ 3, 05/01/2027',
    `Morphling banner vi window mismatch: ${morphlingBanner.window?.vi}`,
  );
  check(
    morphlingBanner.window?.en === 'Expected banner: Tue, Jan 5, 2027',
    `Morphling banner en window mismatch: ${morphlingBanner.window?.en}`,
  );
  check(
    morphlingBanner.summary?.vi ===
      'Tướng 3★ chuyển đổi linh hoạt 2 dạng Mẫn/Lực: dạng Nhanh nhẹn tăng tốc độ và hai loại kháng; dạng Sức mạnh hồi máu liên tục.',
    `Morphling banner vi summary mismatch: ${morphlingBanner.summary?.vi}`,
  );
  check(
    morphlingBanner.summary?.en ===
      'Initial 3★ dual-form Agility/Strength switcher: Agility form boosts speed and dual resistance; Strength form continuously regenerates HP.',
    `Morphling banner en summary mismatch: ${morphlingBanner.summary?.en}`,
  );
}

const morphlingAwakenings = upcomingRelease?.awakenings || [];
check(
  morphlingAwakenings.length === 0,
  `Morphling release must not list unconfirmed awakenings, found ${morphlingAwakenings.length}`,
);
check(
  upcomingRelease?.stages?.awakeningTeaser === false,
  'Morphling release must not tease unconfirmed awakenings',
);
const upcomingReleaseText = JSON.stringify(upcomingRelease || {});
for (const unconfirmedName of ['Zeus', 'Doomsday Envoy']) {
  check(
    !upcomingReleaseText.includes(unconfirmedName),
    `Morphling release must not mention unconfirmed awakening hero: ${unconfirmedName}`,
  );
}
for (const key of ['balanceChanges', 'updates', 'events', 'bugFixes']) {
  check(
    Array.isArray(upcomingRelease?.[key]) && upcomingRelease[key].length === 0,
    `Morphling upcoming release ${key} must be empty (pending official patch notes)`,
  );
}

const domeBanner = domeRelease?.heroBanner;
check(Boolean(domeBanner), 'Dome release is missing heroBanner');
if (domeBanner) {
  check(domeBanner.heroSlug === 'dome', `Dome banner heroSlug mismatch: ${domeBanner.heroSlug}`);
  check(domeBanner.heroName === 'Dome', `Dome banner heroName mismatch: ${domeBanner.heroName}`);
  check(domeBanner.image === 'images/heroes/dome.jpg', `Dome banner image mismatch: ${domeBanner.image}`);
  check(await fileOk(domeBanner.image), `Dome banner image missing: ${domeBanner.image}`);
  check(domeBanner.badge === 'LIVE', `Dome banner badge must be LIVE: ${domeBanner.badge}`);
  check(
    Boolean(domeBanner.window?.vi?.trim() && domeBanner.window?.en?.trim()),
    'Dome banner summon window is not bilingual',
  );
  check(
    domeBanner.window?.en?.includes('Dec 15, 2026') && domeBanner.window?.en?.includes('Jan 3, 2027'),
    `Dome banner EN window mismatch: ${domeBanner.window?.en}`,
  );
  check(
    Boolean(domeBanner.summary?.vi?.trim() && domeBanner.summary?.en?.trim()),
    'Dome banner summary is not bilingual',
  );
  check(
    Array.isArray(domeBanner.rules) && domeBanner.rules.length >= 5,
    'Dome banner must list the key summon rules',
  );
  check(domeBanner.preview?.attribute === 'intelligence', 'Dome preview attribute must be intelligence');
  check(domeBanner.preview?.position === 'back', 'Dome preview position must be back');
  check(domeBanner.preview?.stars === 3, 'Dome preview stars must be 3');
  check(
    Boolean(domeBanner.preview?.role?.vi?.trim() && domeBanner.preview?.role?.en?.trim()),
    'Dome preview role is not bilingual',
  );
  check(heroSlugs.has(domeBanner.heroSlug), `Dome banner links to missing hero: ${domeBanner.heroSlug}`);
}

const balanceChanges = domeRelease?.balanceChanges || [];
check(balanceChanges.length >= 3, 'Dome release must include at least 3 Hero Balance entries');
for (const change of balanceChanges) {
  check(Boolean(change.heroSlug && heroSlugs.has(change.heroSlug)), `balance change links missing hero: ${change.heroSlug}`);
  check(Boolean(change.heroName?.trim()), `balance change missing heroName: ${change.heroSlug}`);
  check(
    !VI_DIACRITIC_RE.test(change.heroName || ''),
    `balance hero name must stay English: ${change.heroName}`,
  );
  check(Array.isArray(change.changes) && change.changes.length > 0, `balance change has no notes: ${change.heroSlug}`);
  if (change.image) check(await fileOk(change.image), `balance hero image missing: ${change.image}`);
}
for (const expected of ['dragon-knight', 'sniper', 'gallant-assassin']) {
  check(
    balanceChanges.some((change) => change.heroSlug === expected),
    `Dome Hero Balance must include ${expected}`,
  );
}

const releaseUpdates = domeRelease?.updates || [];
check(releaseUpdates.length >= 3, 'Dome release must include at least 3 System Updates');
for (const update of releaseUpdates) {
  check(Boolean(update.id && update.title?.vi?.trim() && update.title?.en?.trim()), `update ${update.id} title is not bilingual`);
  check(
    Boolean(update.description?.vi?.trim() && update.description?.en?.trim()),
    `update ${update.id} description is not bilingual`,
  );
}

const releaseEvents = domeRelease?.events || [];
check(releaseEvents.length >= 7, `Dome release must include all schedule events, found ${releaseEvents.length}`);
for (const event of releaseEvents) {
  check(Boolean(event.id && event.title?.vi?.trim() && event.title?.en?.trim()), `event ${event.id} title is not bilingual`);
  check(
    Boolean(event.window?.vi?.trim() && event.window?.en?.trim()),
    `event ${event.id} window is not bilingual`,
  );
  check(
    Boolean(event.description?.vi?.trim() && event.description?.en?.trim()),
    `event ${event.id} description is not bilingual`,
  );
  check(
    Boolean(event.rewards?.vi?.trim() && event.rewards?.en?.trim()),
    `event ${event.id} rewards are not bilingual`,
  );
  check(
    !Number.isNaN(Date.parse(`${event.start || ''}:00`)) && !Number.isNaN(Date.parse(`${event.end || ''}:00`)),
    `event ${event.id} has invalid start/end timestamps`,
  );
}
for (const expected of [
  'hero-cultivation-plan',
  'bartering-exchange-store',
  'depths-of-illusion',
  'soul-reverberations',
  'christmas-drop-event',
  'summit-arena-season-20',
  'new-year-check-in',
]) {
  check(
    releaseEvents.some((event) => event.id === expected),
    `Dome Events & Schedule is missing ${expected}`,
  );
}

const bugFixes = domeRelease?.bugFixes || [];
check(bugFixes.length >= 2, 'Dome release must include the bug fixes');
for (const fix of bugFixes) {
  check(Boolean(fix.id && fix.target?.trim()), `bug fix ${fix.id} missing target`);
  check(
    !VI_DIACRITIC_RE.test(fix.target || ''),
    `bug fix target must stay English: ${fix.target}`,
  );
  check(
    Boolean(fix.description?.vi?.trim() && fix.description?.en?.trim()),
    `bug fix ${fix.id} description is not bilingual`,
  );
}

check(
  new Set(releases.map((release) => release.slug)).size === releases.length,
  'releases.json contains duplicate release slugs',
);
for (const release of releases) {
  if (release.heroBanner) {
    check(
      await fileOk(release.heroBanner.image),
      `release ${release.slug} banner image missing: ${release.heroBanner.image}`,
    );
  }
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
  `Common Gear must be the 5 released Tier-2 items, found ${commonSlugs.join(', ')}`,
);
for (const item of equipment) {
  check(item.tier === 1 || item.tier === 2, `equipment item has invalid tier: ${item.slug}`);
  check(
    (item.category === 'unique' && item.tier === 1) || (item.category === 'common' && item.tier === 2),
    `equipment category/tier mismatch: ${item.slug}`,
  );
  const expectedName = EQUIPMENT_ENGLISH_NAMES[item.slug];
  check(Boolean(expectedName), `unexpected equipment item: ${item.slug}`);
  check(item.name === expectedName, `equipment name must be original English: ${item.slug} (found ${item.name})`);
  check(item.nameEn === expectedName, `equipment nameEn mismatch: ${item.slug} (found ${item.nameEn})`);
  check(!VI_DIACRITIC_RE.test(item.name || ''), `equipment proper name has Vietnamese text: ${item.slug}`);
  check(Boolean(item.summary?.trim()) && Boolean(item.summaryEn?.trim()), `missing bilingual summary: ${item.slug}`);
  check(!VI_DIACRITIC_RE.test(item.summaryEn || ''), `Vietnamese text in equipment summaryEn: ${item.slug}`);
  for (const section of item.sections) {
    check(Boolean(section.titleEn?.trim()), `missing English section title: ${item.slug}/${section.title}`);
    check(
      !VI_DIACRITIC_RE.test(section.titleEn || ''),
      `Vietnamese text in equipment titleEn: ${item.slug}/${section.titleEn}`,
    );
    for (const node of section.items) {
      check(Boolean(node.textEn?.trim()), `missing English section text: ${item.slug}/${node.text}`);
      check(
        !VI_DIACRITIC_RE.test(node.textEn || ''),
        `Vietnamese text in equipment textEn: ${item.slug}/${node.textEn}`,
      );
    }
  }
}
for (const slug of UNRELEASED_EQUIPMENT) {
  check(!equipment.some((item) => item.slug === slug), `unreleased Common Gear still present: ${slug}`);
  for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'svg']) {
    check(
      !(await fileExists(path.join(IMAGES_DIR, 'equipment', `${slug}.${ext}`))),
      `unreleased Common Gear image still present: ${slug}.${ext}`,
    );
  }
}
for (const slug of EXCLUDED_EQUIPMENT) {
  check(!equipment.some((item) => item.slug === slug), `excluded / post-Dagon item present: ${slug}`);
}
for (const retiredName of ['Faerie Fire', 'Yasha', 'Kaya', 'Tim Rồng', 'Băng Giáp', 'Thần Lực Dagon']) {
  check(
    !JSON.stringify(equipmentFile).includes(retiredName),
    `retired gear proper name still present in equipment.json: ${retiredName}`,
  );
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

// ---- Guides hub & giftcodes ------------------------------------------------
function foldText(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function validateLocalized(value, label) {
  if (!value || typeof value !== 'object') {
    check(false, `${label}: localized text object required`);
    return;
  }
  const viOk = typeof value.vi === 'string' && value.vi.trim().length > 0;
  const enOk = typeof value.en === 'string' && value.en.trim().length > 0;
  check(viOk, `${label}: missing Vietnamese (vi) text`);
  check(enOk, `${label}: missing English (en) text`);
  if (viOk) check(!CJK_RE.test(value.vi), `${label}: CJK characters found in vi text`);
  if (enOk) {
    check(!CJK_RE.test(value.en), `${label}: CJK characters found in en text`);
    check(
      !VI_DIACRITIC_RE.test(value.en),
      `${label}: Vietnamese diacritics found in en text (${value.en.slice(0, 60)})`,
    );
  }
}

const guides = Array.isArray(guidesFile.guides) ? guidesFile.guides : [];
const codes = Array.isArray(codesFile.codes) ? codesFile.codes : [];
const expectedGuideSlugs = Object.values(EXPECTED_GUIDES).flat();

check(Array.isArray(guidesFile.guides), 'guides.json must expose a guides array');
check(guides.length === 8, `expected 8 guides, found ${guides.length}`);
check(guidesFile.meta?.guideCount === guides.length, 'guides.json meta.guideCount is stale');
check(
  Array.isArray(guidesFile.meta?.categories) &&
    guidesFile.meta.categories.length === 3 &&
    Object.keys(EXPECTED_GUIDES).every((id) =>
      guidesFile.meta.categories.some((category) => category.id === id),
    ),
  'guides.json meta.categories must list newbie, modes and achievements',
);
for (const category of guidesFile.meta?.categories ?? []) {
  check(Object.keys(EXPECTED_GUIDES).includes(category.id), `guides.meta.category: unexpected id ${category.id}`);
  validateLocalized(category.label, `guides.meta.category.${category.id}.label`);
}

const seenGuideSlugs = new Set();
for (const guide of guides) {
  const label = `guides/${guide?.slug || '?'}`;
  check(typeof guide?.slug === 'string' && /^[a-z0-9-]+$/.test(guide.slug), `${label}: invalid slug`);
  check(!seenGuideSlugs.has(guide.slug), `${label}: duplicate slug`);
  seenGuideSlugs.add(guide.slug);
  check(expectedGuideSlugs.includes(guide.slug), `${label}: unexpected guide slug`);
  check(Object.keys(EXPECTED_GUIDES).includes(guide.category), `${label}: invalid category ${guide.category}`);
  check(
    (EXPECTED_GUIDES[guide.category] ?? []).includes(guide.slug),
    `${label}: slug is not assigned to category ${guide.category}`,
  );
  validateLocalized(guide.title, `${label}.title`);
  validateLocalized(guide.summary, `${label}.summary`);
  const expectedBlockId = EXPECTED_GUIDE_BLOCKS[guide.slug];
  if (expectedBlockId) {
    check(guide.notionBlockId === expectedBlockId, `${label}: notionBlockId mismatch`);
  } else {
    check(!guide.notionBlockId, `${label}: unexpected notionBlockId`);
  }
  check(Array.isArray(guide.sections) && guide.sections.length > 0, `${label}: must have sections`);

  const seenSectionIds = new Set();
  let hasBossRoster = false;
  for (const section of guide.sections ?? []) {
    const sLabel = `${label}#${section?.id || '?'}`;
    check(typeof section?.id === 'string' && /^[a-z0-9-]+$/.test(section.id), `${sLabel}: invalid section id`);
    check(!seenSectionIds.has(section.id), `${sLabel}: duplicate section id`);
    seenSectionIds.add(section.id);
    validateLocalized(section.heading, `${sLabel}.heading`);
    check(Array.isArray(section.blocks) && section.blocks.length > 0, `${sLabel}: must have blocks`);
    for (const [blockIndex, block] of (section.blocks ?? []).entries()) {
      const bLabel = `${sLabel}.blocks[${blockIndex}]`;
      if (!block || typeof block !== 'object') {
        check(false, `${bLabel}: invalid block`);
        continue;
      }
      if (block.kind === 'paragraph') {
        validateLocalized(block.text, `${bLabel}.text`);
      } else if (block.kind === 'bullets' || block.kind === 'numbered') {
        check(Array.isArray(block.items) && block.items.length > 0, `${bLabel}: items required`);
        for (const [i, item] of (block.items ?? []).entries()) validateLocalized(item, `${bLabel}.items[${i}]`);
      } else if (block.kind === 'table') {
        check(Array.isArray(block.headers) && block.headers.length > 0, `${bLabel}: headers required`);
        check(Array.isArray(block.rows) && block.rows.length > 0, `${bLabel}: rows required`);
        for (const [i, cell] of (block.headers ?? []).entries()) validateLocalized(cell, `${bLabel}.headers[${i}]`);
        for (const [r, row] of (block.rows ?? []).entries()) {
          check(
            Array.isArray(row) && row.length === (block.headers ?? []).length,
            `${bLabel}.rows[${r}]: column count mismatch`,
          );
          for (const [c, cell] of (row ?? []).entries()) validateLocalized(cell, `${bLabel}.rows[${r}][${c}]`);
        }
      } else if (block.kind === 'callout') {
        check(block.tone === 'amber' || block.tone === 'teal', `${bLabel}: invalid callout tone`);
        validateLocalized(block.text, `${bLabel}.text`);
        if (block.title !== undefined) validateLocalized(block.title, `${bLabel}.title`);
      } else if (block.kind === 'cards' || block.kind === 'steps') {
        check(Array.isArray(block.items) && block.items.length > 0, `${bLabel}: items required`);
        for (const [i, item] of (block.items ?? []).entries()) {
          validateLocalized(item?.title, `${bLabel}.items[${i}].title`);
          validateLocalized(item?.text, `${bLabel}.items[${i}].text`);
        }
      } else if (block.kind === 'boss-roster') {
        hasBossRoster = true;
      } else {
        check(false, `${bLabel}: unknown block kind ${block.kind}`);
      }
    }
  }

  if (guide.slug === 'eternal-dream') {
    check(hasBossRoster, 'guides/eternal-dream: must contain a boss-roster block');
    check(bosses.length === 12, 'guides/eternal-dream: bosses.json must expose 12 bosses');
  } else {
    check(!hasBossRoster, `${label}: boss-roster block is only allowed in eternal-dream`);
  }
}
check(
  seenGuideSlugs.size === expectedGuideSlugs.length && expectedGuideSlugs.every((slug) => seenGuideSlugs.has(slug)),
  `guides.json must contain exactly: ${expectedGuideSlugs.join(', ')}`,
);

check(Array.isArray(codesFile.codes), 'codes.json must expose a codes array');
check(codes.length === EXPECTED_CODES.length, `expected ${EXPECTED_CODES.length} giftcodes, found ${codes.length}`);
check(codesFile.meta?.count === codes.length, 'codes.json meta.count is stale');
check(codesFile.meta?.notionBlockId === CODE_BLOCK_ID, 'codes.json meta.notionBlockId mismatch');

const seenCodes = new Set();
for (const entry of codes) {
  const label = `codes/${entry?.code || '?'}`;
  check(typeof entry?.code === 'string' && /^[a-z0-9]{4,}$/i.test(entry.code), `${label}: invalid code format`);
  check(!seenCodes.has(entry.code), `${label}: duplicate code`);
  seenCodes.add(entry.code);
  check(EXPECTED_CODES.includes(entry.code), `${label}: unexpected code`);
  check(CODE_STATUSES.includes(entry.status), `${label}: invalid status ${entry.status}`);
  validateLocalized(entry.note, `${label}.note`);
}
check(EXPECTED_CODES.every((code) => seenCodes.has(code)), 'codes.json is missing expected giftcodes');
check(
  Array.isArray(codesFile.redeemSteps) && codesFile.redeemSteps.length >= 3,
  'codes.json: redeemSteps must describe how to redeem in game',
);
for (const [index, step] of (codesFile.redeemSteps ?? []).entries()) {
  validateLocalized(step?.title, `codes.redeemSteps[${index}].title`);
  validateLocalized(step?.text, `codes.redeemSteps[${index}].text`);
}

const guidesCorpus = foldText(JSON.stringify([guidesFile, codesFile]));
for (const term of [...FORBIDDEN_GLOBAL_TERMS, ...FORBIDDEN_GLOBAL_TERMS_EN]) {
  check(
    !guidesCorpus.includes(foldText(term)),
    `forbidden Global exclusion term found in guides.json / codes.json: ${term}`,
  );
}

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
  !CJK_RE.test(JSON.stringify([heroesFile, scheduleFile, equipmentFile, bossesFile, releasesFile, guidesFile, codesFile])),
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
  `Data check passed: ${heroes.length} Global heroes (${releasedHeroes.length} released up to Dome, cutoff ${HERO_CUTOFF_DATE} + ${upcomingHeroes.length} upcoming Morphling); ` +
    `${equipment.length} gear items (${uniqueSlugs.length} Unique + ${commonSlugs.length} Common); ` +
    `${releases.length} curated releases (${currentReleases.length} live / ${upcomingReleases.length} upcoming, 0 pre-Dome archive: Morphling upcoming Jan 4 2027, Dome live Dec 14 2026); ` +
    `${bosses.length} bosses (${bossJpg} Notion portraits + ${bossSvg} bespoke SVG); ` +
    `no Divine Staff data; ${guides.length} bilingual guides (3 categories) + ${codes.length} giftcodes; all local artwork present; 0 CJK.`,
);
