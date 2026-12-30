import { useEffect, useMemo, useState, type DragEvent, type SetStateAction } from 'react';
import { interpolate, useI18n } from '../lib/i18n';
import {
  equipmentDisplayName,
  equipmentItems,
  equipmentMatchesQuery,
  equipmentOrdered,
  heroesById,
  heroesOrdered,
  heroMatchesQuery,
} from '../lib/data';
import type {
  AttributeKey,
  EquipmentCategory,
  EquipmentItem,
  Hero,
  HeroPosition,
} from '../lib/types';
import { readStorage, writeStorage } from '../lib/labStorage';
import {
  defaultHeroPvpAssignments,
  defaultGearAssignments,
  GEAR_STAR_LEVELS,
  isEmptyAssignments,
  legacyDefaultHeroPvpAssignments,
  legacyDefaultGearAssignments,
  legacyV2DefaultGearAssignments,
  matchesTierAssignments,
  previousDefaultHeroPvpAssignments,
  previousDefaultGearAssignments,
  TIER_KEYS,
  type GearStarLevel,
  type TierAssignments,
  type TierKey,
} from '../lib/tierDefaults';
import { assetUrl, cx } from '../lib/utils';
import { Breadcrumbs, PageHeader, Pill } from '../components/ui';
import { GearFilterBar, HeroFilterBar } from '../components/Filters';
import { GearArtwork } from '../components/GearArtwork';
import { IconTrash, IconTrophy, IconX } from '../components/Icons';
import type { Copy } from '../lib/i18n';

type Mode = 'heroes' | 'gear';
type HeroBanner = 'pvp' | 'eternal-dream';
const LEGACY_HERO_STORAGE_KEY = 'crystal-legends-global:tierlist:v1';
const LEGACY_HERO_PVP_STORAGE_KEY = 'crystal-legends-global:tierlist:pvp:v1';
const PREVIOUS_HERO_PVP_STORAGE_KEY = 'crystal-legends-global:tierlist:pvp:v2';
const HERO_STORAGE_KEYS: Record<HeroBanner, string> = {
  pvp: 'crystal-legends-global:tierlist:pvp:v3',
  'eternal-dream': 'crystal-legends-global:tierlist:eternal-dream:v1',
};
// Pre-star-level storage key: boards saved here belonged to the old 4★ default.
const LEGACY_GEAR_STORAGE_KEY = 'crystal-legends-global:tierlist:gear:v1';
const GEAR_STORAGE_KEYS: Record<GearStarLevel, string> = {
  '3': 'crystal-legends-global:tierlist:gear:3:v4',
  '4': 'crystal-legends-global:tierlist:gear:4:v4',
  '5': 'crystal-legends-global:tierlist:gear:5:v4',
};
const PREVIOUS_GEAR_STORAGE_KEYS: Record<GearStarLevel, string> = {
  '3': 'crystal-legends-global:tierlist:gear:3:v3',
  '4': 'crystal-legends-global:tierlist:gear:4:v3',
  '5': 'crystal-legends-global:tierlist:gear:5:v3',
};
const LEGACY_V2_GEAR_STORAGE_KEYS: Record<GearStarLevel, string> = {
  '3': 'crystal-legends-global:tierlist:gear:3:v2',
  '4': 'crystal-legends-global:tierlist:gear:4:v2',
  '5': 'crystal-legends-global:tierlist:gear:5:v2',
};
const LEGACY_GEAR_STORAGE_KEYS: Record<GearStarLevel, string> = {
  '3': 'crystal-legends-global:tierlist:gear:3:v1',
  '4': 'crystal-legends-global:tierlist:gear:4:v1',
  '5': 'crystal-legends-global:tierlist:gear:5:v1',
};
type Assignments = TierAssignments;
type LegacyTierKey = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';

const GEAR_ITEMS_BY_ID = new Map(equipmentItems.map((item) => [item.id, item]));
const GEAR_ID_BY_SLUG = new Map(equipmentItems.map((item) => [item.slug, item.id]));

