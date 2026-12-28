import bossesRaw from '../data/bosses.json';
import equipmentRaw from '../data/equipment.json';
import heroesRaw from '../data/heroes.json';
import scheduleRaw from '../data/schedule.json';
import staffsRaw from '../data/staffs.json';
import type {
  AttributeKey,
  Boss,
  BossesFile,
  EquipmentFile,
  EquipmentItem,
  Hero,
  HeroesFile,
  ScheduleEntry,
  ScheduleFile,
  Staff,
  StaffsFile,
} from './types';
import { normalizeText } from './utils';
import type { Lang } from './i18n';

export const heroesFile = heroesRaw as unknown as HeroesFile;
export const equipmentFile = equipmentRaw as unknown as EquipmentFile;
export const staffsFile = staffsRaw as unknown as StaffsFile;
export const scheduleFile = scheduleRaw as unknown as ScheduleFile;
export const bossesFile = bossesRaw as unknown as BossesFile;

export const heroes: Hero[] = heroesFile.heroes;
export const equipmentItems: EquipmentItem[] = equipmentFile.items;
export const staffs: Staff[] = staffsFile.staffs;
export const scheduleEntries: ScheduleEntry[] = scheduleFile.entries;
export const bosses: Boss[] = bossesFile.bosses;

export const heroesById = new Map(heroes.map((h) => [h.id, h]));
export const heroesBySlug = new Map(heroes.map((h) => [h.slug, h]));
export const equipmentByTier: Record<1 | 2, EquipmentItem[]> = {
  1: equipmentItems.filter((i) => i.tier === 1),
  2: equipmentItems.filter((i) => i.tier === 2),
};
export const staffByHeroSlug = new Map(
  staffs.filter((s) => s.heroSlug).map((s) => [s.heroSlug as string, s]),
);
export const scheduleByHeroSlug = new Map(
  scheduleEntries.filter((e) => e.heroSlug).map((e) => [e.heroSlug as string, e]),
);
export const bossesById = new Map(bosses.map((b) => [b.id, b]));

export const ATTRIBUTE_KEYS: AttributeKey[] = ['strength', 'agility', 'intelligence'];

export const ATTRIBUTE_META: Record<AttributeKey, { key: AttributeKey; label: Record<Lang, string>; short: string }> = {
  strength: { key: 'strength', label: { vi: 'Sức mạnh', en: 'Strength' }, short: 'STR' },
  agility: { key: 'agility', label: { vi: 'Nhanh nhẹn', en: 'Agility' }, short: 'AGI' },
  intelligence: { key: 'intelligence', label: { vi: 'Trí tuệ', en: 'Intelligence' }, short: 'INT' },
  unknown: { key: 'unknown', label: { vi: 'Chưa rõ', en: 'Unknown' }, short: '—' },
};

export const TAG_META: Record<string, { label: Record<Lang, string>; symbol: string }> = {
  latest: { label: { vi: 'Mới nhất', en: 'Latest' }, symbol: '●' },
  'next-week': { label: { vi: 'Tuần sau', en: 'Next week' }, symbol: '→' },
  'next-patch-awakening': { label: { vi: 'Thức tỉnh bản sau', en: 'Next patch awakening' }, symbol: '✦' },
  'divine-staff': { label: { vi: 'Trượng Thần', en: 'Divine Staff' }, symbol: '⚜' },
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

export const communityLinks = [
  { key: 'youtube', label: 'YouTube', handle: '@justplaygame96', href: 'https://www.youtube.com/@justplaygame96' },
  { key: 'zalo', label: 'Zalo', handle: 'Crystal Legends VN', href: 'https://zalo.me/g/qpovzy102' },
  { key: 'facebook', label: 'Facebook', handle: 'Dota Truyền Kỳ', href: 'https://www.facebook.com/dotatruyenkytq' },
] as const;

export type HeroBadgeKind = 'latest' | 'next-week' | 'next-patch-awakening' | 'o2';

/** The single top-right badge shown on a portrait card. */
export function heroBadgeKind(hero: Hero): HeroBadgeKind {
  if (hero.tags.includes('latest')) return 'latest';
  if (hero.tags.includes('next-week')) return 'next-week';
  if (hero.tags.includes('next-patch-awakening')) return 'next-patch-awakening';
  return 'o2';
}

/**
 * True for the marquee heroes that use the teal Portal accent on cards and
 * portraits: latest patch, next week and next-patch awakening.
 */
export function isPortalHero(hero: Hero): boolean {
  return (
    hero.tags.includes('latest') ||
    hero.tags.includes('next-week') ||
    hero.tags.includes('next-patch-awakening')
  );
}

/**
 * Default roster order: latest (Dome) → next week (Morphling) → next-patch
 * awakening (Zeus, Doomsday Envoy) → newest limited window → launch roster
 * alphabetically.
 */
export const heroesOrdered: Hero[] = [...heroes].sort((a, b) => {
  const priority = (hero: Hero): number => {
    if (hero.tags.includes('latest')) return 0;
    if (hero.tags.includes('next-week')) return 1;
    if (hero.tags.includes('next-patch-awakening')) return 2;
    if (hero.startDate) return 3;
    return 4;
  };
  const pa = priority(a);
  const pb = priority(b);
  if (pa !== pb) return pa - pb;
  if (pa === 3) {
    const byDate = (b.startDate || '').localeCompare(a.startDate || '');
    if (byDate !== 0) return byDate;
  }
  return a.name.localeCompare(b.name);
});

/** Equipment sorted in collection order (ends at Dagon). */
export const equipmentOrdered: EquipmentItem[] = [...equipmentItems];

export const heroCountByTag = heroes.reduce<Record<string, number>>((acc, hero) => {
  for (const tag of hero.tags) acc[tag] = (acc[tag] ?? 0) + 1;
  return acc;
}, {});

export function normalizeQuery(query: string): string {
  return normalizeText(query);
}

export function matchesSearch(fields: Array<string | null | undefined>, query: string): boolean {
  const q = normalizeQuery(query);
  if (!q) return true;
  const haystack = normalizeText(fields.filter(Boolean).join(' '));
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

export function heroMatchesQuery(hero: Hero, query: string): boolean {
  const tagLabels = hero.tags
    .flatMap((tag) => [TAG_META[tag]?.label.vi ?? tag, TAG_META[tag]?.label.en ?? tag])
    .join(' ');
  return matchesSearch(
    [hero.name, hero.slug, hero.attribute, attributeLabel(hero.attribute, 'vi'), attributeLabel(hero.attribute, 'en'), tagLabels],
    query,
  );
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

export function equipmentDisplayName(item: EquipmentItem, lang: Lang): string {
  if (lang === 'en' && item.nameEn) return item.nameEn;
  return item.name;
}

export function equipmentSecondaryName(item: EquipmentItem, lang: Lang): string {
  if (lang === 'vi' && item.nameEn) return item.nameEn;
  if (lang === 'en' && item.nameEn && item.nameEn !== item.name) return item.name;
  return '';
}

export function staffDisplayName(staff: Staff): string {
  return staff.name;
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
