import { equipmentItems, heroes } from './data';
import type { EquipmentItem, Hero } from './types';

export type TierKey = 'T0' | 'T0.5' | 'T1' | 'T2' | 'T3';
export type TierAssignments = Partial<Record<TierKey, string[]>>;

export const TIER_KEYS: TierKey[] = ['T0', 'T0.5', 'T1', 'T2', 'T3'];

/**
 * Owner-approved Default Hero PvP Tier List (40 meta heroes, O2).
 *
 * Slugs match src/data/heroes.json exactly. Within each tier, heroes are
 * listed strongest first from left to right. Every other hero (including
 * upcoming Morphling) stays in the unranked pool below the board.
 */
export const DEFAULT_HERO_PVP_TIER_SLUGS: Record<TierKey, string[]> = {
  T0: ['sorcerer', 'dark-raven', 'slaughterflower', 'frost-dragon', 'sanguine', 'phantom-assassin'],
  'T0.5': ['centaur', 'white-tiger', 'mammoth', 'doomsday-envoy', 'vulcano', 'dome', 'little'],
  T1: ['dark-savant', 'sand-lord', 'chaos-knight', 'spectre', 'axe-monarch', 'bounty-hunter'],
  T2: [
    'dark-prophet',
    'icy',
    'explosive-expert',
    'dark-knight',
    'shadow',
    'medusa',
    'bone-monarch',
    'gemini',
    'electric-soul',
    'divine-bull',
    'crimson-count',
    'bugsy',
    'branco-bull',
    'selena',
    'serpent',
  ],
  T3: ['valkyrie', 'grim', 'storm-spirit', 'mecha-racoon', 'swiftwind', 'sorceress-dragon'],
};

export const GEAR_STAR_LEVELS = ['3', '4', '5'] as const;
export type GearStarLevel = (typeof GEAR_STAR_LEVELS)[number];

/**
 * Official Default Gear Tier Lists (PvP O2 — 12 items) for each
 * Unique Gear star breakpoint. Common Gear is always evaluated at 5★.
 *
 * Slugs match src/data/equipment.json exactly. Within each tier, items are
 * listed strongest first from left to right.
 */
export const DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
  '3': {
    T0: ['maelstrom'],
    'T0.5': ['oblivion-staff', 'falcon-blade', 'manta-style', 'blade-mail'],
    T1: ['heart-of-tarrasque', 'dagon', 'shiva-s-guard', 'sange'],
    T2: ['vanguard'],
    T3: ['radiance', 'veil-of-discord'],
  },
  '4': {
    T0: ['maelstrom'],
    'T0.5': ['dagon', 'heart-of-tarrasque', 'manta-style'],
    T1: ['oblivion-staff', 'falcon-blade', 'shiva-s-guard', 'blade-mail', 'sange'],
    T2: ['vanguard', 'radiance'],
    T3: ['veil-of-discord'],
  },
  '5': {
    T0: ['maelstrom', 'dagon', 'manta-style'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['oblivion-staff', 'falcon-blade', 'radiance', 'sange'],
    T2: ['blade-mail', 'vanguard'],
    T3: ['veil-of-discord'],
  },
};

/**
 * Previous v2 revision of the official boards, kept so unmodified saved
 * defaults can be refreshed to the current v3 rankings while custom
 * boards survive.
 */
export const PREVIOUS_DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
  '3': {
    T0: ['maelstrom'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['oblivion-staff', 'falcon-blade', 'dagon', 'sange', 'vanguard'],
    T2: ['manta-style', 'blade-mail'],
    T3: ['radiance', 'veil-of-discord'],
  },
  '4': {
    T0: ['maelstrom'],
    'T0.5': ['dagon', 'heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['manta-style', 'oblivion-staff', 'falcon-blade', 'sange', 'vanguard'],
    T2: ['blade-mail', 'radiance'],
    T3: ['veil-of-discord'],
  },
  '5': {
    T0: ['maelstrom', 'dagon', 'manta-style'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['oblivion-staff', 'falcon-blade', 'radiance', 'sange', 'blade-mail'],
    T2: ['vanguard'],
    T3: ['veil-of-discord'],
  },
};

/**
 * Older v1 revision of the official boards (also the original 4★ default
 * before per-star keys existed), kept for the same refresh-on-load migration.
 */
export const LEGACY_DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
  '3': {
    T0: ['maelstrom'],
    'T0.5': ['heart-of-tarrasque', 'oblivion-staff', 'falcon-blade'],
    T1: ['sange', 'dagon', 'manta-style', 'blade-mail'],
    T2: ['shiva-s-guard', 'vanguard', 'radiance'],
    T3: ['veil-of-discord'],
  },
  '4': {
    T0: ['maelstrom'],
    'T0.5': ['dagon', 'heart-of-tarrasque', 'manta-style'],
    T1: ['shiva-s-guard', 'oblivion-staff', 'falcon-blade', 'sange'],
    T2: ['blade-mail', 'vanguard', 'radiance'],
    T3: ['veil-of-discord'],
  },
  '5': {
    T0: ['maelstrom', 'dagon', 'manta-style'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['oblivion-staff', 'falcon-blade', 'sange', 'blade-mail'],
    T2: ['vanguard', 'radiance'],
    T3: ['veil-of-discord'],
  },
};

/** Backwards-compatible export for the current 4★ board. */
export const DEFAULT_GEAR_TIER_SLUGS = DEFAULT_GEAR_TIER_SLUGS_BY_STAR['4'];

function assignmentsFromSlugBoard(
  slugBoard: Record<TierKey, string[]>,
  items: Array<Pick<EquipmentItem | Hero, 'id' | 'slug'>>,
): TierAssignments {
  const idBySlug = new Map(items.map((item) => [item.slug, item.id]));
  const out: TierAssignments = {};
  for (const tier of TIER_KEYS) {
    const ids = slugBoard[tier]
      .map((slug) => idBySlug.get(slug))
      .filter((id): id is string => Boolean(id));
    if (ids.length > 0) out[tier] = ids;
  }
  return out;
}

export function defaultHeroPvpAssignments(heroList: Hero[] = heroes): TierAssignments {
  return assignmentsFromSlugBoard(DEFAULT_HERO_PVP_TIER_SLUGS, heroList);
}

export function defaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function previousDefaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(PREVIOUS_DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function legacyDefaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function matchesGearAssignments(a: TierAssignments, b: TierAssignments): boolean {
  return TIER_KEYS.every((tier) => {
    const left = a[tier] ?? [];
    const right = b[tier] ?? [];
    return left.length === right.length && left.every((id, index) => id === right[index]);
  });
}

export function isEmptyAssignments(assignments: TierAssignments): boolean {
  return TIER_KEYS.every((tier) => !(assignments[tier]?.length));
}
