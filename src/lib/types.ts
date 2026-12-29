import type { Lang } from './i18n';

export type AttributeKey = 'strength' | 'agility' | 'intelligence' | 'unknown';
export type HeroPosition = 'front' | 'mid' | 'back';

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
  /** Vietnamese skill name. */
  name: string;
  /** English skill name. */
  nameEn: string;
  description: string[];
  descriptionEn: string[];
  upgrades: string[];
  upgradesEn: string[];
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
  /** Optional owner-verified placement (not fabricated when absent). */
  position?: HeroPosition | null;
  /** Optional owner-verified initial star tier (1-3). */
  initialStars?: 1 | 2 | 3 | null;
  /** True for a spoiled/published hero that is not released yet. */
  upcoming?: boolean;
  tags: string[];
  skills: Skill[];
  awakening: DetailNode[] | null;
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

export type EquipmentCategory = 'unique' | 'common';

export interface EquipmentDetailNode {
  kind: DetailKind;
  text: string;
  textEn: string;
  depth: number;
}

export interface EquipmentSection {
  title: string;
  titleEn: string;
  items: EquipmentDetailNode[];
}

export interface EquipmentItem {
  id: string;
  slug: string;
  tier: 1 | 2;
  category: EquipmentCategory;
  /** Original English proper name (used in both vi and en modes). */
  name: string;
  /** Original English proper name (kept for compatibility; same as name). */
  nameEn: string;
  summary: string;
  summaryEn: string;
  status: string;
  sections: EquipmentSection[];
  image?: string;
}

export interface EquipmentFile {
  meta: DataMeta & {
    tier1: number;
    tier2: number;
    unique: number;
    common: number;
  };
  items: EquipmentItem[];
}

export interface ReleaseText {
  vi: string;
  en: string;
}

export type ReleaseStatus = 'upcoming' | 'live' | 'past';

export interface ReleaseStages {
  heroTeaser: boolean;
  awakeningTeaser: boolean;
  patchNotes: boolean;
}

export interface ReleaseNewServer {
  active: boolean;
  title: ReleaseText;
  openTime: string;
  note: ReleaseText;
}

export interface ReleaseHeroRule extends ReleaseText {
  id: string;
}

export interface ReleaseHeroPreview {
  attribute: AttributeKey;
  position: HeroPosition;
  stars: 1 | 2 | 3;
  role: ReleaseText;
}

export interface ReleaseHeroBanner {
  /** Present only when the banner hero is already in the released roster. */
  heroSlug?: string;
  heroName: string;
  image: string;
  badge?: string;
  window: ReleaseText;
  summary: ReleaseText;
  rules?: ReleaseHeroRule[];
  preview?: ReleaseHeroPreview;
}

export interface ReleaseAwakening {
  id: string;
  heroSlug?: string;
  heroName: string;
  image?: string;
  note?: ReleaseText;
}

export interface ReleaseBalanceChange {
  heroSlug: string;
  heroName: string;
  image?: string;
  attribute?: AttributeKey;
  changes: ReleaseText[];
}

export interface ReleaseUpdate {
  id: string;
  icon?: string;
  title: ReleaseText;
  description: ReleaseText;
}

export interface ReleaseEvent {
  id: string;
  title: ReleaseText;
  start: string;
  end: string;
  window: ReleaseText;
  description: ReleaseText;
  rewards?: ReleaseText;
}

export interface ReleaseBugFix {
  id: string;
  target: string;
  heroSlug?: string;
  description: ReleaseText;
}

export interface ReleaseEntry {
  id: string;
  slug: string;
  status: ReleaseStatus;
  title: ReleaseText;
  releaseDate: string;
  maintenanceWindow: ReleaseText;
  stages: ReleaseStages;
  newServer?: ReleaseNewServer;
  heroBanner?: ReleaseHeroBanner;
  awakenings: ReleaseAwakening[];
  balanceChanges: ReleaseBalanceChange[];
  updates: ReleaseUpdate[];
  events: ReleaseEvent[];
  bugFixes: ReleaseBugFix[];
}

export interface ReleasesFile {
  meta: DataMeta & {
    currentVersion: string;
    upcomingVersion?: string;
    currentCount: number;
    upcomingCount: number;
    pastCount: number;
    bannerNote: string;
    schema?: string;
    cycle?: string;
  };
  releases: ReleaseEntry[];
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

// ---- Guides hub & giftcodes ------------------------------------------------

export type GuideCategoryId = 'newbie' | 'modes' | 'achievements';

export type GuideBlock =
  | { kind: 'paragraph'; text: LocalizedText }
  | { kind: 'bullets'; items: LocalizedText[] }
  | { kind: 'numbered'; items: LocalizedText[] }
  | {
      kind: 'table';
      headers: LocalizedText[];
      rows: LocalizedText[][];
    }
  | {
      kind: 'callout';
      tone: 'amber' | 'teal';
      title?: LocalizedText;
      text: LocalizedText;
    }
  | {
      kind: 'cards';
      items: Array<{ title: LocalizedText; text: LocalizedText }>;
    }
  | {
      kind: 'steps';
      items: Array<{ title: LocalizedText; text: LocalizedText }>;
    }
  | { kind: 'boss-roster' };

export interface GuideSection {
  id: string;
  heading: LocalizedText;
  blocks: GuideBlock[];
}

export interface Guide {
  slug: string;
  category: GuideCategoryId;
  title: LocalizedText;
  summary: LocalizedText;
  notionBlockId?: string;
  sections: GuideSection[];
}

export interface GuideCategory {
  id: GuideCategoryId;
  label: LocalizedText;
}

export interface GuidesFile {
  meta: {
    game: string;
    source: string;
    spaceId: string;
    updatedAt: string;
    guideCount: number;
    categories: GuideCategory[];
  };
  guides: Guide[];
}

export type GiftcodeStatus = 'active' | 'check-in-game';

export interface Giftcode {
  code: string;
  status: GiftcodeStatus;
  note: LocalizedText;
}

export interface RedeemStep {
  title: LocalizedText;
  text: LocalizedText;
}

export interface CodesFile {
  meta: {
    game: string;
    source: string;
    spaceId: string;
    notionBlockId: string;
    updatedAt: string;
    count: number;
  };
  codes: Giftcode[];
  redeemSteps: RedeemStep[];
}
