import { equipmentItems, heroes } from './data';
import type { EquipmentItem, Hero } from './types';

export type TierKey = 'T0' | 'T0.5' | 'T1' | 'T2' | 'T3';
export type PveTierKey = 'core' | 'frequent' | 'situational';
export type BoardTierKey = TierKey | PveTierKey;
export type TierAssignments = Partial<Record<TierKey, string[]>>;
export type BoardAssignments = Partial<Record<BoardTierKey, string[]>>;

export const TIER_KEYS: TierKey[] = ['T0', 'T0.5', 'T1', 'T2', 'T3'];
/**
 * Per-board "last updated" ISO dates for the official Default Tier Lists.
 * Keep these in sync whenever a default board is revised so readers can see
 * the freshness of each ranking at a glance.
 */
export const TIER_DEFAULTS_UPDATED_AT = {
  heroPvp: '2026-12-30',
  heroEternalDream: '2026-12-30',
  heroIllusoryTower: '2026-12-30',
  gear: '2027-01-01',
} as const;

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/**
 * Formats an ISO calendar date (`yyyy-mm-dd`) for the Tier List updated pill.
 * VI -> `dd/mm/yyyy`; EN -> `MMM d, yyyy` (pure ASCII, no Vietnamese diacritics).
 */
export function formatTierUpdatedDate(iso: string, lang: 'vi' | 'en'): string {
  const [year, month, day] = iso.split('-');
  const monthIndex = Number(month) - 1;
  if (lang === 'vi') return `${day}/${month}/${year}`;
  return `${EN_MONTHS[monthIndex] ?? month} ${Number(day)}, ${year}`;
}
/**
 * 3-row PvE frequency structure shared by the Eternal Dream and Illusory
 * Tower hero boards. PvP and Gear keep using TIER_KEYS.
 */
export const PVE_TIER_KEYS: PveTierKey[] = ['core', 'frequent', 'situational'];

/**
 * Owner-finalized Default Eternal Dream Tier List (17 heroes, O2).
 *
 * Slugs match src/data/heroes.json exactly. Within each tier, heroes are
 * sorted A -> Z by English display name.
 */
export const DEFAULT_ETERNAL_DREAM_TIER_SLUGS: Record<PveTierKey, string[]> = {
  core: ['chaos-knight', 'frost-dragon', 'serpent', 'venom-dragon'],
  frequent: ['apespear', 'doomsday-envoy', 'electric-soul', 'mecha-racoon', 'sorcerer'],
  situational: [
    'beast-king',
    'dark-knight',
    'dark-raven',
    'gemini',
    'sanguine',
    'swordmaster',
    'troll',
    'zeus',
  ],
};

/**
 * Owner-finalized Default Illusory Tower Tier List (15 heroes, O2).
 *
 * Slugs match src/data/heroes.json exactly. Within each tier, heroes are
 * sorted A -> Z by English display name.
 */
export const DEFAULT_ILLUSORY_TOWER_TIER_SLUGS: Record<PveTierKey, string[]> = {
  core: ['sand-lord', 'spectre', 'white-tiger'],
  frequent: [
    'grim',
    'lich-queen',
    'mecha-racoon',
    'selena',
    'shadow',
    'shadow-fiend',
    'swiftwind',
    'vulcano',
    'zeus',
  ],
  situational: ['phantom-assassin', 'queen-of-pain', 'swordmaster'],
};

/**
 * Previous v1 revision of the official Eternal Dream board (14 heroes, O2).
 * Kept so unmodified saved defaults or empty v1 boards can be refreshed to the
 * current 17-hero A -> Z default while custom boards survive.
 */
export const LEGACY_DEFAULT_ETERNAL_DREAM_TIER_SLUGS: Record<PveTierKey, string[]> = {
  core: [
    'chaos-knight',
    'doomsday-envoy',
    'electric-soul',
    'frost-dragon',
    'serpent',
    'venom-dragon',
  ],
  frequent: ['mecha-racoon', 'silencer', 'sorcerer'],
  situational: ['dark-raven', 'soul-guard', 'troll', 'versatile-knight', 'zeus'],
};

/**
 * Owner-finalized Default Hero PvP Tier List (41 meta heroes, O2).
 *
 * Slugs match src/data/heroes.json exactly. Within each tier, heroes are
 * sorted A -> Z by English display name. Every other hero (including
 * upcoming Morphling) stays in the unranked pool below the board.
 */
