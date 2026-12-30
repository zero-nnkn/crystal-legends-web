/**
 * Promotion Gear (Do Thang Pham) prototype dataset.
 *
 * Placeholder/mock data for Blue Pudge only. The schema is a recursive item
 * graph so real data for every hero can be plugged in later without any UI
 * rewrites:
 * - PROMOTION_ITEMS holds every gear piece, scroll, material and shard.
 * - HERO_PROMOTION_RANKS maps each hero slug to its 6-slot loadout per rank.
 * - Recipes reference other item ids, which lets the UI drill down through
 *   any number of crafting levels and lets the Summary tab compute the full
 *   material ranking automatically.
 */

export type PromotionRarity = 'orange' | 'purple';

export type PromotionSourceType = 'elite' | 'normal' | 'shop' | 'trial';

export type PromotionRankKey = 'O2' | 'O1' | 'O0' | 'P4' | 'P3';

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
  name: string;
  rarity: PromotionRarity;
  levelReq?: number;
  gold?: number;
  stats: string[];
  recipe: PromotionRecipeEntry[];
  sources: PromotionSource[];
  isShard?: boolean;
  iconKey: string;
}

export type HeroPromotionRanks = Record<PromotionRankKey, string[]>;

export const PROMOTION_RANK_ORDER: PromotionRankKey[] = ['O2', 'O1', 'O0', 'P4', 'P3'];

export const PROMOTION_RANK_RARITY: Record<PromotionRankKey, PromotionRarity> = {
  O2: 'orange',
  O1: 'orange',
  O0: 'orange',
  P4: 'purple',
  P3: 'purple',
};

