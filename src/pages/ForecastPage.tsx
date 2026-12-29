import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { interpolate, useI18n, type Lang } from '../lib/i18n';
import {
  forecastFeaturedAwakenings,
  forecastFile,
  forecastGear,
  forecastPendingAwakenings,
  forecastUpcomingHeroes,
  getAttributeMeta,
  heroesBySlug,
  scheduleEntries,
} from '../lib/data';
import type {
  AttributeKey,
  ForecastAwakening,
  ForecastGearItem,
  ForecastUpcomingHero,
  ScheduleEntry,
} from '../lib/types';
import { assetUrl, cx, formatDate, normalizeText } from '../lib/utils';
import { Breadcrumbs, EmptyState, PageHeader, SearchInput } from '../components/ui';
import {
  IconAgility,
  IconCheck,
  IconClock,
  IconGem,
  IconIntelligence,
  IconSparkles,
  IconStrength,
} from '../components/Icons';

type ForecastTab = 'heroes' | 'awakenings' | 'gear';
type StatusKey = 'upcoming' | 'pending' | 'in';
type GearCategoryFilter = 'unique' | 'common';

type UnifiedHeroRow = {
  key: string;
  slug: string;
  name: string;
  attribute: AttributeKey;
  image: string;
  globalOrder: number;
  globalDate: string;
  globalDateConfirmed: boolean;
  soulChest3Date: string;
  soulChest3Confirmed: boolean;
  status: StatusKey;
  heroSlug: string | null;
  searchFields: string[];
};

function AttributeIcon({ attribute, size = 15 }: { attribute: AttributeKey; size?: number }) {
  if (attribute === 'strength') return <IconStrength size={size} />;
  if (attribute === 'agility') return <IconAgility size={size} />;
  if (attribute === 'intelligence') return <IconIntelligence size={size} />;
  return null;
}

function formatForecastDate(iso: string, lang: Lang): string {
  if (!iso) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  if (lang === 'vi') return formatDate(iso);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function normalizeFields(fields: Array<string | null | undefined>): string[] {
  return fields.filter((field): field is string => Boolean(field)).map((field) => normalizeText(field));
}

function matchesTokens(fields: string[], query: string): boolean {
  const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = fields.join(' ');
  return tokens.every((token) => haystack.includes(token));
}

function statusLabel(status: StatusKey, t: ReturnType<typeof useI18n>['t']): string {
  if (status === 'upcoming') return t.forecast.statusUpcoming;
  if (status === 'pending') return t.forecast.statusPending;
  return t.forecast.statusIn;
}

function StatusPill({ status }: { status: StatusKey }) {
  const { t } = useI18n();
  const styles =
    status === 'upcoming'
      ? 'border-teal/50 bg-tealwash text-tealdeep'
      : status === 'pending'
        ? 'border-amber/55 bg-amberwash text-[#8a5214]'
        : 'border-teal/45 bg-tealwash/80 text-tealdeep';
  return (
    <span
      data-testid="forecast-status-pill"
      data-status={status}
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold leading-tight',
        styles,
      )}
    >
      {status === 'in' ? (
        <IconCheck size={10} />
      ) : status === 'upcoming' ? (
        <IconSparkles size={10} />
      ) : (
        <IconClock size={10} />
      )}
      {statusLabel(status, t)}
    </span>
  );
}

function NextCard({
  label,
  testId,
  dateIso,
  onClick,
  children,
}: {
  label: string;
  testId: string;
  dateIso?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      data-date={dateIso}
      className="panel flex h-full min-w-0 flex-col gap-2 p-3.5 text-left transition-colors hover:border-teal/55 hover:bg-paper"
    >
      <span className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-muted">{label}</span>
      {children}
    </button>
  );
}