export const DEFAULT_HERO_PVP_TIER_SLUGS: Record<TierKey, string[]> = {
  T0: ['dark-raven', 'frost-dragon', 'phantom-assassin', 'slaughterflower'],
  'T0.5': ['doomsday-envoy', 'little', 'sanguine', 'sorcerer', 'vulcano', 'white-tiger'],
  T1: ['axe-monarch', 'centaur', 'chaos-knight', 'dark-savant', 'dome', 'gemini', 'mammoth', 'spectre'],
  T2: [
    'bone-monarch',
    'branco-bull',
    'bugsy',
    'electric-soul',
    'enchantress',
    'explosive-expert',
    'medusa',
    'sand-lord',
    'selena',
    'serpent',
    'shadow',
  ],
  T3: [
    'blue-doom',
    'bounty-hunter',
    'brewmaster',
    'dark-knight',
    'dark-prophet',
    'grim',
    'icy',
    'necromancer',
    'queen-of-pain',
    'storm-bear',
    'swiftwind',
    'valkyrie',
  ],
};

/**
 * Previous v3 revision of the official Hero PvP board (41 heroes, A -> Z,
 * with Dark Prophet in T2). Kept so unmodified saved defaults can be refreshed
 * to the current v4 board while custom boards survive.
 */
export const PREVIOUS_DEFAULT_HERO_PVP_TIER_SLUGS: Record<TierKey, string[]> = {
  T0: ['dark-raven', 'frost-dragon', 'phantom-assassin', 'slaughterflower'],
  'T0.5': ['doomsday-envoy', 'little', 'sanguine', 'sorcerer', 'vulcano', 'white-tiger'],
  T1: ['axe-monarch', 'centaur', 'chaos-knight', 'dark-savant', 'dome', 'gemini', 'mammoth', 'spectre'],
  T2: [
    'bone-monarch',
    'branco-bull',
    'bugsy',
    'dark-prophet',
    'electric-soul',
    'enchantress',
    'explosive-expert',
    'medusa',
    'sand-lord',
    'selena',
    'serpent',
    'shadow',
  ],
  T3: [
    'blue-doom',
    'bounty-hunter',
    'brewmaster',
    'dark-knight',
    'grim',
    'icy',
    'necromancer',
    'queen-of-pain',
    'storm-bear',
    'swiftwind',
    'valkyrie',
  ],
};

/**
 * Older v2 revision of the official Hero PvP board (40 heroes, A -> Z, without
 * Storm Bear). Kept for the same refresh-on-load migration.
 */
export const LEGACY_V2_DEFAULT_HERO_PVP_TIER_SLUGS: Record<TierKey, string[]> = {
  T0: ['dark-raven', 'frost-dragon', 'phantom-assassin', 'slaughterflower'],
  'T0.5': ['doomsday-envoy', 'little', 'sanguine', 'sorcerer', 'vulcano', 'white-tiger'],
  T1: ['axe-monarch', 'centaur', 'chaos-knight', 'dark-savant', 'dome', 'gemini', 'mammoth', 'spectre'],
  T2: [
    'bone-monarch',
    'branco-bull',
    'bugsy',
    'dark-prophet',
    'electric-soul',
    'enchantress',
    'explosive-expert',
    'medusa',
    'sand-lord',
    'selena',
    'serpent',
    'shadow',
  ],
  T3: [
    'blue-doom',
    'bounty-hunter',
    'brewmaster',
    'dark-knight',
    'grim',
    'icy',
    'queen-of-pain',
    'swiftwind',
    'valkyrie',
  ],
};

/**
 * Older v1 revision of the official Hero PvP board (40 heroes, strongest
 * first). Kept for the same refresh-on-load migration.
 */
