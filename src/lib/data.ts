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

export interface AttributeMeta {
  key: AttributeKey;
  emoji: string;
  label: Record<Lang, string>;
  /** Complete Tailwind class strings (kept literal so the JIT sees them). */
  badgeClass: string;
  textClass: string;
  dotClass: string;
  gradientClass: string;
  barClass: string;
  cardGlowClass: string;
  borderClass: string;
}

export const ATTRIBUTE_META: Record<AttributeKey, AttributeMeta> = {
  strength: {
    key: 'strength',
    emoji: '❤️',
    label: { vi: 'Sức mạnh', en: 'Strength' },
    badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
    textClass: 'text-rose-300',
    dotClass: 'bg-rose-400',
    gradientClass: 'from-rose-500 to-orange-400',
    barClass: 'bg-gradient-to-r from-rose-500 to-orange-400',
    cardGlowClass: 'hover:shadow-[0_0_40px_-12px_rgba(251,113,133,0.55)]',
    borderClass: 'border-rose-400/30',
  },
  agility: {
    key: 'agility',
    emoji: '💚',
    label: { vi: 'Mẫn tiệp', en: 'Agility' },
    badgeClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
    textClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
    gradientClass: 'from-emerald-500 to-teal-400',
    barClass: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    cardGlowClass: 'hover:shadow-[0_0_40px_-12px_rgba(52,211,153,0.5)]',
    borderClass: 'border-emerald-400/30',
  },
  intelligence: {
    key: 'intelligence',
    emoji: '💙',
    label: { vi: 'Trí lực', en: 'Intelligence' },
    badgeClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    textClass: 'text-sky-300',
    dotClass: 'bg-sky-400',
    gradientClass: 'from-sky-500 to-indigo-400',
    barClass: 'bg-gradient-to-r from-sky-500 to-indigo-400',
    cardGlowClass: 'hover:shadow-[0_0_40px_-12px_rgba(56,189,248,0.5)]',
    borderClass: 'border-sky-400/30',
  },
  unknown: {
    key: 'unknown',
    emoji: '✦',
    label: { vi: 'Chưa rõ', en: 'Unknown' },
    badgeClass: 'bg-slate-500/15 text-slate-200 border-slate-400/35',
    textClass: 'text-slate-300',
    dotClass: 'bg-slate-400',
    gradientClass: 'from-slate-500 to-slate-400',
    barClass: 'bg-slate-400',
    cardGlowClass: 'hover:shadow-[0_0_40px_-12px_rgba(148,163,184,0.45)]',
    borderClass: 'border-slate-400/30',
  },
};

export const ATTRIBUTE_KEYS: AttributeKey[] = ['strength', 'agility', 'intelligence'];

export const TAG_META: Record<string, { label: Record<Lang, string>; className: string; symbol: string }> = {
  awakening: {
    label: { vi: 'Thức tỉnh', en: 'Awakening' },
    className: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
    symbol: '✦',
  },
  'divine-staff': {
    label: { vi: 'Trượng Thần', en: 'Divine Staff' },
    className: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    symbol: '⚜',
  },
  anniversary: {
    label: { vi: 'Tướng kỷ niệm', en: 'Anniversary' },
    className: 'bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/35',
    symbol: '★',
  },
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
  { key: 'facebook', label: 'Facebook', handle: 'Dota Truyền Kỳ', href: 'https://www.facebook.com/groups/dotatruyenkytq' },
] as const;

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
  const tags = hero.tags.map((tag) => TAG_META[tag]?.label.en ?? tag).join(' ');
  const tagLabelsVi = hero.tags.map((tag) => TAG_META[tag]?.label.vi ?? tag).join(' ');
  return matchesSearch([hero.name, hero.slug, hero.attribute, tags, tagLabelsVi], query);
}

export function getAttributeMeta(attribute: AttributeKey | string | undefined): AttributeMeta {
  if (attribute === 'strength' || attribute === 'agility' || attribute === 'intelligence') {
    return ATTRIBUTE_META[attribute];
  }
  return ATTRIBUTE_META.unknown;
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

/** Attribute → display label in the active language. */
export function attributeLabel(attribute: AttributeKey | string | undefined, lang: Lang): string {
  return getAttributeMeta(attribute).label[lang];
}

export function tagLabel(tag: string, lang: Lang): string {
  const meta = TAG_META[tag];
  if (meta) return meta.label[lang];
  return tag;
}

export function localizedStatus(status: string, lang: Lang): string {
  if (!status) return '';
  const key = status.trim().toLowerCase();
  if (key === 'đang thực hiện') return lang === 'vi' ? 'Đang thực hiện' : 'In progress';
  if (key === 'chưa bắt đầu') return lang === 'vi' ? 'Chưa bắt đầu' : 'Not started';
  if (key === 'hoàn thành' || key === 'đã xong') return lang === 'vi' ? 'Hoàn thành' : 'Completed';
  return status;
}