function AwakeningCard({
  item,
  featured,
}: {
  item: ForecastAwakening;
  featured?: boolean;
}) {
  const { t, lang } = useI18n();
  const exists = heroesBySlug.has(item.slug) && item.globalHero;
  const localizedName = item.awakeningName[lang];
  const secondaryName = lang === 'vi' ? item.awakeningName.en : '';
  const content = (
    <>
      <span
        className={cx(
          'relative block shrink-0 overflow-hidden rounded-lg border bg-[#2a1a0e]',
          featured ? 'h-[112px] w-[70px] border-amber/70' : 'h-[88px] w-[55px] border-amber/60',
        )}
      >
        <img
          data-testid="forecast-awakening-image"
          src={assetUrl(item.image)}
          alt={interpolate(t.forecast.heroPortrait, { name: item.name })}
          className="h-full w-full object-cover"
          loading="eager"
          decoding="async"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span
            data-testid="forecast-awakening-name"
            className={cx(
              'truncate font-extrabold tracking-tight text-ink',
              featured ? 'text-[15px]' : 'text-[13.5px]',
            )}
          >
            {item.name}
          </span>
          <span
            data-testid="forecast-awakening-attribute"
            data-attribute={item.attribute}
            title={interpolate(t.forecast.attributeLabel, {
              attribute: getAttributeMeta(item.attribute).label[lang],
            })}
            aria-label={interpolate(t.forecast.attributeLabel, {
              attribute: getAttributeMeta(item.attribute).label[lang],
            })}
            className="inline-flex shrink-0 items-center"
          >
            <AttributeIcon attribute={item.attribute} size={featured ? 17 : 14} />
          </span>
        </span>
        <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.06em] text-muted">
          {t.forecast.awakeningItemLabel}
        </span>
        <span
          data-testid="forecast-awakening-item"
          data-lang={lang}
          className="block text-[12.5px] font-bold leading-snug text-ink"
        >
          {localizedName}
        </span>
        {secondaryName && (
          <span
            data-testid="forecast-awakening-item-en"
            className="block text-[11px] leading-snug text-muted"
          >
            {secondaryName}
          </span>
        )}
        {!featured && (
          <span className="mt-1.5 inline-flex items-center rounded border border-teal/45 bg-tealwash/70 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.04em] text-tealdeep">
            {t.forecast.awakeningCnBadge}
          </span>
        )}
      </span>
      {exists && (
        <span className="mt-1.5 inline-flex items-center text-[10.5px] font-bold text-teal">
          {t.common.viewDetails} →
        </span>
      )}
    </>
  );
  const className = cx(
    'panel flex gap-3 p-3 transition-colors hover:border-teal/55 hover:bg-paper',
    featured && 'border-amber/55 bg-paper/85',
  );
  if (exists) {
    return (
      <Link
        to={`/heroes/${item.slug}`}
        data-testid={featured ? 'forecast-featured-awakening' : 'forecast-awakening-card'}
        data-slug={item.slug}
        className={className}
      >
        {content}
      </Link>
    );
  }
  return (
    <div
      data-testid={featured ? 'forecast-featured-awakening' : 'forecast-awakening-card'}
      data-slug={item.slug}
      className={className}
    >
      {content}
    </div>
  );
}

function GearCategoryPill({ category }: { category: GearCategoryFilter }) {
  const { t } = useI18n();
  const isUnique = category === 'unique';
  return (
    <span
      data-testid="forecast-gear-category"
      data-category={category}
      style={
        isUnique
          ? { backgroundColor: '#D48622', borderColor: '#D48622', color: '#2b1a0e' }
          : { backgroundColor: '#FFFFFF', borderColor: '#D4BE8E', color: '#3A2616' }
      }
      className="inline-flex w-fit shrink-0 items-center rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold leading-tight"
    >
      {isUnique ? t.forecast.gearUnique : t.forecast.gearCommon}
    </span>
  );
}

