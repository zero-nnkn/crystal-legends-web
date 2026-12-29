/**
 * Global server cutoff rules (owner-approved final spec, v2.1).
 *
 * Hero roster: keep base/launch heroes + post-launch heroes released on or
 * before 2025-11-04 (up to Dome), plus the spoiled upcoming hero Morphling
 * published with `upcoming: true` and its full skill kit. The 17 CN-future
 * heroes and the 4 unreleased heroes (Eye of Watcher, Golem, Thorn,
 * Spider Maiden) stay out of heroes.json, artwork and UI data.
 *
 * Tags: no pre-release tags ("latest", "next-week", "next-patch-awakening")
 * or awakening previews are kept on hero records. Upcoming awakenings are
 * unconfirmed (Zeus & Doomsday Envoy are not officially confirmed yet), so
 * no awakening teaser data is published on hero or release records.
 *
 * Equipment: keep the 7 Unique Gear items (Tier 1 up to Dagon) plus the 5
 * released Common Gear items (Tier 2). Unreleased Common Gear
 * (Faerie Fire, Yasha, Kaya) and items after Dagon stay excluded.
 *
 * Divine Staffs are not released in Crystal Legends Global yet, so no staff
 * dataset is produced.
 */
import { HERO_INITIAL_STARS, HERO_POSITIONS } from './hero-meta.mjs';

export const HERO_CUTOFF_DATE = '2025-11-04';

export const LATEST_HERO_SLUGS = ['dome'];
export const NEXT_WEEK_HERO_SLUGS = ['morphling'];
// Unconfirmed awakening teasers (Zeus & Doomsday Envoy) are not published
// until the owner confirms them officially.
export const NEXT_PATCH_AWAKENING_SLUGS = [];

/** Upcoming heroes published on /heroes with `upcoming: true` (not released yet). */
export const UPCOMING_HERO_SLUGS = ['morphling'];