// Palette 1 (Prydwen Heat Scale): solid tier label fills on both hero and gear boards.
const TIER_STYLE: Record<TierKey, { fill: string; text: string; zone: string; pick: string }> = {
  T0: {
    fill: '#C4362C',
    text: '#FFFDF7',
    zone: 'border-[#C4362C]/35 bg-[#C4362C]/5',
    pick: 'hover:border-[#C4362C] hover:bg-[#C4362C]/10',
  },
  'T0.5': {
    fill: '#DD6E24',
    text: '#FFFDF7',
    zone: 'border-[#DD6E24]/35 bg-[#DD6E24]/5',
    pick: 'hover:border-[#DD6E24] hover:bg-[#DD6E24]/10',
  },
  T1: {
    fill: '#E3B23C',
    text: '#2E1D10',
    zone: 'border-[#E3B23C]/60 bg-[#E3B23C]/10',
    pick: 'hover:border-[#C99A2D] hover:bg-[#E3B23C]/15',
  },
  T2: {
    fill: '#4D8B5B',
    text: '#FFFDF7',
    zone: 'border-[#4D8B5B]/40 bg-[#4D8B5B]/5',
    pick: 'hover:border-[#4D8B5B] hover:bg-[#4D8B5B]/10',
  },
  T3: {
    fill: '#8B8073',
    text: '#FFFDF7',
    zone: 'border-[#8B8073]/45 bg-[#8B8073]/5',
    pick: 'hover:border-[#8B8073] hover:bg-[#8B8073]/10',
  },
};

const HERO_BANNERS: Array<{ key: HeroBanner; labelKey: 'bannerPvp' | 'bannerEternalDream'; image: string }> = [
  { key: 'pvp', labelKey: 'bannerPvp', image: 'images/heroes/zeus.jpg' },
  { key: 'eternal-dream', labelKey: 'bannerEternalDream', image: 'images/bosses/frenzy-warlock.jpg' },
];

function legacyTierMap(input: Record<string, unknown>): Array<[LegacyTierKey, TierKey]> {
  const has = (key: LegacyTierKey) => Object.prototype.hasOwnProperty.call(input, key);
  if (has('S+')) {
    return [
      ['S+', 'T0'],
      ['S', 'T0.5'],
      ['A', 'T1'],
      ['B', 'T2'],
      ['C', 'T3'],
      ['D', 'T3'],
    ];
  }
  if (has('D')) {
    return [
      ['S', 'T0'],
      ['A', 'T0.5'],
      ['B', 'T1'],
      ['C', 'T2'],
      ['D', 'T3'],
    ];
  }
  return [
    ['S', 'T0'],
    ['A', 'T0.5'],
    ['B', 'T1'],
    ['C', 'T2'],
  ];
}

function sanitize(
  input: unknown,
  validIds: Set<string>,
  resolveId?: (raw: string) => string | undefined,
): Assignments {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const record = input as Record<string, unknown>;
  const buckets: Record<TierKey, string[]> = {
    T0: [],
    'T0.5': [],
    T1: [],
    T2: [],
    T3: [],
  };
  const seen = new Set<string>();
  const collect = (raw: unknown, tier: TierKey) => {
    if (!Array.isArray(raw)) return;
    for (const id of raw) {
      if (typeof id !== 'string') continue;
      const canonical = resolveId ? resolveId(id) : id;
      if (canonical && validIds.has(canonical) && !seen.has(canonical)) {
        seen.add(canonical);
        buckets[tier].push(canonical);
      }
    }
  };

  // New-format keys take precedence when both formats are present.
  for (const tier of TIER_KEYS) collect(record[tier], tier);

  // Backwards-compatible migration from S+/S/A/B/C, S/A/B/C/D and S/A/B/C boards.
  for (const [legacyKey, tier] of legacyTierMap(record)) collect(record[legacyKey], tier);

  const out: Assignments = {};
  for (const tier of TIER_KEYS) {
    if (buckets[tier].length > 0) out[tier] = buckets[tier];
  }
  return out;
}