function buildUnifiedHeroRows(): UnifiedHeroRow[] {
  const scheduleRows: UnifiedHeroRow[] = scheduleEntries.map((entry: ScheduleEntry) => {
    const hero = heroesBySlug.get(entry.heroSlug ?? entry.slug);
    const heroSlug = hero ? hero.slug : null;
    const status: StatusKey = entry.globalChest3Status === 'in' ? 'in' : 'pending';
    const attrMeta = getAttributeMeta(entry.attribute);
    const row: UnifiedHeroRow = {
      key: `schedule-${entry.id}`,
      slug: entry.slug,
      name: hero?.name ?? entry.name,
      attribute: entry.attribute,
      image: hero?.image ?? `images/heroes/${entry.heroSlug ?? entry.slug}.jpg`,
      globalOrder: entry.globalOrder,
      globalDate: entry.globalStart,
      globalDateConfirmed: entry.globalStartConfirmed,
      soulChest3Date: entry.globalChest3Date,
      soulChest3Confirmed: entry.globalChest3DateConfirmed,
      status,
      heroSlug,
      searchFields: [],
    };
    row.searchFields = normalizeFields([
      row.name,
      row.slug,
      row.attribute,
      attrMeta.label.vi,
      attrMeta.label.en,
      attrMeta.filterLabel.vi,
      attrMeta.filterLabel.en,
      status === 'in' ? 'Đã vào Rương Hồn 3' : 'Chờ Rương Hồn 3',
      status === 'in' ? 'In Soul Chest III' : 'Pending Soul Chest III',
    ]);
    return row;
  });

  const forecastRows: UnifiedHeroRow[] = forecastUpcomingHeroes.map((hero: ForecastUpcomingHero) => {
    const attrMeta = getAttributeMeta(hero.attribute);
    const row: UnifiedHeroRow = {
      key: `forecast-${hero.slug}`,
      slug: hero.slug,
      name: hero.name,
      attribute: hero.attribute,
      image: hero.image,
      globalOrder: hero.globalOrder,
      globalDate: hero.globalReleaseDate,
      globalDateConfirmed: hero.globalReleaseConfirmed,
      soulChest3Date: hero.soulChest3Date,
      soulChest3Confirmed: hero.soulChest3Confirmed,
      status: 'upcoming',
      heroSlug: heroesBySlug.has(hero.slug) ? hero.slug : null,
      searchFields: [],
    };
    row.searchFields = normalizeFields([
      row.name,
      row.slug,
      row.attribute,
      attrMeta.label.vi,
      attrMeta.label.en,
      attrMeta.filterLabel.vi,
      attrMeta.filterLabel.en,
      'Sắp ra mắt',
      'Upcoming',
    ]);
    return row;
  });

  return [...scheduleRows, ...forecastRows].sort((a, b) => a.globalOrder - b.globalOrder);
}

