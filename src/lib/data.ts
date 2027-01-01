import bossesRaw from '../data/bosses.json';
import codesRaw from '../data/codes.json';
import equipmentRaw from '../data/equipment.json';
import forecastRaw from '../data/forecast.json';
import guidesRaw from '../data/guides.json';
import heroesRaw from '../data/heroes.json';
import releasesRaw from '../data/releases.json';
import scheduleRaw from '../data/schedule.json';
import type {
  AttributeKey,
  Boss,
  BossesFile,
  CodesFile,
  EquipmentCategory,
  EquipmentDetailNode,
  EquipmentFile,
  EquipmentItem,
  EquipmentSection,
  ForecastAwakening,
  ForecastFile,
  ForecastGearItem,
  ForecastUpcomingHero,
  Giftcode,
  Guide,
  GuideCategory,
  GuidesFile,
  Hero,
  HeroesFile,
  HeroPosition,
  ReleaseEntry,
  ReleaseText,
  ReleasesFile,
  ScheduleEntry,
  ScheduleFile,
  Skill,
} from './types';
import {
  containsExactPhrase,
  matchHeroSearch,
  matchesWordPrefixes,
  normalizeSearchText,
  normalizedWords,
} from './search';
import type { Lang } from './i18n';

export const heroesFile = heroesRaw as unknown as HeroesFile;
export const equipmentFile = equipmentRaw as unknown as EquipmentFile;
export const forecastFile = forecastRaw as unknown as ForecastFile;
export const scheduleFile = scheduleRaw as unknown as ScheduleFile;
export const bossesFile = bossesRaw as unknown as BossesFile;
export const releasesFile = releasesRaw as unknown as ReleasesFile;
export const guidesFile = guidesRaw as unknown as GuidesFile;
export const codesFile = codesRaw as unknown as CodesFile;

export const heroes: Hero[] = heroesFile.heroes;
export const equipmentItems: EquipmentItem[] = equipmentFile.items;
export const scheduleEntries: ScheduleEntry[] = scheduleFile.entries;
export const bosses: Boss[] = bossesFile.bosses;
export const releases: ReleaseEntry[] = releasesFile.releases;
export const forecastUpcomingHeroes: ForecastUpcomingHero[] = forecastFile.upcomingHeroes;
export const forecastFeaturedAwakenings: ForecastAwakening[] = forecastFile.awakenings.featured;
export const forecastPendingAwakenings: ForecastAwakening[] = forecastFile.awakenings.pending;
export const forecastGear: ForecastGearItem[] = forecastFile.upcomingGear;
export const guides: Guide[] = guidesFile.guides.filter((guide) => guide.published !== false);
export const guideCategories: GuideCategory[] = guidesFile.meta.categories;
export const visibleGuideCategories: GuideCategory[] = guideCategories.filter((category) =>
  guides.some((guide) => guide.category === category.id),
);
export const giftcodes: Giftcode[] = codesFile.codes;
export const guideBySlug = new Map(guides.map((guide) => [guide.slug, guide]));
export const currentReleases: ReleaseEntry[] = releases.filter((release) => release.status === 'live');
export const upcomingReleases: ReleaseEntry[] = releases.filter((release) => release.status === 'upcoming');

export type { EquipmentCategory };

export const heroesById = new Map(heroes.map((h) => [h.id, h]));
export const heroesBySlug = new Map(heroes.map((h) => [h.slug, h]));
export const equipmentByTier: Record<1 | 2, EquipmentItem[]> = {
  1: equipmentItems.filter((i) => i.tier === 1),
  2: equipmentItems.filter((i) => i.tier === 2),
};
export const equipmentByCategory: Record<EquipmentCategory, EquipmentItem[]> = {
  unique: equipmentItems.filter((i) => i.category === 'unique'),
  common: equipmentItems.filter((i) => i.category === 'common'),
};
export const scheduleByHeroSlug = new Map(
  scheduleEntries.filter((e) => e.heroSlug).map((e) => [e.heroSlug as string, e]),
);
export const bossesById = new Map(bosses.map((b) => [b.id, b]));

export const ATTRIBUTE_KEYS: AttributeKey[] = ['strength', 'agility', 'intelligence'];