function HeroBannerTabs({
  value,
  onChange,
}: {
  value: HeroBanner;
  onChange: (next: HeroBanner) => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="tablist"
      aria-label={t.tierList.bannerTabsLabel}
      data-testid="hero-banner-tabs"
      className="grid w-full grid-cols-2 gap-3"
    >
      {HERO_BANNERS.map((banner) => {
        const active = value === banner.key;
        return (
          <button
            key={banner.key}
            type="button"
            role="tab"
            aria-selected={active}
            data-hero-banner={banner.key}
            onClick={() => onChange(banner.key)}
            className={cx(
              'group relative flex h-[84px] items-center justify-center overflow-hidden rounded-xl border-2 px-3 text-center transition-all sm:h-[104px]',
              active
                ? 'border-amber shadow-[0_0_0_2px_rgba(212,134,34,0.22),0_10px_22px_-16px_rgba(58,38,22,0.75)]'
                : 'border-borderwarm/80 hover:border-amber/60',
            )}
          >
            <img
              src={assetUrl(banner.image)}
              alt=""
              aria-hidden="true"
              className={cx(
                'pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_22%] transition-transform duration-300 group-hover:scale-[1.03]',
                active ? 'opacity-70' : 'opacity-45 group-hover:opacity-55',
              )}
              loading="eager"
              decoding="async"
            />
            <span
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(21,13,7,0.55)_0%,rgba(21,13,7,0.74)_100%)]"
              aria-hidden="true"
            />
            <span className="relative z-10 text-[17px] font-extrabold leading-tight tracking-tight text-ivory drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] sm:text-[23px]">
              {t.tierList[banner.labelKey]}
            </span>
            {active && (
              <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-amber" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function HeroTile({
  hero,
  selected,
  onSelect,
  onRemove,
  removable,
  t,
}: {
  hero: Hero;
  selected?: boolean;
  onSelect?: () => void;
  onRemove?: () => void;
  removable?: boolean;
  t: Copy;
}) {
  return (
    <div className="group flex w-[58px] shrink-0 flex-col items-center gap-1 sm:w-[64px]">
      <button
        type="button"
        draggable
        onDragStart={(event: DragEvent<HTMLButtonElement>) => {
          event.dataTransfer.setData('text/plain', hero.id);
          if (onSelect) onSelect();
        }}
        onClick={removable ? onRemove : onSelect}
        aria-label={removable ? interpolate(t.tierList.removeFromTier, { name: hero.name }) : hero.name}
        aria-pressed={selected}
        title={hero.name}
        className={cx(
          'relative aspect-[328/526] w-full overflow-hidden rounded-md border-2 bg-[#2a1a0e] transition',
          selected ? 'border-teal ring-2 ring-teal/30' : 'border-amber/70 hover:border-teal',
        )}
      >
        <img
          src={assetUrl(hero.image)}
          alt={hero.name}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <span className="portrait-vignette" aria-hidden="true" />
        {removable && (
          <span className="absolute right-0.5 top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2a1a0e]/85 text-ivory opacity-0 transition group-hover:opacity-100">
            <IconX size={10} />
          </span>
        )}
      </button>
      <span className="line-clamp-2 w-full break-words text-center text-[11px] font-semibold leading-tight text-inksoft">
        {hero.name}
      </span>
    </div>
  );
}

function GearTile({
  item,
  selected,
  onSelect,
  onRemove,
  removable,
  t,
  lang,
}: {
  item: EquipmentItem;
  selected?: boolean;
  onSelect?: () => void;
  onRemove?: () => void;
  removable?: boolean;
  t: Copy;
  lang: 'vi' | 'en';
}) {
  const name = equipmentDisplayName(item, lang);
  const isUnique = item.category === 'unique';
  return (
    <div className="group flex w-[92px] shrink-0 flex-col items-center gap-1 sm:w-[106px]">
      <button
        type="button"
        draggable
        onDragStart={(event: DragEvent<HTMLButtonElement>) => {
          event.dataTransfer.setData('text/plain', item.id);
          if (onSelect) onSelect();
        }}
        onClick={removable ? onRemove : onSelect}
        aria-label={removable ? interpolate(t.tierList.removeFromTier, { name }) : name}
        aria-pressed={selected}
        title={`${name} · ${isUnique ? t.equipment.categoryUnique : t.equipment.categoryCommon}`}
        className="group relative block w-full text-left transition"
      >
        <GearArtwork
          image={item.image}
          name={name}
          category={item.category}
          compact
          className={cx(
            'rounded-md border-2 transition',
            selected
              ? 'border-teal ring-2 ring-teal/30'
              : isUnique
                ? 'border-amber/70 group-hover:border-teal'
                : 'border-teal/55 group-hover:border-amber',
          )}
        >
          {removable && (
            <span className="absolute right-0.5 top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2a1a0e]/85 text-ivory opacity-0 transition group-hover:opacity-100">
              <IconX size={10} />
            </span>
          )}
        </GearArtwork>
      </button>
      <span className="w-full truncate text-center text-[9.5px] font-semibold leading-tight text-inksoft">
        {name}
      </span>
    </div>
  );
}

export function TierListPage({ mode }: { mode: Mode }) {
  const { t, lang } = useI18n();
  const [heroBoards, setHeroBoards] = useState<Record<HeroBanner, Assignments>>(() => {
    const validIds = new Set(heroesById.keys());
    const currentPvpRaw = readStorage<unknown>(HERO_STORAGE_KEYS.pvp, null);
    let pvp: Assignments;
    if (currentPvpRaw !== null) {
      const current = sanitize(currentPvpRaw, validIds);
      pvp = isEmptyAssignments(current) ? defaultHeroPvpAssignments() : current;
    } else {
      const previousRaw = readStorage<unknown>(PREVIOUS_HERO_PVP_STORAGE_KEY, null);
      if (previousRaw !== null) {
        const previous = sanitize(previousRaw, validIds);
        pvp =
          isEmptyAssignments(previous) ||
          matchesTierAssignments(previous, previousDefaultHeroPvpAssignments())
            ? defaultHeroPvpAssignments()
            : previous;
      } else {
        const legacyRaw =
          readStorage<unknown>(LEGACY_HERO_PVP_STORAGE_KEY, null) ??
          readStorage<unknown>(LEGACY_HERO_STORAGE_KEY, null);
        const legacy = sanitize(legacyRaw, validIds);
        pvp =
          isEmptyAssignments(legacy) ||
          matchesTierAssignments(legacy, legacyDefaultHeroPvpAssignments())
            ? defaultHeroPvpAssignments()
            : legacy;
      }
    }
    return {
      pvp,
      'eternal-dream': sanitize(readStorage<unknown>(HERO_STORAGE_KEYS['eternal-dream'], {}), validIds),
    };
  });
  const [gearBoards, setGearBoards] = useState<Record<GearStarLevel, Assignments>>(() => {
    const validIds = new Set(GEAR_ITEMS_BY_ID.keys());
    const resolveId = (raw: string) =>
      GEAR_ID_BY_SLUG.get(raw) ?? (validIds.has(raw) ? raw : undefined);
    const boards = {} as Record<GearStarLevel, Assignments>;
    for (const star of GEAR_STAR_LEVELS) {
      const currentRaw = readStorage<unknown>(GEAR_STORAGE_KEYS[star], null);
      if (currentRaw !== null) {
        const current = sanitize(currentRaw, validIds, resolveId);
        boards[star] = isEmptyAssignments(current) ? defaultGearAssignments(star) : current;
        continue;
      }

      // v3 boards: refresh unmodified defaults to the sorted A -> Z ranking,
      // while preserving any custom board saved by returning visitors.
      const previousRaw = readStorage<unknown>(PREVIOUS_GEAR_STORAGE_KEYS[star], null);
      if (previousRaw !== null) {
        const previous = sanitize(previousRaw, validIds, resolveId);
        boards[star] =
          !isEmptyAssignments(previous) &&
          !matchesTierAssignments(previous, previousDefaultGearAssignments(star))
            ? previous
            : defaultGearAssignments(star);
        continue;
      }

      // v2 boards: same refresh-or-preserve rule.
      const legacyV2Raw = readStorage<unknown>(LEGACY_V2_GEAR_STORAGE_KEYS[star], null);
      if (legacyV2Raw !== null) {
        const legacyV2 = sanitize(legacyV2Raw, validIds, resolveId);
        boards[star] =
          !isEmptyAssignments(legacyV2) &&
          !matchesTierAssignments(legacyV2, legacyV2DefaultGearAssignments(star))
            ? legacyV2
            : defaultGearAssignments(star);
        continue;
      }

      // v1 / pre-star-level boards: same refresh-or-preserve rule.
      const legacyRaw =
        readStorage<unknown>(LEGACY_GEAR_STORAGE_KEYS[star], null) ??
        (star === '4' ? readStorage<unknown>(LEGACY_GEAR_STORAGE_KEY, null) : null);
      const legacy = sanitize(legacyRaw, validIds, resolveId);
      if (
        !isEmptyAssignments(legacy) &&
        !matchesTierAssignments(legacy, legacyDefaultGearAssignments(star))
      ) {
        boards[star] = legacy;
      } else {
        boards[star] = defaultGearAssignments(star);
      }
    }
    return boards;
  });
  const [gearStar, setGearStar] = useState<GearStarLevel>('3');
  const [heroBanner, setHeroBanner] = useState<HeroBanner>('pvp');
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [selectedGearId, setSelectedGearId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [heroAttribute, setHeroAttribute] = useState<AttributeKey | 'all'>('all');
  const [heroPosition, setHeroPosition] = useState<HeroPosition | 'all'>('all');
  const [heroStars, setHeroStars] = useState<1 | 2 | 3 | 'all'>('all');
  const [gearFilter, setGearFilter] = useState<'all' | EquipmentCategory>('all');

  const isHeroes = mode === 'heroes';
  const gearById = GEAR_ITEMS_BY_ID;
  const gearAssignments = gearBoards[gearStar];

  useEffect(() => {
    writeStorage(HERO_STORAGE_KEYS.pvp, heroBoards.pvp);
    writeStorage(HERO_STORAGE_KEYS['eternal-dream'], heroBoards['eternal-dream']);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(PREVIOUS_HERO_PVP_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_HERO_PVP_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_HERO_STORAGE_KEY);
    } catch {
      // Storage can be unavailable (private mode / quota); the UI stays usable in memory.
    }
  }, [heroBoards]);

  useEffect(() => {
    for (const star of GEAR_STAR_LEVELS) writeStorage(GEAR_STORAGE_KEYS[star], gearBoards[star]);
    if (typeof window === 'undefined') return;
    try {
      for (const key of Object.values(PREVIOUS_GEAR_STORAGE_KEYS)) window.localStorage.removeItem(key);
      for (const key of Object.values(LEGACY_V2_GEAR_STORAGE_KEYS)) window.localStorage.removeItem(key);
      for (const key of Object.values(LEGACY_GEAR_STORAGE_KEYS)) window.localStorage.removeItem(key);
      window.localStorage.removeItem(LEGACY_GEAR_STORAGE_KEY);
    } catch {
      // Storage can be unavailable (private mode / quota); the UI stays usable in memory.
    }
  }, [gearBoards]);

  useEffect(() => {
    setSelectedHeroId(null);
    setSelectedGearId(null);
    setQuery('');
    setHeroAttribute('all');
    setHeroPosition('all');
    setHeroStars('all');
    setGearFilter('all');
  }, [mode, heroBanner]);

  const assignments = isHeroes ? heroBoards[heroBanner] : gearAssignments;
  const setAssignments = (updater: SetStateAction<Assignments>) => {
    if (isHeroes) {
      setHeroBoards((prev) => ({
        ...prev,
        [heroBanner]:
          typeof updater === 'function'
            ? (updater as (current: Assignments) => Assignments)(prev[heroBanner])
            : updater,
      }));
    } else {
      setGearBoards((prev) => ({
        ...prev,
        [gearStar]:
          typeof updater === 'function'
            ? (updater as (current: Assignments) => Assignments)(prev[gearStar])
            : updater,
      }));
    }
  };
  const selectedId = isHeroes ? selectedHeroId : selectedGearId;
  const setSelectedId = isHeroes ? setSelectedHeroId : setSelectedGearId;

  const placedIds = useMemo(() => {
    const set = new Set<string>();
    for (const tier of TIER_KEYS) for (const id of assignments[tier] ?? []) set.add(id);
    return set;
  }, [assignments]);

  const heroFilterActive =
    Boolean(query.trim()) ||
    heroAttribute !== 'all' ||
    heroPosition !== 'all' ||
    heroStars !== 'all';

  const heroMatchesFilters = (hero: Hero) => {
    if (heroAttribute !== 'all' && hero.attribute !== heroAttribute) return false;
    if (heroPosition !== 'all' && hero.position !== heroPosition) return false;
    if (heroStars !== 'all' && hero.initialStars !== heroStars) return false;
    if (query.trim() && !heroMatchesQuery(hero, query)) return false;
    return true;
  };

  const unrankedHeroes = useMemo(
    () =>
      heroesOrdered.filter((hero) => {
        if (placedIds.has(hero.id)) return false;
        return heroMatchesFilters(hero);
      }),
    [placedIds, query, heroAttribute, heroPosition, heroStars],
  );

  const unrankedGear = useMemo(
    () =>
      equipmentOrdered.filter((item) => {
        if (placedIds.has(item.id)) return false;
        if (gearFilter !== 'all' && item.category !== gearFilter) return false;
        if (query.trim() && !equipmentMatchesQuery(item, query)) return false;
        return true;
      }),
    [placedIds, query, gearFilter],
  );

  const selectedHero = selectedHeroId ? heroesById.get(selectedHeroId) : undefined;
  const selectedGear = selectedGearId ? gearById.get(selectedGearId) : undefined;
  const selectedItem: { id: string; name: string } | undefined =
    mode === 'heroes'
      ? selectedHero
        ? { id: selectedHero.id, name: selectedHero.name }
        : undefined
      : selectedGear
        ? { id: selectedGear.id, name: equipmentDisplayName(selectedGear, lang) }
        : undefined;

  const placeItem = (id: string, tier: TierKey) => {
    const valid = mode === 'heroes' ? heroesById.has(id) : gearById.has(id);
    if (!valid) return;
    setAssignments((prev) => {
      const next: Assignments = {};
      for (const key of TIER_KEYS) {
        const list = (prev[key] ?? []).filter((itemId) => itemId !== id);
        if (list.length > 0) next[key] = list;
      }
      next[tier] = [...(next[tier] ?? []), id];
      return next;
    });
    setSelectedId(null);
  };

  const removeItem = (id: string) => {
    setAssignments((prev) => {
      const next: Assignments = {};
      for (const key of TIER_KEYS) {
        const list = (prev[key] ?? []).filter((itemId) => itemId !== id);
        if (list.length > 0) next[key] = list;
      }
      return next;
    });
  };

  const handleTierClick = (tier: TierKey) => {
    if (selectedId) placeItem(selectedId, tier);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, tier: TierKey) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain');
    if (id) placeItem(id, tier);
  };

  const resetBoard = () => {
    if (isHeroes) {
      setAssignments(heroBanner === 'pvp' ? defaultHeroPvpAssignments() : {});
    } else {
      setAssignments(defaultGearAssignments(gearStar));
    }
    setSelectedId(null);
  };

  const changeGearStar = (next: GearStarLevel) => {
    setGearStar(next);
    setSelectedGearId(null);
  };

  const resetFilters = () => {
    setQuery('');
    if (isHeroes) {
      setHeroAttribute('all');
      setHeroPosition('all');
      setHeroStars('all');
    } else {
      setGearFilter('all');
    }
  };

  const total = placedIds.size;
  const unrankedCount = isHeroes ? unrankedHeroes.length : unrankedGear.length;
  const totalItems = isHeroes ? heroesOrdered.length : equipmentItems.length;
  const pickHint = selectedItem
    ? interpolate(t.tierList.pickHint, { name: selectedItem.name })
    : t.tierList.pickHintIdle;

  return (
    <div className="space-y-4">
      <Breadcrumbs items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.tierList.breadcrumb }]} />

      <PageHeader
        title={t.tierList.title}
        meta={interpolate(t.tierList.placed, { count: total })}
        description={isHeroes ? t.tierList.heroesSubtitle : t.tierList.gearSubtitle}
      />

      {isHeroes && <HeroBannerTabs value={heroBanner} onChange={setHeroBanner} />}

      {isHeroes ? (
        <HeroFilterBar
          query={query}
          onQueryChange={setQuery}
          attribute={heroAttribute}
          onAttributeChange={setHeroAttribute}
          position={heroPosition}
          onPositionChange={setHeroPosition}
          stars={heroStars}
          onStarsChange={setHeroStars}
          onReset={resetFilters}
          searchPlaceholder={t.tierList.searchPlaceholder}
          testId="tierlist-hero-filter-bar"
        />
      ) : (
        <GearFilterBar
          query={query}
          onQueryChange={setQuery}
          category={gearFilter}
          onCategoryChange={setGearFilter}
          onReset={resetFilters}
          testId="tierlist-gear-filter-bar"
        />
      )}

      {!isHeroes && (
        <div className="flex flex-wrap items-center gap-2" data-testid="gear-star-switcher">
          <span className="text-[11.5px] font-semibold text-inksoft">{t.tierList.starSwitcherLabel}</span>
          <div
            role="group"
            aria-label={t.tierList.starSwitcherLabel}
            className="inline-flex items-center rounded-lg border border-borderwarm bg-paper/80 p-0.5"
          >
            {GEAR_STAR_LEVELS.map((star) => {
              const active = gearStar === star;
              return (
                <button
                  key={star}
                  type="button"
                  data-testid={`gear-star-${star}`}
                  data-star={star}
                  aria-pressed={active}
                  onClick={() => changeGearStar(star)}
                  className={cx(
                    'min-w-[42px] rounded-md px-2.5 py-1 text-[12px] font-extrabold leading-none transition-colors',
                    active
                      ? 'bg-amber text-[#2b1a0e] shadow-sm'
                      : 'text-inksoft hover:bg-amberwash/70 hover:text-ink',
                  )}
                >
                  {star}★
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-muted">{t.tierList.starSwitcherCommon}</span>
        </div>
      )}

      <div className="space-y-2.5" data-testid="tier-rows" data-tierlist-mode={mode}>
        {TIER_KEYS.map((tier) => {
          const ids = assignments[tier] ?? [];
          const visibleIds =
            isHeroes && heroFilterActive
              ? ids.filter((id) => {
                  const hero = heroesById.get(id);
                  return hero ? heroMatchesFilters(hero) : false;
                })
              : ids;
          const isHeroIdRow = isHeroes
            ? visibleIds
                .map((id) => heroesById.get(id))
                .filter((hero): hero is Hero => Boolean(hero))
            : [];
          const style = TIER_STYLE[tier];
          return (
            <div
              key={tier}
              data-tier={tier}
              className={cx(
                'flex items-stretch overflow-hidden rounded-lg border transition-colors',
                style.zone,
                selectedId && cx('cursor-pointer', style.pick),
              )}
              onClick={() => handleTierClick(tier)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, tier)}
            >
              <div
                data-testid="tier-row-label"
                data-tier-label={tier}
                style={{ backgroundColor: style.fill, color: style.text }}
                className="flex w-[72px] shrink-0 items-center justify-center px-1 text-center sm:w-[80px]"
              >
                <span className="whitespace-nowrap text-[14px] font-black leading-none sm:text-[16px]">
                  {tier}
                </span>
              </div>
              <div
                className={cx(
                  'flex flex-1 flex-wrap items-start gap-2 px-2.5 py-3',
                  (ids.length === 0 || visibleIds.length === 0) && 'min-h-[64px]',
                )}
              >
                {ids.length === 0 ? (
                  <div className="flex min-h-[64px] w-full items-center justify-center rounded-md border border-dashed border-borderwarm/80 px-3 text-[12px] text-muted">
                    {t.tierList.emptyTier}
                  </div>
                ) : visibleIds.length === 0 ? null : isHeroes ? (
                  isHeroIdRow.map((hero) => (
                    <div
                      key={hero.id}
                      className="group"
                      onClick={(event) => {
                        if (selectedId) event.stopPropagation();
                      }}
                    >
                      <HeroTile hero={hero} t={t} removable onRemove={() => removeItem(hero.id)} />
                    </div>
                  ))
                ) : (
                  visibleIds
                    .map((id) => gearById.get(id))
                    .filter((item): item is EquipmentItem => Boolean(item))
                    .map((item) => (
                      <div
                        key={item.id}
                        className="group"
                        onClick={(event) => {
                          if (selectedId) event.stopPropagation();
                        }}
                      >
                        <GearTile
                          item={item}
                          t={t}
                          lang={lang}
                          removable
                          onRemove={() => removeItem(item.id)}
                        />
                      </div>
                    ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-borderwarm/80 bg-cream/45 px-3 py-2.5">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft">
            <IconTrophy size={15} className="mt-0.5 shrink-0 text-amber" />
            <span>
              {isHeroes ? t.tierList.note : t.tierList.gearNote}{' '}
              <span className="font-semibold text-ink">{pickHint}</span>
            </span>
          </p>
          <button
            type="button"
            onClick={resetBoard}
            data-testid="tierlist-reset"
            className="btn px-2.5 py-1.5 text-[11.5px]"
          >
            <IconTrash size={13} />
            {t.tierList.reset}
          </button>
        </div>

        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">{t.tierList.unrankedTitle}</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">
            {interpolate(isHeroes ? t.tierList.unrankedSub : t.tierList.unrankedGearSub, {
              count: unrankedCount,
            })}
          </p>
        </div>

        {unrankedCount === 0 ? (
          <div className="panel px-4 py-8 text-center text-[13px] text-muted">
            {placedIds.size === totalItems ? t.tierList.emptyUnranked : t.heroes.empty}
          </div>
        ) : (
          <div className="panel flex flex-wrap gap-2.5 p-3" data-testid="tierlist-unranked">
            {isHeroes
              ? unrankedHeroes.map((hero) => (
                  <HeroTile
                    key={hero.id}
                    hero={hero}
                    t={t}
                    selected={selectedHeroId === hero.id}
                    onSelect={() =>
                      setSelectedHeroId((prev) => (prev === hero.id ? null : hero.id))
                    }
                  />
                ))
              : unrankedGear.map((item) => (
                  <GearTile
                    key={item.id}
                    item={item}
                    t={t}
                    lang={lang}
                    selected={selectedGearId === item.id}
                    onSelect={() =>
                      setSelectedGearId((prev) => (prev === item.id ? null : item.id))
                    }
                  />
                ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
          <Pill className="border-teal/40 bg-tealwash/60 text-tealdeep">{t.tierList.saved}</Pill>
          <span>{t.tierList.dragHint}</span>
        </div>
      </section>
    </div>
  );
}
