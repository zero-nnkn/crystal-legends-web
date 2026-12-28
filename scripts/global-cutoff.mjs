/**
 * Global server cutoff rules (owner-approved final spec, v2).
 *
 * Hero roster: keep base/launch heroes + post-launch heroes released on or
 * before 2025-11-04 (Dome & Morphling). Remove the 17 CN-future heroes whose
 * limited window starts after that date.
 *
 * Mythic equipment: keep only the first 7 Tier-1 items up to Dagon.
 *
 * Awakening: only Zeus and Doomsday Envoy carry the next-patch awakening tag;
 * CN awakening previews are stripped from every other hero so they are never
 * presented as active Global content.
 */

export const HERO_CUTOFF_DATE = '2025-11-04';

export const LATEST_HERO_SLUGS = ['dome'];
export const NEXT_WEEK_HERO_SLUGS = ['morphling'];
export const NEXT_PATCH_AWAKENING_SLUGS = ['zeus', 'doomsday-envoy'];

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

// 6 unreleased CN items after Dagon (excluded together with every Tier-2 item
// because the roster cutoff keeps ONLY the first 7 Tier-1 items).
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

/**
 * Apply every Global cutoff rule to raw Notion-synced collections.
 * Returns brand-new arrays; the inputs are not mutated.
 */
export function applyGlobalCutoff({ heroes, schedule, equipment, staffs }) {
  const removedSlugs = new Set(REMOVED_HERO_SLUGS);

  const keptSchedule = schedule
    .filter((entry) => {
      if (!entry.limitedStart) return true;
      if (entry.limitedStart > HERO_CUTOFF_DATE) return false;
      if (entry.heroSlug && removedSlugs.has(entry.heroSlug)) return false;
      return true;
    })
    .map((entry) => ({ ...entry }));

  const scheduleByHero = new Map(
    keptSchedule.filter((entry) => entry.heroSlug).map((entry) => [entry.heroSlug, entry]),
  );

  const keptHeroes = heroes
    .filter((hero) => !isRemovedHero(hero))
    .map((hero) => {
      const entry = scheduleByHero.get(hero.slug) ?? null;
      const tags = (hero.tags || []).filter(
        (tag) => tag !== 'awakening' && tag !== 'latest' && tag !== 'next-week' && tag !== 'next-patch-awakening',
      );
      if (LATEST_HERO_SLUGS.includes(hero.slug)) tags.push('latest');
      if (NEXT_WEEK_HERO_SLUGS.includes(hero.slug)) tags.push('next-week');
      const hasNextPatchAwakening = NEXT_PATCH_AWAKENING_SLUGS.includes(hero.slug);
      if (hasNextPatchAwakening) tags.push('next-patch-awakening');
      tags.sort();

      return {
        ...hero,
        tags,
        // Pre-release CN awakening previews are kept only for the two heroes
        // confirmed for the next Global patch (Zeus & Doomsday Envoy).
        awakening: hasNextPatchAwakening ? hero.awakening || [] : [],
        startDate: entry?.limitedStart || null,
      };
    });

  const keptSlugs = new Set(keptHeroes.map((hero) => hero.slug));

  const orderedEquipment = KEPT_EQUIPMENT_SLUGS.map((slug) => equipment.find((item) => item.slug === slug)).filter(
    Boolean,
  );

  const keptStaffs = staffs.map((staff) => ({
    ...staff,
    heroSlug: staff.heroSlug && keptSlugs.has(staff.heroSlug) ? staff.heroSlug : null,
  }));

  return {
    heroes: keptHeroes,
    schedule: keptSchedule,
    equipment: orderedEquipment,
    staffs: keptStaffs,
    summary: {
      removedHeroes: heroes.length - keptHeroes.length,
      removedSchedule: schedule.length - keptSchedule.length,
      removedEquipment: equipment.length - orderedEquipment.length,
    },
  };
}

/** Group metadata that every data file can quote. */
export const CUTOFF_META = {
  heroCutoffDate: HERO_CUTOFF_DATE,
  latestHeroes: LATEST_HERO_SLUGS,
  nextWeekHeroes: NEXT_WEEK_HERO_SLUGS,
  nextPatchAwakening: NEXT_PATCH_AWAKENING_SLUGS,
  equipmentCutoff: 'dagon',
  removedCnHeroes: REMOVED_HERO_NAMES.length,
  removedPostDagonItems: EXCLUDED_POST_DAGON_SLUGS.length,
};