export const HERO_POSITIONS: HeroPosition[] = ['front', 'mid', 'back'];

/** Only surface position / initial-star filters when real data exists. */
export const heroPositionOptions: HeroPosition[] = HERO_POSITIONS.filter((position) =>
  heroes.some((hero) => hero.position === position),
);

export const heroInitialStarOptions: Array<1 | 2 | 3> = ([3, 2, 1] as const).filter((stars) =>
  heroes.some((hero) => hero.initialStars === stars),
);

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { key: AttributeKey; label: Record<Lang, string>; filterLabel: Record<Lang, string>; short: string }
> = {
  strength: {
    key: 'strength',
    label: { vi: 'Sức mạnh', en: 'Strength' },
    filterLabel: { vi: 'Lực', en: 'Strength' },
    short: 'STR',
  },
  agility: {
    key: 'agility',
    label: { vi: 'Nhanh nhẹn', en: 'Agility' },
    filterLabel: { vi: 'Mẫn', en: 'Agility' },
    short: 'AGI',
  },
  intelligence: {
    key: 'intelligence',
    label: { vi: 'Trí tuệ', en: 'Intelligence' },
    filterLabel: { vi: 'Trí', en: 'Intelligence' },
    short: 'INT',
  },
  unknown: {
    key: 'unknown',
    label: { vi: 'Chưa rõ', en: 'Unknown' },
    filterLabel: { vi: 'Chưa rõ', en: 'Unknown' },
    short: '—',
  },
};

export const TAG_META: Record<string, { label: Record<Lang, string>; symbol: string }> = {
  anniversary: { label: { vi: 'Tướng kỷ niệm', en: 'Anniversary Hero' }, symbol: '★' },
};

export const KNOWN_TAGS = Object.keys(TAG_META);

export const attributeCounts = ATTRIBUTE_KEYS.reduce<Record<AttributeKey, number>>(
  (acc, key) => {
    acc[key] = heroes.filter((h) => h.attribute === key).length;
    return acc;
  },
  { strength: 0, agility: 0, intelligence: 0, unknown: 0 },
);

/**
 * Default roster order: spoiled upcoming heroes lead (Morphling), then the
 * newest released limited window first (Dome leads), then launch heroes
 * alphabetically.
 */
export const heroesOrdered: Hero[] = [...heroes].sort((a, b) => {
  if (Boolean(a.upcoming) !== Boolean(b.upcoming)) return a.upcoming ? -1 : 1;
  const aDate = a.startDate || '';
  const bDate = b.startDate || '';
  if (aDate && bDate && aDate !== bDate) return bDate.localeCompare(aDate);
  if (aDate && !bDate) return -1;
  if (!aDate && bDate) return 1;
  return a.name.localeCompare(b.name);
});

/** Equipment sorted in collection order (ends at Dagon). */
export const equipmentOrdered: EquipmentItem[] = [...equipmentItems];

export const heroCountByTag = heroes.reduce<Record<string, number>>((acc, hero) => {
  for (const tag of hero.tags) acc[tag] = (acc[tag] ?? 0) + 1;
  return acc;
}, {});

export function normalizeQuery(query: string): string {
  return normalizeSearchText(query);
}

export function matchesSearch(fields: Array<string | null | undefined>, query: string): boolean {
  const q = normalizeQuery(query);
  if (!q) return true;
  const haystack = fields.filter(Boolean).join(' ');
  return matchesWordPrefixes(haystack, q);
}

function heroMetaSearchFields(hero: Hero): string[] {
  const tagLabels = hero.tags
    .flatMap((tag) => [TAG_META[tag]?.label.vi ?? tag, TAG_META[tag]?.label.en ?? tag])
    .join(' ');
  return [
    hero.attribute,
    attributeLabel(hero.attribute, 'vi'),
    attributeLabel(hero.attribute, 'en'),
    getAttributeMeta(hero.attribute).filterLabel.vi,
    getAttributeMeta(hero.attribute).filterLabel.en,
    tagLabels,
  ];
}

/** Smart hero search: English name, slug, aliases (VI accents folded) + metadata. */
export function heroSearchMatch(hero: Hero, query: string) {
  if (!normalizeSearchText(query)) {
    return matchHeroSearch(hero, '');
  }
  return matchHeroSearch(hero, query, heroMetaSearchFields(hero));
}