// The 17 CN-future heroes whose schedule window starts after 2025-11-04.
export const REMOVED_HERO_SLUGS = [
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

export const REMOVED_HERO_NAMES = [
  'Weaver',
  'Abyss Lord',
  'Swordmaster Kenshin',
  'Chen',
  'Earth Spirit',
  'Puppet Butcher',
  'Jim',
  'Gyrocopter',
  'Naix',
  'Phantom Assassin Reverse Blade',
  'Roshan',
  'Visage',
  'Legion Commander',
  'Batrider',
  'Flame Lizard',
  'Lina Nirvana',
  'Black Dragon',
];

// Owner spot-check: 4 unreleased heroes are excluded from Global data, images
// and UI entirely (not part of the released 110-hero roster).
export const UNRELEASED_HERO_SLUGS = ['eye-of-watcher', 'golem', 'thorn', 'spider-maiden'];
export const UNRELEASED_HERO_NAMES = ['Eye of Watcher', 'Golem', 'Thorn', 'Spider Maiden'];

// Owner spot-check star corrections that always win over the base hero map
// (scripts/hero-meta.mjs) when syncing: Bone Archer starts at 3 stars.
export const HERO_STAR_OVERRIDES = {
  'bone-archer': 3,
};

// First 7 Tier-1 mythic items, ending at Dagon (Thần Lực Dagon).
export const KEPT_EQUIPMENT_SLUGS = [
  'heart-of-tarrasque',
  'shiva-s-guard',
  'manta-style',
  'blade-mail',
  'radiance',
  'maelstrom',
  'dagon',
];

// The 5 released Tier-2 items are Common Gear. They live alongside Unique Gear.
export const COMMON_EQUIPMENT_SLUGS = [
  'vanguard',
  'veil-of-discord',
  'oblivion-staff',
  'falcon-blade',
  'sange',
];

// Unreleased Common Gear (v2.2 owner rule): excluded from data, images and UI.
export const UNRELEASED_EQUIPMENT_SLUGS = [
  'faerie-fire',
  'yasha',
  'kaya',
];

// 6 unreleased CN items after Dagon (the roster cutoff keeps ONLY the first
// 7 Tier-1 Unique Gear items up to Dagon).
export const EXCLUDED_POST_DAGON_SLUGS = [
  'ghost-scepter',
  'desolator',
  'scythe-of-vyse',
  'orchid-malevolence',
  'butterfly',
  'crimson-guard',
];

/** Loose name match for the 17 CN-future heroes (handles suffix variants). */
function isRemovedHero(hero) {
  if (REMOVED_HERO_SLUGS.includes(hero.slug)) return true;
  const name = String(hero.name || '')
    .replace(/\s*[-–—·]\s*(?:S[A-Za-z]{2,4})$/i, '')
    .replace(/\s*·\s*Nirvana$/i, ' Nirvana')
    .replace(/\s+Reverse Blade$/i, ' Reverse Blade')
    .trim()
    .toLowerCase();
  return REMOVED_HERO_NAMES.some((removed) => removed.toLowerCase() === name);
}

/** Exact/loose match for the 4 unreleased heroes removed by owner review. */
function isUnreleasedHero(hero) {
  if (UNRELEASED_HERO_SLUGS.includes(hero.slug)) return true;
  const name = String(hero.name || '').trim().toLowerCase();
  return UNRELEASED_HERO_NAMES.some((unreleased) => unreleased.toLowerCase() === name);
}

/**
 * Apply every Global cutoff rule to raw Notion-synced collections.
 * Returns brand-new arrays; the inputs are not mutated.
 */
export function applyGlobalCutoff({ heroes, schedule, equipment }) {
  const removedSlugs = new Set(REMOVED_HERO_SLUGS);
  const upcomingSlugs = new Set(UPCOMING_HERO_SLUGS);
  const unreleasedSlugs = new Set(UNRELEASED_HERO_SLUGS);
  const unreleasedEquipmentSlugs = new Set(UNRELEASED_EQUIPMENT_SLUGS);

  const keptSchedule = schedule
    .filter((entry) => {
      if (!entry.limitedStart) return true;
      if (entry.limitedStart > HERO_CUTOFF_DATE) return false;
      if (entry.heroSlug && removedSlugs.has(entry.heroSlug)) return false;
      if (entry.heroSlug && unreleasedSlugs.has(entry.heroSlug)) return false;
      return true;
    })
    .map((entry) => ({ ...entry }));

  const scheduleByHero = new Map(
    keptSchedule.filter((entry) => entry.heroSlug).map((entry) => [entry.heroSlug, entry]),
  );

  const keptHeroes = heroes
    .filter(
      (hero) =>
        !isRemovedHero(hero) &&
        !isUnreleasedHero(hero) &&
        !unreleasedSlugs.has(hero.slug),
    )
    .map((hero) => {
      const isUpcoming = upcomingSlugs.has(hero.slug);
      const entry = scheduleByHero.get(hero.slug) ?? null;
      const tags = (hero.tags || []).filter(
        (tag) =>
          tag !== 'awakening' &&
          tag !== 'latest' &&
          tag !== 'next-week' &&
          tag !== 'next-patch-awakening' &&
          tag !== 'divine-staff',
      );
      tags.sort();

      return {
        ...hero,
        ...(isUpcoming ? { upcoming: true } : {}),
        tags,
        position: HERO_POSITIONS[hero.slug] ?? hero.position ?? null,
        initialStars:
          HERO_STAR_OVERRIDES[hero.slug] ??
          HERO_INITIAL_STARS[hero.slug] ??
          hero.initialStars ??
          null,
        // Upcoming heroes publish no awakening preview (null) until the
        // owner confirms them; released heroes keep an empty awakening list.
        awakening: isUpcoming ? null : [],
        // Keep upcoming heroes out of the released limited-window timeline.
        startDate: isUpcoming ? null : entry?.limitedStart || null,
      };
    });

  const uniqueEquipment = KEPT_EQUIPMENT_SLUGS.map((slug) =>
    equipment.find((item) => item.slug === slug),
  )
    .filter((item) => item && !unreleasedEquipmentSlugs.has(item.slug))
    .map((item) => ({ ...item, category: 'unique' }));
  const commonEquipment = COMMON_EQUIPMENT_SLUGS.map((slug) =>
    equipment.find((item) => item.slug === slug),
  )
    .filter((item) => item && !unreleasedEquipmentSlugs.has(item.slug))
    .map((item) => ({ ...item, category: 'common' }));
  const orderedEquipment = [...uniqueEquipment, ...commonEquipment];

  return {
    heroes: keptHeroes,
    schedule: keptSchedule,
    equipment: orderedEquipment,
    summary: {
      removedHeroes: heroes.length - keptHeroes.length,
      includedUpcomingHeroes: upcomingSlugs.size,
      removedSchedule: schedule.length - keptSchedule.length,
      removedEquipment: equipment.length - orderedEquipment.length,
    },
  };
}

/** Group metadata that every data file can quote. */
export const CUTOFF_META = {
  heroCutoffDate: HERO_CUTOFF_DATE,
  latestHeroes: LATEST_HERO_SLUGS,
  upcomingHeroes: UPCOMING_HERO_SLUGS,
  upcomingAwakening: NEXT_PATCH_AWAKENING_SLUGS,
  equipmentCutoff: 'dagon',
  uniqueGear: KEPT_EQUIPMENT_SLUGS.length,
  commonGear: COMMON_EQUIPMENT_SLUGS.length,
  unreleasedCommonGear: UNRELEASED_EQUIPMENT_SLUGS.length,
  removedCnHeroes: REMOVED_HERO_NAMES.length,
  removedUnreleasedHeroes: UNRELEASED_HERO_SLUGS.length,
  removedPostDagonItems: EXCLUDED_POST_DAGON_SLUGS.length,
};
