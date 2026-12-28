import type { Lang } from './i18n';

export type AttributeKey = 'strength' | 'agility' | 'intelligence' | 'unknown';

export type DetailKind = 'heading' | 'text' | 'bullet' | 'numbered';

export interface DetailNode {
  kind: DetailKind;
  text: string;
  depth: number;
}

export interface DetailSection {
  title: string;
  items: DetailNode[];
}

export interface Skill {
  slot: number;
  /** e.g. "Ultimate", "Bị động", "Aura", "Hào quang" (may be empty). */
  tag: string;
  name: string;
  description: string[];
  upgrades: string[];
}

export interface BaseStats {
  hp: number | null;
  physicalAttack: number | null;
  magicAttack: number | null;
  physicalArmor: number | null;
  magicResist: number | null;
  physicalCrit: number | null;
  magicCrit: number | null;
  physicalDodge: number | null;
  magicDodge: number | null;
  attackSpeed: number | null;
  energy: number | null;
}

export type BaseStatKey = keyof BaseStats;

export interface Hero {
  id: string;
  slug: string;
  name: string;
  attribute: AttributeKey;
  tags: string[];
  skills: Skill[];
  awakening: DetailNode[];
  baseStats: BaseStats;
  /** First limited-window start date (YYYY-MM-DD), when the hero is in the schedule. */
  startDate?: string | null;
  /** Relative path such as "images/heroes/dome.jpg". */
  image?: string;
}

export interface DataMeta {
  game: string;
  standard: string;
  source: string;
  spaceId: string;
  syncedAt: string;
  count: number;
  [key: string]: unknown;
}

export interface HeroesFile {
  meta: DataMeta & {
    collectionId: string;
    viewId: string;
    withSkills: number;
    withAwakening: number;
    skillsTotal: number;
  };
  heroes: Hero[];
}

export interface EquipmentItem {
  id: string;
  slug: string;
  tier: 1 | 2;
  name: string;
  nameEn: string;
  status: string;
  sections: DetailSection[];
  image?: string;
}

export interface EquipmentFile {
  meta: DataMeta & {
    tier1: number;
    tier2: number;
  };
  items: EquipmentItem[];
}

export interface Staff {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  status: string;
  heroSlug: string | null;
  sections: DetailSection[];
  image?: string;
  heroImage?: string | null;
}

export interface StaffsFile {
  meta: DataMeta;
  staffs: Staff[];
}

export interface ScheduleEntry {
  id: string;
  slug: string;
  name: string;
  attribute: AttributeKey;
  limitedStart: string;
  limitedEnd: string;
  days: number | null;
  soulChest3Status: string;
  soulChest3StatusKey: 'in' | 'upcoming' | 'unknown';
  soulChest3PredictedDate: string;
  note: string;
  icon: string;
  heroSlug: string | null;
}

export interface ScheduleFile {
  meta: DataMeta & {
    upcoming: number;
    inChest: number;
  };
  entries: ScheduleEntry[];
}

export interface BossNote {
  vi: string;
  en: string;
}

export interface BossCheckpoint {
  time: string;
  label: BossNote;
}

export type BossCompSlots = (string | null)[];

export interface Boss {
  id: string;
  slug: string;
  name: string;
  nameVi: string;
  aliases: string[];
  damageType: 'physical' | 'magic' | 'hybrid' | string;
  notes: BossNote;
  safeComp: BossCompSlots;
  highRollComp: BossCompSlots;
  timelineCheckpoints: BossCheckpoint[];
  image?: string;
  imageSource?: string;
}

export interface BossesFile {
  meta: DataMeta;
  bosses: Boss[];
}

export interface ExperimentLog {
  id: string;
  date: string;
  bossId: string;
  bossName: string;
  heroIds: string[];
  heroNames: string[];
  totalDamage: number | null;
  timelineNotes: string;
  rngResetCondition: string;
  note: string;
  createdAt: string;
}

export interface BossCompOverride {
  safeComp: (string | null)[];
  highRollComp: (string | null)[];
}

export type CompOverrides = Record<string, BossCompOverride>;

export interface LabExportBundle {
  app: string;
  version: number;
  exportedAt: string;
  logs: ExperimentLog[];
  comps: CompOverrides;
}

export type LocalizedText = Record<Lang, string>;