export function heroMatchesQuery(hero: Hero, query: string): boolean {
  if (!normalizeSearchText(query)) return true;
  return heroSearchMatch(hero, query).matched;
}

export function equipmentSectionsText(item: EquipmentItem): string {
  return item.sections
    .map((section) =>
      [
        section.title,
        section.titleEn,
        ...section.items.flatMap((node) => [node.text, node.textEn]),
      ].join(' '),
    )
    .join(' ');
}

export function equipmentCategoryLabel(category: EquipmentCategory, _lang: Lang): string {
  return category === 'unique' ? 'Unique Gear' : 'Common Gear';
}

export function equipmentSectionTitle(section: EquipmentSection, lang: Lang): string {
  if (lang === 'en' && section.titleEn) return section.titleEn;
  return section.title;
}

export function equipmentNodeText(node: EquipmentDetailNode, lang: Lang): string {
  if (lang === 'en' && node.textEn) return node.textEn;
  return node.text;
}

export function equipmentSummary(item: EquipmentItem, lang: Lang): string {
  if (lang === 'en' && item.summaryEn) return item.summaryEn;
  return item.summary || '';
}

/** Short search identity fields for gear: VI/EN names, category/type and status tag. */
function equipmentDisplaySearchFields(item: EquipmentItem): string[] {
  const categoryText = item.category === 'unique' ? 'Unique Gear unique' : 'Common Gear common';
  return [item.name, item.nameEn, item.nameVi ?? '', categoryText, item.status];
}

/** Legacy Dota / community names, matched with the same word-boundary rules. */
function equipmentAliasFields(item: EquipmentItem): string[] {
  return item.aliases ?? [];
}

/** Long-form effect/summary prose, only searched as an exact normalized phrase. */
function equipmentDescriptionFields(item: EquipmentItem): string[] {
  return [
    item.summary,
    item.summaryEn,
    ...item.sections.flatMap((section) => [
      section.title,
      section.titleEn,
      ...section.items.flatMap((node) => [node.text, node.textEn]),
    ]),
  ];
}

export interface EquipmentSearchMatch {
  /** Whether the gear item matches the query at all. */
  matched: boolean;
  /** True when the match came only from a legacy alias, not the official identity. */
  viaAlias: boolean;
  /** The original alias that matched (when viaAlias is true). */
  matchedAlias?: string;
}

function fieldsMatchAllTokens(
  fields: Array<string | null | undefined>,
  tokens: string[],
): boolean {
  if (!tokens.length) return true;
  const words = normalizedWords(fields.filter(Boolean).join(' '));
  return tokens.every((token) => words.some((word) => word.startsWith(token)));
}

function matchEquipmentAlias(
  item: EquipmentItem,
  query: string,
  tokens: string[],
): string | undefined {
  const aliases = equipmentAliasFields(item);
  if (!aliases.length) return undefined;
  const normalizedQuery = normalizeSearchText(query);
  const exact = aliases.find((alias) => normalizeSearchText(alias) === normalizedQuery);
  if (exact) return exact;
  const direct = aliases.find((alias) => fieldsMatchAllTokens([alias], tokens));
  if (direct) return direct;
  if (tokens.length > 1 && fieldsMatchAllTokens(aliases, tokens)) {
    return aliases.find((alias) =>
      normalizedWords(alias).some((word) => tokens.some((token) => word.startsWith(token))),
    );
  }
  return undefined;
}

/**
 * Smart gear search: official name, slug, category/status, legacy Dota aliases
 * and exact normalized description phrases. Tracks whether the query only
 * matched through a legacy alias so the UI can show a subtle hint.
 */
export function equipmentSearchMatch(item: EquipmentItem, query: string): EquipmentSearchMatch {
  const tokens = normalizedWords(query);
  if (!tokens.length) return { matched: true, viaAlias: false };
  if (fieldsMatchAllTokens(equipmentDisplaySearchFields(item), tokens)) {
    return { matched: true, viaAlias: false };
  }
  // Description search must be the exact full normalized phrase, never scattered tokens.
  const descriptionMatched = equipmentDescriptionFields(item).some((field) =>
    containsExactPhrase(field, query),
  );
  if (descriptionMatched) return { matched: true, viaAlias: false };
  // Slugs keep legacy Dota names for stable links, so a slug hit still counts
  // as an alias hit for the subtle "aka / tên cũ" hint.
  const slugMatched = fieldsMatchAllTokens([item.slug], tokens);
  const matchedAlias = matchEquipmentAlias(item, query, tokens);
  return {
    matched: slugMatched || Boolean(matchedAlias),
    viaAlias: Boolean(matchedAlias),
    matchedAlias,
  };
}

