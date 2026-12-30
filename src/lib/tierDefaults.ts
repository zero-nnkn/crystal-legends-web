import { equipmentItems } from './data';
import type { EquipmentItem } from './types';

export type TierKey = 'T0' | 'T0.5' | 'T1' | 'T2' | 'T3';
export type TierAssignments = Partial<Record<TierKey, string[]>>;

export const TIER_KEYS: TierKey[] = ['T0', 'T0.5', 'T1', 'T2', 'T3'];

export const GEAR_STAR_LEVELS = ['3', '4', '5'] as const;
export type GearStarLevel = (typeof GEAR_STAR_LEVELS)[number];

/**
 * Official owner-approved Default Gear Tier Lists (PvP O2 — 12 items) for each
 * Unique Gear star breakpoint. Common Gear is always evaluated at 5★.
 *
 * Slugs match src/data/equipment.json exactly. Within each tier, items are
 * listed strongest first from left to right.
 */
export const DEFAULT_GEAR_TIER_SLUGS_BY_STAR: Record<GearStarLevel, Record<TierKey, string[]>> = {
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

/** Backwards-compatible export for the previous 4★ board. */
export const DEFAULT_GEAR_TIER_SLUGS = DEFAULT_GEAR_TIER_SLUGS_BY_STAR['4'];

export function defaultGearAssignments(
  star: GearStarLevel = '3',
  items: EquipmentItem[] = equipmentItems,
): TierAssignments {
  const idBySlug = new Map(items.map((item) => [item.slug, item.id]));
  const out: TierAssignments = {};
  for (const tier of TIER_KEYS) {
    const ids = DEFAULT_GEAR_TIER_SLUGS_BY_STAR[star][tier]
      .map((slug) => idBySlug.get(slug))
      .filter((id): id is string => Boolean(id));
    if (ids.length > 0) out[tier] = ids;
  }
  return out;
}

export function isEmptyAssignments(assignments: TierAssignments): boolean {
  return TIER_KEYS.every((tier) => !(assignments[tier]?.length));
}