export function ForecastPage() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<ForecastTab>('heroes');
  const [query, setQuery] = useState('');
  const [statusFilters, setStatusFilters] = useState<Set<StatusKey>>(new Set());
  const [gearFilters, setGearFilters] = useState<Set<GearCategoryFilter>>(new Set());

  const heroRows = useMemo(() => buildUnifiedHeroRows(), []);

  const toggleStatus = (status: StatusKey) => {
    setStatusFilters((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const toggleGear = (category: GearCategoryFilter) => {
    setGearFilters((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const filteredHeroRows = useMemo(() => {
    return heroRows.filter((row) => {
      if (statusFilters.size > 0 && !statusFilters.has(row.status)) return false;
      return matchesTokens(row.searchFields, query);
    });
  }, [heroRows, query, statusFilters]);

  const featuredSearchFields = useMemo(
    () =>
      new Map(
        forecastFeaturedAwakenings.map((item) => [
          item.slug,
          normalizeFields([
            item.name,
            item.slug,
            item.attribute,
            item.awakeningName.vi,
            item.awakeningName.en,
            getAttributeMeta(item.attribute).label.vi,
            getAttributeMeta(item.attribute).label.en,
          ]),
        ]),
      ),
    [],
  );

  const pendingSearchFields = useMemo(
    () =>
      new Map(
        forecastPendingAwakenings.map((item) => [
          item.slug,
          normalizeFields([
            item.name,
            item.slug,
            item.attribute,
            item.awakeningName.vi,
            item.awakeningName.en,
            getAttributeMeta(item.attribute).label.vi,
            getAttributeMeta(item.attribute).label.en,
          ]),
        ]),
      ),
    [],
  );

  const filteredFeatured = forecastFeaturedAwakenings.filter((item) =>
    matchesTokens(featuredSearchFields.get(item.slug) ?? [], query),
  );
  const filteredPending = forecastPendingAwakenings.filter((item) =>
    matchesTokens(pendingSearchFields.get(item.slug) ?? [], query),
  );

  const filteredGear = useMemo(() => {
    return forecastGear.filter((item: ForecastGearItem) => {
      if (gearFilters.size > 0 && !gearFilters.has(item.category)) return false;
      const fields = normalizeFields([
        item.name,
        item.nameEn,
        item.slug,
        item.category,
        item.summary.vi,
        item.summary.en,
        item.category === 'unique' ? 'Unique Gear' : 'Common Gear',
      ]);
      return matchesTokens(fields, query);
    });
  }, [gearFilters, query]);

  const statusFilterOptions: Array<{ key: StatusKey; label: string; testId: string }> = [
    { key: 'upcoming', label: t.forecast.statusUpcoming, testId: 'forecast-status-upcoming' },
    { key: 'pending', label: t.forecast.statusPending, testId: 'forecast-status-pending' },
    { key: 'in', label: t.forecast.statusIn, testId: 'forecast-status-in' },
  ];

  const nextHero = forecastFile.nextCycle.hero;
  const nextChest = forecastFile.nextCycle.soulChest3;
  const nextAwakeningsDate = forecastFile.nextCycle.awakenings.date;
  const featuredNames = forecastFile.nextCycle.awakenings.names;
  const nextGearCount = forecastFile.nextCycle.gear.slugs.length;
  const metaText = interpolate(t.forecast.meta, {
    heroes: forecastUpcomingHeroes.length,
    awakenings: forecastFeaturedAwakenings.length + forecastPendingAwakenings.length,
    gear: forecastGear.length,
  });

  const heroEmpty = filteredHeroRows.length === 0;
  const awakeningEmpty = filteredFeatured.length === 0 && filteredPending.length === 0;
  const gearEmpty = filteredGear.length === 0;

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.forecast.breadcrumb }]}
      />

      <PageHeader title={t.forecast.title} meta={metaText} description={t.forecast.notice} />

      <section aria-labelledby="forecast-next-heading" data-testid="forecast-next-strip" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="forecast-next-heading"
            className="text-[16px] font-extrabold tracking-tight text-ink sm:text-[18px]"
          >
            {t.forecast.nextStripTitle}
          </h2>
          {forecastFile.meta.asOf && (
            <p className="text-[11.5px] font-medium text-muted">
              {interpolate(t.forecast.asOf, {
                date: formatForecastDate(forecastFile.meta.asOf, lang),
                patch: `${t.patch.dome} (${t.patch.o2})`,
              })}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <NextCard
            label={t.forecast.nextHeroLabel}
            testId="forecast-next-hero"
            dateIso={nextHero.date}
            onClick={() => setTab('heroes')}
          >
            <span className="flex items-center gap-2.5">
              <span className="h-[46px] w-[30px] shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]">
                <img
                  src={assetUrl(nextHero.image)}
                  alt={interpolate(t.forecast.heroPortrait, { name: nextHero.name })}
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[15px] font-extrabold leading-tight text-ink">
                  <span className="truncate">{nextHero.name}</span>
                  <AttributeIcon attribute={nextHero.attribute} size={16} />
                </span>
                <span className="mt-0.5 block text-[11.5px] font-bold text-tealdeep">
                  {interpolate(t.forecast.nextHeroNote, {
                    date: formatForecastDate(nextHero.date, lang),
                  })}
                </span>
              </span>
            </span>
          </NextCard>

          <NextCard
            label={t.forecast.nextSoulLabel}
            testId="forecast-next-soul-chest3"
            dateIso={nextChest.date}
            onClick={() => setTab('heroes')}
          >
            <span className="flex items-center gap-2.5">
              <span className="h-[46px] w-[30px] shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]">
                {nextChest.image && (
                  <img
                    src={assetUrl(nextChest.image)}
                    alt={interpolate(t.forecast.heroPortrait, { name: nextChest.name })}
                    className="h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold leading-tight text-ink">
                  {nextChest.name}
                </span>
                <span className="mt-0.5 block text-[11.5px] font-bold text-[#8a5214]">
                  {formatForecastDate(nextChest.date, lang)}
                </span>
                <span className="block text-[10.5px] leading-snug text-muted">
                  {t.forecast.nextSoulNote}
                </span>
              </span>
            </span>
          </NextCard>

          <NextCard
            label={t.forecast.nextAwakeningLabel}
            testId="forecast-next-awakenings"
            dateIso={nextAwakeningsDate}
            onClick={() => setTab('awakenings')}
          >
            <span className="flex items-center gap-2">
              <span className="flex shrink-0 items-center">
                {forecastFeaturedAwakenings.map((item) => (
                  <span
                    key={item.slug}
                    className="-ml-1.5 inline-flex h-[42px] w-[28px] overflow-hidden rounded border border-amber/70 bg-[#2a1a0e] first:ml-0"
                  >
                    <img
                      src={assetUrl(item.image)}
                      alt={interpolate(t.forecast.heroPortrait, { name: item.name })}
                      className="h-full w-full object-cover"
                      loading="eager"
                      decoding="async"
                    />
                  </span>
                ))}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-extrabold leading-snug text-ink">
                  {featuredNames.join(' & ')}
                </span>
                <span className="mt-0.5 block text-[11.5px] font-bold text-[#8a5214]">
                  {formatForecastDate(nextAwakeningsDate, lang)}
                </span>
                <span className="block text-[10.5px] leading-snug text-muted">
                  {t.forecast.nextAwakeningNote}
                </span>
              </span>
            </span>
          </NextCard>

          <NextCard
            label={t.forecast.nextGearLabel}
            testId="forecast-next-gear"
            onClick={() => setTab('gear')}
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold leading-tight text-ink">
                <IconGem size={15} className="shrink-0 text-amber" />
                {interpolate(t.forecast.nextGearCount, { count: nextGearCount })}
              </span>
              <span className="text-[10.5px] leading-snug text-muted">{t.forecast.nextGearNote}</span>
            </span>
          </NextCard>
        </div>
      </section>

      <section aria-label={t.forecast.tabsLabel}>
        <div className="mb-3 flex flex-col gap-2.5 border-b border-borderwarm/70 pb-2 sm:flex-row sm:items-end sm:justify-between">
          <div
            role="tablist"
            aria-label={t.forecast.tabsLabel}
            data-testid="forecast-tabs"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {(
              [
                { key: 'heroes', label: t.forecast.tabHeroes },
                { key: 'awakenings', label: t.forecast.tabAwakenings },
                { key: 'gear', label: t.forecast.tabGear },
              ] as Array<{ key: ForecastTab; label: string }>
            ).map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  id={`forecast-tab-${item.key}`}
                  aria-selected={active}
                  aria-controls={`forecast-panel-${item.key}`}
                  data-testid={`forecast-tab-${item.key}`}
                  onClick={() => setTab(item.key)}
                  className={cx(
                    'relative shrink-0 whitespace-nowrap rounded-t-lg px-3 py-2 text-[13.5px] font-bold transition-colors',
                    active ? 'text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 -bottom-[10px] h-[3px] rounded-t bg-amber"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t.forecast.searchPlaceholder}
            ariaLabel={t.forecast.searchAriaLabel}
            className="w-full sm:w-64 lg:w-80"
            testId="forecast-search-input"
          />
        </div>

        {tab === 'heroes' && (
          <div
            role="tabpanel"
            id="forecast-panel-heroes"
            aria-labelledby="forecast-tab-heroes"
            data-testid="forecast-panel-heroes"
            className="space-y-3"
          >
            <div
              role="group"
              aria-label={t.forecast.filterStatusLabel}
              data-testid="forecast-status-filters"
              className="flex flex-wrap items-center gap-1.5"
            >
              {statusFilterOptions.map((option) => {
                const active = statusFilters.has(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => toggleStatus(option.key)}
                    aria-pressed={active}
                    data-testid={option.testId}
                    className={cx('chip', active && 'chip-active')}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {heroEmpty ? (
              <EmptyState
                title={t.forecast.empty}
                hint={t.forecast.emptyHint}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setStatusFilters(new Set());
                    }}
                    className="btn btn-ink"
                  >
                    {t.common.reset}
                  </button>
                }
              />
            ) : (
              <div className="panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table
                    className="table-warm min-w-[660px]"
                    aria-label={t.forecast.heroTableLabel}
                    data-testid="forecast-hero-table"
                  >
                    <thead>
                      <tr>
                        <th>{t.forecast.colHero}</th>
                        <th>{t.forecast.colGlobalRelease}</th>
                        <th>{t.forecast.colSoulChest3}</th>
                        <th>{t.forecast.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHeroRows.map((row) => {
                        const attrLabel = getAttributeMeta(row.attribute).label[lang];
                        const portrait = (
                          <span className="block h-[44px] w-[28px] shrink-0 overflow-hidden rounded border border-amber/65 bg-[#2a1a0e]">
                            <img
                              data-testid="forecast-hero-image"
                              src={assetUrl(row.image)}
                              alt={interpolate(t.forecast.heroPortrait, { name: row.name })}
                              className="h-full w-full object-cover"
                              loading="eager"
                              decoding="async"
                            />
                          </span>
                        );
                        const nameNode = row.heroSlug ? (
                          <Link
                            to={`/heroes/${row.heroSlug}`}
                            data-testid="forecast-hero-name"
                            className="transition-colors hover:text-teal"
                          >
                            {row.name}
                          </Link>
                        ) : (
                          <span data-testid="forecast-hero-name">{row.name}</span>
                        );
                        return (
                          <tr
                            key={row.key}
                            data-testid="forecast-hero-row"
                            data-slug={row.slug}
                            data-status={row.status}
                            data-global-order={row.globalOrder}
                            data-global-date={row.globalDate}
                            data-soul-chest3-date={row.soulChest3Date}
                          >
                            <td>
                              <div className="flex items-center gap-2.5">
                                {row.heroSlug ? (
                                  <Link
                                    to={`/heroes/${row.heroSlug}`}
                                    aria-label={interpolate(t.forecast.openHero, { name: row.name })}
                                    className="shrink-0"
                                  >
                                    {portrait}
                                  </Link>
                                ) : (
                                  portrait
                                )}
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-extrabold leading-snug text-ink">
                                    {nameNode}
                                    <span
                                      data-testid="forecast-hero-attribute"
                                      data-attribute={row.attribute}
                                      title={interpolate(t.forecast.attributeLabel, {
                                        attribute: attrLabel,
                                      })}
                                      aria-label={interpolate(t.forecast.attributeLabel, {
                                        attribute: attrLabel,
                                      })}
                                      className="inline-flex shrink-0 items-center"
                                    >
                                      <AttributeIcon attribute={row.attribute} size={16} />
                                    </span>
                                  </div>
                                  <span className="mt-0.5 block text-[10.5px] font-semibold tabular-nums text-muted">
                                    #{String(row.globalOrder).padStart(2, '0')}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td data-testid="forecast-hero-global-release">
                              <span className="block text-[12.5px] font-bold tabular-nums leading-snug text-ink">
                                {formatForecastDate(row.globalDate, lang)}
                              </span>
                              <span className="block text-[10.5px] font-semibold leading-snug text-muted">
                                {row.globalDateConfirmed ? t.forecast.confirmed : t.forecast.estimated}
                              </span>
                            </td>
                            <td data-testid="forecast-hero-soul-chest3">
                              {row.soulChest3Date ? (
                                <>
                                  <span
                                    className={cx(
                                      'block text-[12.5px] font-bold tabular-nums leading-snug',
                                      row.soulChest3Confirmed ? 'text-tealdeep' : 'text-ink',
                                    )}
                                  >
                                    {formatForecastDate(row.soulChest3Date, lang)}
                                  </span>
                                  <span className="block text-[10.5px] font-semibold leading-snug text-muted">
                                    {row.soulChest3Confirmed
                                      ? t.forecast.confirmed
                                      : t.forecast.estimated}
                                  </span>
                                </>
                              ) : (
                                <span className="block text-[11.5px] font-semibold leading-snug text-muted">
                                  {t.forecast.inChestNoDate}
                                </span>
                              )}
                            </td>
                            <td>
                              <StatusPill status={row.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'awakenings' && (
          <div
            role="tabpanel"
            id="forecast-panel-awakenings"
            aria-labelledby="forecast-tab-awakenings"
            data-testid="forecast-panel-awakenings"
            className="space-y-4"
          >
            {awakeningEmpty ? (
              <EmptyState
                title={t.forecast.empty}
                hint={t.forecast.emptyHint}
                action={
                  <button type="button" onClick={() => setQuery('')} className="btn btn-ink">
                    {t.common.reset}
                  </button>
                }
              />
            ) : (
              <>
                {filteredFeatured.length > 0 && (
                  <section
                    data-testid="forecast-awakening-featured"
                    className="panel overflow-hidden border-amber/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderwarm/60 bg-amberwash/60 px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-teal px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] text-ivory">
                          <IconSparkles size={11} />
                          {t.forecast.awakeningFeaturedBadge}
                        </span>
                        <h2 className="text-[15px] font-extrabold tracking-tight text-ink">
                          {t.forecast.awakeningFeaturedLabel}
                        </h2>
                      </div>
                      <span
                        data-testid="forecast-featured-date"
                        data-date={nextAwakeningsDate}
                        className="text-[12.5px] font-extrabold tabular-nums text-[#8a5214]"
                      >
                        {formatForecastDate(nextAwakeningsDate, lang)}
                      </span>
                    </div>
                    <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
                      {filteredFeatured.map((item) => (
                        <AwakeningCard key={item.slug} item={item} featured />
                      ))}
                    </div>
                  </section>
                )}

                {filteredPending.length > 0 && (
                  <section data-testid="forecast-awakening-pending" className="space-y-2.5">
                    <div className="flex flex-wrap items-end justify-between gap-2 border-b border-borderwarm/70 pb-2">
                      <h2 className="text-[16px] font-extrabold tracking-tight text-ink sm:text-[18px]">
                        {t.forecast.awakeningPendingTitle}
                      </h2>
                      <span className="text-[11.5px] font-semibold text-muted">
                        {interpolate(t.forecast.awakeningCount, { count: filteredPending.length })}
                      </span>
                    </div>
                    <p className="text-[12px] leading-relaxed text-muted">
                      {t.forecast.awakeningPendingNote}
                    </p>
                    <div
                      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                      data-testid="forecast-awakening-grid"
                    >
                      {filteredPending.map((item) => (
                        <AwakeningCard key={item.slug} item={item} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'gear' && (
          <div
            role="tabpanel"
            id="forecast-panel-gear"
            aria-labelledby="forecast-tab-gear"
            data-testid="forecast-panel-gear"
            className="space-y-3"
          >
            <div
              role="group"
              aria-label={t.forecast.gearFilterLabel}
              data-testid="forecast-gear-filters"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { key: 'unique', label: t.forecast.gearUnique },
                  { key: 'common', label: t.forecast.gearCommon },
                ] as Array<{ key: GearCategoryFilter; label: string }>
              ).map((option) => {
                const active = gearFilters.has(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => toggleGear(option.key)}
                    aria-pressed={active}
                    data-testid={`forecast-gear-filter-${option.key}`}
                    className={cx('chip', active && 'chip-active')}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {gearEmpty ? (
              <EmptyState
                title={t.forecast.empty}
                hint={t.forecast.emptyHint}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setGearFilters(new Set());
                    }}
                    className="btn btn-ink"
                  >
                    {t.common.reset}
                  </button>
                }
              />
            ) : (
              <div
                className="panel overflow-hidden"
                data-testid="forecast-gear-list"
                aria-label={t.forecast.gearListLabel}
              >
                <ul className="divide-y divide-borderwarm/60">
                  {filteredGear.map((item) => (
                    <li
                      key={item.slug}
                      data-testid="forecast-gear-row"
                      data-slug={item.slug}
                      data-category={item.category}
                      className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="block h-[56px] w-[85px] shrink-0 overflow-hidden rounded-lg border border-amber/60 bg-[#2a1a0e]">
                          <img
                            data-testid="forecast-gear-image"
                            src={assetUrl(item.image)}
                            alt={interpolate(t.forecast.heroArtAlt, { name: item.name })}
                            className="h-full w-full object-cover"
                            loading="eager"
                            decoding="async"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3
                            data-testid="forecast-gear-name"
                            className="text-[14px] font-extrabold leading-snug tracking-tight text-ink"
                          >
                            {item.name}
                          </h3>
                          <p
                            data-testid="forecast-gear-summary"
                            className="mt-0.5 text-[12px] leading-relaxed text-inksoft"
                          >
                            {item.summary[lang]}
                          </p>
                        </div>
                      </div>
                      <GearCategoryPill category={item.category} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