export function equipmentMatchesQuery(item: EquipmentItem, query: string): boolean {
  return equipmentSearchMatch(item, query).matched;
}

export function releaseText(text: ReleaseText | undefined, lang: Lang): string {
  if (!text) return '';
  return text[lang] || text.vi || text.en || '';
}

export function getAttributeMeta(attribute: AttributeKey | string | undefined) {
  if (attribute === 'strength' || attribute === 'agility' || attribute === 'intelligence') {
    return ATTRIBUTE_META[attribute];
  }
  return ATTRIBUTE_META.unknown;
}

export function attributeLabel(attribute: AttributeKey | string | undefined, lang: Lang): string {
  return getAttributeMeta(attribute).label[lang];
}

export function tagLabel(tag: string, lang: Lang): string {
  const meta = TAG_META[tag];
  return meta ? meta.label[lang] : tag;
}

/**
 * Gear primary display name: official Vietnamese name in vi mode, official
 * Crystal Legends Global English name in en mode.
 */
export function equipmentDisplayName(item: EquipmentItem, lang?: Lang): string {
  if (lang === 'en') return item.nameEn || item.name;
  return item.nameVi || item.nameEn || item.name;
}

/**
 * Subtle secondary name for gear cards: in vi mode only, show the official
 * English Global name below the Vietnamese primary name. In en mode nothing
 * extra is rendered so the UI stays clean and free of Vietnamese diacritics.
 */
export function equipmentSecondaryName(item: EquipmentItem, lang?: Lang): string | undefined {
  if (lang === 'en') return undefined;
  const english = item.nameEn || item.name;
  const vietnamese = item.nameVi;
  if (!english || english === vietnamese) return undefined;
  return english;
}

export function skillName(skill: Skill, lang: Lang): string {
  if (lang === 'en' && skill.nameEn) return skill.nameEn;
  return skill.name;
}

export function skillDescription(skill: Skill, lang: Lang): string[] {
  if (lang === 'en' && skill.descriptionEn?.length) return skill.descriptionEn;
  return skill.description;
}

export function skillUpgrades(skill: Skill, lang: Lang): string[] {
  if (lang === 'en' && skill.upgradesEn?.length) return skill.upgradesEn;
  return skill.upgrades;
}

export function bossDisplayName(boss: Boss, lang: Lang): string {
  return lang === 'vi' ? boss.nameVi || boss.name : boss.name;
}

export function scheduleStatusLabel(entry: ScheduleEntry, lang: Lang): string {
  if (entry.soulChest3StatusKey === 'in') return lang === 'vi' ? 'Đã vào' : 'In chest';
  if (entry.soulChest3StatusKey === 'upcoming') return lang === 'vi' ? 'Sắp vào' : 'Upcoming';
  return entry.soulChest3Status || (lang === 'vi' ? 'Chưa rõ' : 'Unknown');
}

export function localizedStatus(status: string, lang: Lang): string {
  if (!status) return '';
  const key = status.trim().toLowerCase();
  if (key === 'đang thực hiện') return lang === 'vi' ? 'Đang thực hiện' : 'In progress';
  if (key === 'chưa bắt đầu') return lang === 'vi' ? 'Chưa bắt đầu' : 'Not started';
  if (key === 'hoàn thành' || key === 'đã xong') return lang === 'vi' ? 'Hoàn thành' : 'Completed';
  return status;
}

export function damageTypeLabel(type: string, lang: Lang): string {
  if (type === 'physical') return lang === 'vi' ? 'Vật lý' : 'Physical';
  if (type === 'magic') return lang === 'vi' ? 'Phép' : 'Magic';
  if (type === 'hybrid') return lang === 'vi' ? 'Hỗn hợp' : 'Hybrid';
  return type;
}