export const LEGACY_DEFAULT_HERO_PVP_TIER_SLUGS: Record<TierKey, string[]> = {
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
 * sorted A -> Z by the official Crystal Legends Global display name.
 */
export const DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
  '3': {
    T0: ['maelstrom'],
    'T0.5': ['falcon-blade', 'manta-style', 'blade-mail', 'oblivion-staff'],
    T1: ['sange', 'dagon', 'heart-of-tarrasque', 'shiva-s-guard'],
    T2: ['vanguard'],
    T3: ['veil-of-discord', 'radiance'],
  },
  '4': {
    T0: ['maelstrom'],
    'T0.5': ['dagon', 'heart-of-tarrasque', 'manta-style'],
    T1: ['sange', 'falcon-blade', 'shiva-s-guard', 'blade-mail', 'oblivion-staff'],
    T2: ['radiance', 'vanguard'],
    T3: ['veil-of-discord'],
  },
  '5': {
    T0: ['dagon', 'manta-style', 'maelstrom'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['sange', 'falcon-blade', 'radiance', 'oblivion-staff'],
    T2: ['blade-mail', 'vanguard'],
    T3: ['veil-of-discord'],
  },
};

/**
 * Previous v4 revision of the official boards (sorted by the old Dota names),
 * kept so unmodified saved defaults can be refreshed to the current v5
 * official Global-name A -> Z rankings while custom boards survive.
 */
export const PREVIOUS_DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
  '3': {
    T0: ['maelstrom'],
    'T0.5': ['blade-mail', 'falcon-blade', 'manta-style', 'oblivion-staff'],
    T1: ['dagon', 'heart-of-tarrasque', 'sange', 'shiva-s-guard'],
    T2: ['vanguard'],
    T3: ['radiance', 'veil-of-discord'],
  },
  '4': {
    T0: ['maelstrom'],
    'T0.5': ['dagon', 'heart-of-tarrasque', 'manta-style'],
    T1: ['blade-mail', 'falcon-blade', 'oblivion-staff', 'sange', 'shiva-s-guard'],
    T2: ['radiance', 'vanguard'],
    T3: ['veil-of-discord'],
  },
  '5': {
    T0: ['dagon', 'maelstrom', 'manta-style'],
    'T0.5': ['heart-of-tarrasque', 'shiva-s-guard'],
    T1: ['falcon-blade', 'oblivion-staff', 'radiance', 'sange'],
    T2: ['blade-mail', 'vanguard'],
    T3: ['veil-of-discord'],
  },
};

/**
 * Older v3 revision of the official boards, kept for the same
 * refresh-on-load migration.
 */
export const LEGACY_V3_DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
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
 * Older v2 revision of the official boards, kept for the same
 * refresh-on-load migration.
 */
export const LEGACY_V2_DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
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

function assignmentsFromSlugBoard<K extends BoardTierKey = TierKey>(
  slugBoard: Record<K, string[]>,
  items: Array<Pick<EquipmentItem | Hero, 'id' | 'slug'>>,
  tierKeys: readonly K[] = TIER_KEYS as unknown as readonly K[],
): Partial<Record<K, string[]>> {
  const idBySlug = new Map(items.map((item) => [item.slug, item.id]));
  const out: Partial<Record<K, string[]>> = {};
  for (const tier of tierKeys) {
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

export function previousDefaultHeroPvpAssignments(heroList: Hero[] = heroes): TierAssignments {
  return assignmentsFromSlugBoard(PREVIOUS_DEFAULT_HERO_PVP_TIER_SLUGS, heroList);
}

export function legacyV2DefaultHeroPvpAssignments(heroList: Hero[] = heroes): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_V2_DEFAULT_HERO_PVP_TIER_SLUGS, heroList);
}

export function legacyDefaultHeroPvpAssignments(heroList: Hero[] = heroes): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_DEFAULT_HERO_PVP_TIER_SLUGS, heroList);
}

export function defaultEternalDreamAssignments(heroList: Hero[] = heroes): BoardAssignments {
  return assignmentsFromSlugBoard(DEFAULT_ETERNAL_DREAM_TIER_SLUGS, heroList, PVE_TIER_KEYS);
}

export function legacyDefaultEternalDreamAssignments(heroList: Hero[] = heroes): BoardAssignments {
  return assignmentsFromSlugBoard(LEGACY_DEFAULT_ETERNAL_DREAM_TIER_SLUGS, heroList, PVE_TIER_KEYS);
}

export function defaultIllusoryTowerAssignments(heroList: Hero[] = heroes): BoardAssignments {
  return assignmentsFromSlugBoard(DEFAULT_ILLUSORY_TOWER_TIER_SLUGS, heroList, PVE_TIER_KEYS);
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

export function legacyV3DefaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_V3_DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function legacyV2DefaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_V2_DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function legacyDefaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  return assignmentsFromSlugBoard(LEGACY_DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star], items);
}

export function matchesTierAssignments(a: TierAssignments, b: TierAssignments): boolean {
  return matchesBoardAssignments(a, b, TIER_KEYS);
}

export function matchesBoardAssignments(
  a: BoardAssignments,
  b: BoardAssignments,
  tierKeys: readonly BoardTierKey[],
): boolean {
  return tierKeys.every((tier) => {
    const left = a[tier] ?? [];
    const right = b[tier] ?? [];
    return left.length === right.length && left.every((id, index) => id === right[index]);
  });
}

/** Backwards-compatible alias for gear board comparisons. */
export const matchesGearAssignments = matchesTierAssignments;

export function isEmptyAssignments(assignments: TierAssignments): boolean {
  return TIER_KEYS.every((tier) => !(assignments[tier]?.length));
}

export function isEmptyBoardAssignments(
  assignments: BoardAssignments,
  tierKeys: readonly BoardTierKey[],
): boolean {
  return tierKeys.every((tier) => !(assignments[tier]?.length));
}
