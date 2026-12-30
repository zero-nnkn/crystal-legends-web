/**
 * Unified Promotion Gear data layer.
 *
 * - Real hero data comes from `promotionGear.json` (Tide / `tidal-wave`):
 *   14 Global ranks (W -> O2), 6 cropped icons per rank, icon-only items
 *   without names/recipes/sources/stats.
 * - The Blue Pudge prototype stays untouched in `promotionGearMock.ts`
 *   (`isSample: true`), keeping its crafting modal and sample-data pill.
 */
import rawData from './promotionGear.json';
import {
  HERO_PROMOTION_RANKS as MOCK_HERO_PROMOTION_RANKS,
  PROMOTION_ITEMS as MOCK_PROMOTION_ITEMS,
  computePromotionMaterialRanking as computeMockMaterialRanking,
  type PromotionMaterialRow as MockPromotionMaterialRow,
} from './promotionGearMock';

export type PromotionRarity = 'orange' | 'purple' | 'blue' | 'green' | 'white';

export type PromotionSourceType = 'elite' | 'normal' | 'shop' | 'trial';

export type PromotionRankKey =
  | 'O2'
  | 'O1'
  | 'O0'
  | 'P4'
  | 'P3'
  | 'P2'
  | 'P1'
  | 'P0'
  | 'B2'
  | 'B1'
  | 'B0'
  | 'G1'
  | 'G0'
  | 'W';

export interface PromotionRecipeEntry {
  itemId: string;
  qty: number;
}

export interface PromotionSource {
  label: string;
  type: PromotionSourceType;
}

export interface PromotionItem {
  id: string;
  rarity: PromotionRarity;
  image?: string;
  name?: string;
  levelReq?: number;
  gold?: number;
  stats?: string[];
  recipe?: PromotionRecipeEntry[];
  sources?: PromotionSource[];
  isShard?: boolean;
  iconKey?: string;
}

export type HeroPromotionRanks = Partial<Record<PromotionRankKey, string[]>>;

export interface HeroPromotionData {
  ranks: HeroPromotionRanks;
  isSample: boolean;
}

export interface PromotionMaterialRow {
  item: PromotionItem;
  count: number;
  rank: number;
}

export const PROMOTION_RANK_ORDER: PromotionRankKey[] = [
  'O2',
  'O1',
  'O0',
  'P4',
  'P3',
  'P2',
  'P1',
  'P0',
  'B2',
  'B1',
  'B0',
  'G1',
  'G0',
  'W',
];

export const PROMOTION_RANK_RARITY: Record<PromotionRankKey, PromotionRarity> = {
  O2: 'orange',
  O1: 'orange',
  O0: 'orange',
  P4: 'purple',
  P3: 'purple',
  P2: 'purple',
  P1: 'purple',
  P0: 'purple',
  B2: 'blue',
  B1: 'blue',
  B0: 'blue',
  G1: 'green',
  G0: 'green',
  W: 'white',
};

const RARITY_SORT_ORDER: Record<PromotionRarity, number> = {
  orange: 0,
  purple: 1,
  blue: 2,
  green: 3,
  white: 4,
};

type RawRealItem = {
  id: string;
  rarity: PromotionRarity;
  image: string;
};

type RawRealHero = {
  ranks: HeroPromotionRanks;
  isSample?: boolean;
};

const realData = rawData as unknown as {
  items: Record<string, RawRealItem>;
  heroes: Record<string, RawRealHero>;
};

export const PROMOTION_ITEMS: Record<string, PromotionItem> = {
  ...(MOCK_PROMOTION_ITEMS as unknown as Record<string, PromotionItem>),
  ...realData.items,
};

export const HERO_PROMOTION_DATA: Record<string, HeroPromotionData> = {
  ...Object.fromEntries(
    Object.entries(MOCK_HERO_PROMOTION_RANKS).map(([slug, ranks]) => [
      slug,
      { ranks: ranks as HeroPromotionRanks, isSample: true },
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(realData.heroes).map(([slug, data]) => [
      slug,
      { ranks: data.ranks, isSample: data.isSample === true },
    ]),
  ),
};

export function getPromotionItem(itemId: string): PromotionItem | undefined {
  return PROMOTION_ITEMS[itemId];
}

export function getHeroPromotionData(slug: string | undefined): HeroPromotionData | null {
  if (!slug) return null;
  return HERO_PROMOTION_DATA[slug] ?? null;
}

export function getHeroPromotionRanks(slug: string | undefined): HeroPromotionRanks | null {
  return getHeroPromotionData(slug)?.ranks ?? null;
}

export function hasPromotionGear(slug: string | undefined): boolean {
  return Boolean(slug && HERO_PROMOTION_DATA[slug]);
}

export function isIconOnlyPromotionHero(slug: string | undefined): boolean {
  const data = getHeroPromotionData(slug);
  if (!data || data.isSample) return false;
  const ids = new Set<string>();
  for (const rank of PROMOTION_RANK_ORDER) {
    for (const itemId of data.ranks[rank] ?? []) ids.add(itemId);
  }
  if (ids.size === 0) return false;
  return [...ids].every((itemId) => {
    const item = PROMOTION_ITEMS[itemId];
    return Boolean(
      item &&
        item.image &&
        !item.name &&
        !(item.recipe?.length) &&
        !(item.sources?.length) &&
        !(item.stats?.length),
    );
  });
}

/**
 * Material ranking for the Summary tab.
 *
 * - Sample hero (Blue Pudge): recursive recipe expansion, identical to the
 *   original prototype behavior (counts Orange/Purple leaves, A -> Z ties).
 * - Real hero (Tide): every Orange/Purple item equipped across all 14 ranks
 *   counted directly, sorted by count descending, then Orange before Purple,
 *   then item id.
 */
export function computePromotionMaterialRanking(slug: string): PromotionMaterialRow[] {
  const heroData = HERO_PROMOTION_DATA[slug];
  if (!heroData) return [];

  if (heroData.isSample) {
    return (computeMockMaterialRanking(slug) as unknown as MockPromotionMaterialRow[]).map(
      (row) => ({
        item: row.item as unknown as PromotionItem,
        count: row.count,
        rank: row.rank,
      }),
    );
  }

  const counts = new Map<string, number>();
  for (const rank of PROMOTION_RANK_ORDER) {
    for (const itemId of heroData.ranks[rank] ?? []) {
      const item = PROMOTION_ITEMS[itemId];
      if (!item || (item.rarity !== 'orange' && item.rarity !== 'purple')) continue;
      counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([itemId, count]) => ({ item: PROMOTION_ITEMS[itemId], count }))
    .filter((entry): entry is { item: PromotionItem; count: number } => Boolean(entry.item))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const rarityDiff =
        RARITY_SORT_ORDER[a.item.rarity] - RARITY_SORT_ORDER[b.item.rarity];
      if (rarityDiff !== 0) return rarityDiff;
      return a.item.id.localeCompare(b.item.id, 'en');
    })
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}