export const PROMOTION_ITEMS: Record<string, PromotionItem> = {
  // -------------------------------------------------------------------------
  // Rank gear — Orange+2 (O2), level 80
  // -------------------------------------------------------------------------
  'cursed-mask': {
    id: 'cursed-mask',
    name: 'Cursed Mask',
    rarity: 'orange',
    levelReq: 80,
    gold: 180000,
    stats: ['HP +4,500', 'Magic Power +320', 'Damage Reduction +6%'],
    recipe: [
      { itemId: 'cursed-mask-scroll', qty: 1 },
      { itemId: 'crystal-vines', qty: 1 },
      { itemId: 'soul-orb', qty: 1 },
    ],
    sources: [],
    iconKey: 'mask',
  },
  'abyssal-cleaver': {
    id: 'abyssal-cleaver',
    name: 'Abyssal Cleaver',
    rarity: 'orange',
    levelReq: 80,
    gold: 160000,
    stats: ['Magic Power +360', 'Skill Haste +8%', 'Magic Penetration +45'],
    recipe: [
      { itemId: 'abyssal-ink', qty: 1 },
      { itemId: 'soul-orb', qty: 1 },
    ],
    sources: [],
    iconKey: 'cleaver',
  },
  'tideborn-crown': {
    id: 'tideborn-crown',
    name: 'Tideborn Crown',
    rarity: 'orange',
    levelReq: 80,
    gold: 160000,
    stats: ['HP +3,800', 'Magic Power +300', 'Control Resistance +12%'],
    recipe: [
      { itemId: 'tidebound-core', qty: 1 },
      { itemId: 'leviathan-bone', qty: 1 },
    ],
    sources: [],
    iconKey: 'crown',
  },
  'leviathan-plate': {
    id: 'leviathan-plate',
    name: 'Leviathan Plate',
    rarity: 'orange',
    levelReq: 80,
    gold: 170000,
    stats: ['HP +5,200', 'Physical Armor +120', 'Magic Resist +120'],
    recipe: [
      { itemId: 'serpent-scale', qty: 1 },
      { itemId: 'sunken-rune', qty: 1 },
    ],
    sources: [],
    iconKey: 'armor',
  },
  'pearlbound-boots': {
    id: 'pearlbound-boots',
    name: 'Pearlbound Boots',
    rarity: 'orange',
    levelReq: 80,
    gold: 140000,
    stats: ['Speed +45', 'Magic Resist +90', 'HP +1,800'],
    recipe: [
      { itemId: 'crystal-vines-shard', qty: 1 },
      { itemId: 'kelp-fiber', qty: 1 },
    ],
    sources: [],
    iconKey: 'boot',
  },
  'soulbinder-ring': {
    id: 'soulbinder-ring',
    name: 'Soulbinder Ring',
    rarity: 'orange',
    levelReq: 80,
    gold: 140000,
    stats: ['Magic Power +240', 'Energy Regen +15', 'Crit Rate +5%'],
    recipe: [
      { itemId: 'soul-ember', qty: 1 },
      { itemId: 'ghost-fang', qty: 1 },
    ],
    sources: [],
    iconKey: 'ring',
  },

  // -------------------------------------------------------------------------
  // Rank gear — Orange+1 (O1), level 70
  // -------------------------------------------------------------------------
  'drowned-helm': {
    id: 'drowned-helm',
    name: 'Drowned Helm',
    rarity: 'orange',
    levelReq: 70,
    gold: 110000,
    stats: ['HP +3,000', 'Magic Resist +90', 'Magic Power +230'],
    recipe: [
      { itemId: 'sunken-rune', qty: 1 },
      { itemId: 'coral-dust', qty: 1 },
    ],
    sources: [],
    iconKey: 'helm',
  },
  'barnacle-blade': {
    id: 'barnacle-blade',
    name: 'Barnacle Blade',
    rarity: 'orange',
    levelReq: 70,
    gold: 110000,
    stats: ['Magic Power +270', 'Skill Haste +6%', 'Magic Penetration +35'],
    recipe: [
      { itemId: 'ghost-fang', qty: 1 },
      { itemId: 'abyssal-ink', qty: 1 },
    ],
    sources: [],
    iconKey: 'blade',
  },
  'coral-aegis': {
    id: 'coral-aegis',
    name: 'Coral Aegis',
    rarity: 'orange',
    levelReq: 70,
    gold: 120000,
    stats: ['HP +2,600', 'Physical Armor +85', 'Damage Reduction +4%'],
    recipe: [
      { itemId: 'sky-coral', qty: 1 },
      { itemId: 'serpent-scale', qty: 1 },
    ],
    sources: [],
    iconKey: 'shield',
  },
  'kelpstride-greaves': {
    id: 'kelpstride-greaves',
    name: 'Kelpstride Greaves',
    rarity: 'orange',
    levelReq: 70,
    gold: 100000,
    stats: ['Speed +35', 'HP +2,200', 'Magic Resist +70'],
    recipe: [
      { itemId: 'kelp-fiber', qty: 1 },
      { itemId: 'coral-dust', qty: 1 },
    ],
    sources: [],
    iconKey: 'boot',
  },
  'brineheart-ring': {
    id: 'brineheart-ring',
    name: 'Brineheart Ring',
    rarity: 'orange',
    levelReq: 70,
    gold: 100000,
    stats: ['Magic Power +190', 'Energy Regen +12', 'HP +1,200'],
    recipe: [
      { itemId: 'brine-crystal', qty: 1 },
      { itemId: 'tide-pearl', qty: 1 },
    ],
    sources: [],
    iconKey: 'ring',
  },
  'ghosthook-charm': {
    id: 'ghosthook-charm',
    name: 'Ghosthook Charm',
    rarity: 'orange',
    levelReq: 70,
    gold: 100000,
    stats: ['Magic Power +210', 'Crit Rate +4%', 'Magic Penetration +30'],
    recipe: [
      { itemId: 'ghost-fang', qty: 1 },
      { itemId: 'soul-ember', qty: 1 },
    ],
    sources: [],
    iconKey: 'charm',
  },

  // -------------------------------------------------------------------------
  // Rank gear — Orange (O0), level 60
  // -------------------------------------------------------------------------
  'reef-guard-helm': {
    id: 'reef-guard-helm',
    name: 'Reef Guard Helm',
    rarity: 'orange',
    levelReq: 60,
    gold: 65000,
    stats: ['HP +2,300', 'Magic Resist +70', 'Magic Power +170'],
    recipe: [
      { itemId: 'sky-coral', qty: 1 },
      { itemId: 'kelp-fiber', qty: 1 },
    ],
    sources: [],
    iconKey: 'helm',
  },
  'rusted-hook-blade': {
    id: 'rusted-hook-blade',
    name: 'Rusted Hook Blade',
    rarity: 'orange',
    levelReq: 60,
    gold: 65000,
    stats: ['Magic Power +200', 'Skill Haste +4%', 'Magic Penetration +25'],
    recipe: [
      { itemId: 'cursed-mask-scroll', qty: 1 },
      { itemId: 'coral-dust', qty: 1 },
    ],
    sources: [],
    iconKey: 'blade',
  },
  'shellplate-armor': {
    id: 'shellplate-armor',
    name: 'Shellplate Armor',
    rarity: 'orange',
    levelReq: 60,
    gold: 70000,
    stats: ['HP +2,000', 'Physical Armor +65', 'Magic Resist +50'],
    recipe: [
      { itemId: 'serpent-scale', qty: 1 },
      { itemId: 'brine-crystal', qty: 1 },
    ],
    sources: [],
    iconKey: 'armor',
  },
  'seaweed-boots': {
    id: 'seaweed-boots',
    name: 'Seaweed Boots',
    rarity: 'orange',
    levelReq: 60,
    gold: 60000,
    stats: ['Speed +28', 'HP +1,700', 'Magic Resist +55'],
    recipe: [
      { itemId: 'crystal-vines-shard', qty: 1 },
      { itemId: 'cursed-mask-scroll', qty: 1 },
    ],
    sources: [],
    iconKey: 'boot',
  },
  'tidecaller-ring': {
    id: 'tidecaller-ring',
    name: 'Tidecaller Ring',
    rarity: 'orange',
    levelReq: 60,
    gold: 60000,
    stats: ['Magic Power +150', 'Energy Regen +10', 'HP +900'],
    recipe: [
      { itemId: 'tide-pearl', qty: 1 },
      { itemId: 'sunken-rune', qty: 1 },
    ],
    sources: [],
    iconKey: 'ring',
  },
  'sunken-idol': {
    id: 'sunken-idol',
    name: 'Sunken Idol',
    rarity: 'orange',
    levelReq: 60,
    gold: 60000,
    stats: ['Magic Power +160', 'HP +1,400', 'Crit Rate +3%'],
    recipe: [
      { itemId: 'sunken-idol-fragment', qty: 1 },
      { itemId: 'soul-orb', qty: 1 },
    ],
    sources: [],
    iconKey: 'idol',
  },

  // -------------------------------------------------------------------------
  // Rank gear — Purple+4 (P4), level 50
  // -------------------------------------------------------------------------
  'worn-butcher-mask': {
    id: 'worn-butcher-mask',
    name: 'Worn Butcher Mask',
    rarity: 'purple',
    levelReq: 50,
    gold: 28000,
    stats: ['HP +1,600', 'Magic Power +130', 'Magic Resist +45'],
    recipe: [
      { itemId: 'cursed-mask-scroll', qty: 1 },
      { itemId: 'coral-dust', qty: 1 },
    ],
    sources: [],
    iconKey: 'mask',
  },
  'chipped-cleaver': {
    id: 'chipped-cleaver',
    name: 'Chipped Cleaver',
    rarity: 'purple',
    levelReq: 50,
    gold: 28000,
    stats: ['Magic Power +150', 'Skill Haste +3%', 'Magic Penetration +18'],
    recipe: [
      { itemId: 'ghost-fang', qty: 1 },
      { itemId: 'abyssal-ink', qty: 1 },
    ],
    sources: [],
    iconKey: 'cleaver',
  },
  'coral-pendant': {
    id: 'coral-pendant',
    name: 'Coral Pendant',
    rarity: 'purple',
    levelReq: 50,
    gold: 30000,
    stats: ['HP +1,300', 'Magic Power +120', 'Magic Resist +40'],
    recipe: [
      { itemId: 'sky-coral', qty: 1 },
      { itemId: 'tide-pearl', qty: 1 },
    ],
    sources: [],
    iconKey: 'pendant',
  },
  'ragged-sea-coat': {
    id: 'ragged-sea-coat',
    name: 'Ragged Sea Coat',
    rarity: 'purple',
    levelReq: 50,
    gold: 26000,
    stats: ['HP +1,900', 'Physical Armor +50', 'Magic Resist +40'],
    recipe: [
      { itemId: 'kelp-fiber', qty: 1 },
      { itemId: 'leviathan-bone', qty: 1 },
    ],
    sources: [],
    iconKey: 'cloak',
  },
  'driftwood-boots': {
    id: 'driftwood-boots',
    name: 'Driftwood Boots',
    rarity: 'purple',
    levelReq: 50,
    gold: 26000,
    stats: ['Speed +22', 'HP +1,200', 'Magic Resist +35'],
    recipe: [
      { itemId: 'sunken-rune', qty: 1 },
      { itemId: 'serpent-scale', qty: 1 },
    ],
    sources: [],
    iconKey: 'boot',
  },
  'bone-charm': {
    id: 'bone-charm',
    name: 'Bone Charm',
    rarity: 'purple',
    levelReq: 50,
    gold: 26000,
    stats: ['Magic Power +110', 'Crit Rate +2%', 'Energy Regen +8'],
    recipe: [
      { itemId: 'soul-ember', qty: 1 },
      { itemId: 'ghost-fang', qty: 1 },
    ],
    sources: [],
    iconKey: 'charm',
  },

  // -------------------------------------------------------------------------
  // Rank gear — Purple+3 (P3), level 40
  // -------------------------------------------------------------------------
  'rusty-hook': {
    id: 'rusty-hook',
    name: 'Rusty Hook',
    rarity: 'purple',
    levelReq: 40,
    gold: 9000,
    stats: ['Magic Power +90', 'Skill Haste +2%', 'Magic Penetration +12'],
    recipe: [
      { itemId: 'cursed-mask-scroll', qty: 1 },
      { itemId: 'coral-dust', qty: 1 },
    ],
    sources: [],
    iconKey: 'hook',
  },
  'tattered-apron': {
    id: 'tattered-apron',
    name: 'Tattered Apron',
    rarity: 'purple',
    levelReq: 40,
    gold: 9000,
    stats: ['HP +1,100', 'Physical Armor +30', 'Magic Resist +25'],
    recipe: [
      { itemId: 'kelp-fiber', qty: 1 },
      { itemId: 'serpent-scale', qty: 1 },
    ],
    sources: [],
    iconKey: 'cloak',
  },
  'glass-bead': {
    id: 'glass-bead',
    name: 'Glass Bead',
    rarity: 'purple',
    levelReq: 40,
    gold: 8000,
    stats: ['Magic Power +80', 'Energy Regen +6', 'HP +700'],
    recipe: [{ itemId: 'tide-pearl', qty: 1 }],
    sources: [],
    iconKey: 'orb',
  },
  'old-compass': {
    id: 'old-compass',
    name: 'Old Compass',
    rarity: 'purple',
    levelReq: 40,
    gold: 9000,
    stats: ['Magic Power +85', 'Magic Resist +28', 'Speed +14'],
    recipe: [
      { itemId: 'sunken-rune', qty: 1 },
      { itemId: 'abyssal-ink', qty: 1 },
    ],
    sources: [],
    iconKey: 'compass',
  },
  'faded-charm': {
    id: 'faded-charm',
    name: 'Faded Charm',
    rarity: 'purple',
    levelReq: 40,
    gold: 9000,
    stats: ['HP +900', 'Magic Power +75', 'Crit Rate +1.5%'],
    recipe: [
      { itemId: 'crystal-vines-shard', qty: 1 },
      { itemId: 'soul-orb', qty: 1 },
    ],
    sources: [],
    iconKey: 'charm',
  },
  'cracked-buckler': {
    id: 'cracked-buckler',
    name: 'Cracked Buckler',
    rarity: 'purple',
    levelReq: 40,
    gold: 9000,
    stats: ['HP +1,000', 'Physical Armor +28', 'Magic Resist +22'],
    recipe: [
      { itemId: 'soul-ember', qty: 1 },
      { itemId: 'soul-orb', qty: 1 },
    ],
    sources: [],
    iconKey: 'shield',
  },

  // -------------------------------------------------------------------------
  // Crafted intermediates (multi-level chains)
  // -------------------------------------------------------------------------
  'crystal-vines': {
    id: 'crystal-vines',
    name: 'Crystal Vines',
    rarity: 'orange',
    gold: 20000,
    stats: [],
    recipe: [{ itemId: 'crystal-vines-shard', qty: 2 }],
    sources: [],
    iconKey: 'vine',
  },
  'tidebound-core': {
    id: 'tidebound-core',
    name: 'Tidebound Core',
    rarity: 'purple',
    gold: 25000,
    stats: [],
    recipe: [
      { itemId: 'tide-pearl', qty: 1 },
      { itemId: 'brine-crystal', qty: 2 },
    ],
    sources: [],
    iconKey: 'core',
  },

  // -------------------------------------------------------------------------
  // Orange materials & scrolls
  // -------------------------------------------------------------------------
  'cursed-mask-scroll': {
    id: 'cursed-mask-scroll',
    name: 'Cursed Mask Scroll',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'Shop Guild', type: 'shop' },
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'scroll',
  },
  'crystal-vines-shard': {
    id: 'crystal-vines-shard',
    name: 'Crystal Vines (Shard)',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: More Cacti', type: 'elite' },
      { label: 'E-Ch. 14: Otherworld Visitor', type: 'normal' },
      { label: 'E-Ch. 14: The Prophet', type: 'elite' },
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    isShard: true,
    iconKey: 'shard',
  },
  'soul-orb': {
    id: 'soul-orb',
    name: 'Soul Orb',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'orb',
  },
  'abyssal-ink': {
    id: 'abyssal-ink',
    name: 'Abyssal Ink',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: The Prophet', type: 'elite' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'ink',
  },
  'leviathan-bone': {
    id: 'leviathan-bone',
    name: 'Leviathan Bone',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'bone',
  },
  'sunken-idol-fragment': {
    id: 'sunken-idol-fragment',
    name: 'Sunken Idol Fragment',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: Otherworld Visitor', type: 'normal' },
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'idol',
  },
  'sky-coral': {
    id: 'sky-coral',
    name: 'Sky Coral',
    rarity: 'orange',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: More Cacti', type: 'normal' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'coral',
  },

  // -------------------------------------------------------------------------
  // Purple materials & scrolls
  // -------------------------------------------------------------------------
  'tide-pearl': {
    id: 'tide-pearl',
    name: 'Tide Pearl',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: Otherworld Visitor', type: 'normal' },
      { label: 'E-Ch. 14: The Prophet', type: 'elite' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'pearl',
  },
  'ghost-fang': {
    id: 'ghost-fang',
    name: 'Ghost Fang',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: The Prophet', type: 'elite' },
      { label: 'E-Ch. 15: Apocalypse', type: 'normal' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'fang',
  },
  'brine-crystal': {
    id: 'brine-crystal',
    name: 'Brine Crystal',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: More Cacti', type: 'normal' },
      { label: 'E-Ch. 14: Otherworld Visitor', type: 'normal' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'crystal',
  },
  'sunken-rune': {
    id: 'sunken-rune',
    name: 'Sunken Rune',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: The Prophet', type: 'elite' },
      { label: 'Shop Guild', type: 'shop' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'rune',
  },
  'coral-dust': {
    id: 'coral-dust',
    name: 'Coral Dust',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: More Cacti', type: 'normal' },
      { label: 'E-Ch. 14: Otherworld Visitor', type: 'normal' },
    ],
    iconKey: 'dust',
  },
  'kelp-fiber': {
    id: 'kelp-fiber',
    name: 'Kelp Fiber',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 14: More Cacti', type: 'normal' },
      { label: 'Shop Guild', type: 'shop' },
    ],
    iconKey: 'kelp',
  },
  'soul-ember': {
    id: 'soul-ember',
    name: 'Soul Ember',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 15: Apocalypse', type: 'normal' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'ember',
  },
  'serpent-scale': {
    id: 'serpent-scale',
    name: 'Serpent Scale',
    rarity: 'purple',
    stats: [],
    recipe: [],
    sources: [
      { label: 'E-Ch. 15: Apocalypse', type: 'elite' },
      { label: 'Hero Trial', type: 'trial' },
    ],
    iconKey: 'scale',
  },
};

export const HERO_PROMOTION_RANKS: Record<string, HeroPromotionRanks> = {
  'blue-pudge': {
    O2: [
      'cursed-mask',
      'abyssal-cleaver',
      'tideborn-crown',
      'leviathan-plate',
      'pearlbound-boots',
      'soulbinder-ring',
    ],
    O1: [
      'drowned-helm',
      'barnacle-blade',
      'coral-aegis',
      'kelpstride-greaves',
      'brineheart-ring',
      'ghosthook-charm',
    ],
    O0: [
      'reef-guard-helm',
      'rusted-hook-blade',
      'shellplate-armor',
      'seaweed-boots',
      'tidecaller-ring',
      'sunken-idol',
    ],
    P4: [
      'worn-butcher-mask',
      'chipped-cleaver',
      'coral-pendant',
      'ragged-sea-coat',
      'driftwood-boots',
      'bone-charm',
    ],
    P3: [
      'rusty-hook',
      'tattered-apron',
      'glass-bead',
      'old-compass',
      'faded-charm',
      'cracked-buckler',
    ],
  },
};

export interface PromotionMaterialRow {
  item: PromotionItem;
  count: number;
  rank: number;
}

export function getPromotionItem(itemId: string): PromotionItem | undefined {
  return PROMOTION_ITEMS[itemId];
}

export function getHeroPromotionRanks(slug: string | undefined): HeroPromotionRanks | null {
  if (!slug) return null;
  return HERO_PROMOTION_RANKS[slug] ?? null;
}

export function hasPromotionGear(slug: string | undefined): boolean {
  return Boolean(slug && HERO_PROMOTION_RANKS[slug]);
}

/** Shards and single-shard recipes are base drops, not top-level crafted gear. */
export function isShardOrSingleShardRecipe(item: PromotionItem): boolean {
  if (item.isShard) return true;
  if (item.recipe.length === 1) {
    const onlyChild = PROMOTION_ITEMS[item.recipe[0].itemId];
    if (onlyChild?.isShard) return true;
  }
  return false;
}

export function isTopLevelCraftedItem(item: PromotionItem): boolean {
  return item.recipe.length > 0 && !isShardOrSingleShardRecipe(item);
}

/**
 * Flatten every top-level crafted item across all ranks into its Orange and
 * Purple base materials/scrolls, summing quantities, then sort strictly by
 * count descending with A -> Z tie-breaking.
 */
export function computePromotionMaterialRanking(slug: string): PromotionMaterialRow[] {
  const ranks = HERO_PROMOTION_RANKS[slug];
  if (!ranks) return [];

  const counts = new Map<string, number>();

  const collectLeaves = (itemId: string, multiplier: number, trail: Set<string>): void => {
    const item = PROMOTION_ITEMS[itemId];
    if (!item) return;
    if (item.recipe.length > 0 && !item.isShard && !trail.has(itemId)) {
      const nextTrail = new Set(trail);
      nextTrail.add(itemId);
      for (const ingredient of item.recipe) {
        collectLeaves(ingredient.itemId, multiplier * ingredient.qty, nextTrail);
      }
      return;
    }
    if (item.rarity === 'orange' || item.rarity === 'purple') {
      counts.set(itemId, (counts.get(itemId) ?? 0) + multiplier);
    }
  };

  for (const rank of PROMOTION_RANK_ORDER) {
    for (const itemId of ranks[rank] ?? []) {
      const item = PROMOTION_ITEMS[itemId];
      if (!item || !isTopLevelCraftedItem(item)) continue;
      for (const ingredient of item.recipe) {
        collectLeaves(ingredient.itemId, ingredient.qty, new Set([itemId]));
      }
    }
  }

  return [...counts.entries()]
    .map(([itemId, count]) => ({ item: PROMOTION_ITEMS[itemId], count }))
    .filter((entry): entry is { item: PromotionItem; count: number } => Boolean(entry.item))
    .sort((a, b) => b.count - a.count || a.item.name.localeCompare(b.item.name, 'en'))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}
