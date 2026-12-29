import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  currentReleases,
  equipmentByCategory,
  equipmentCategoryLabel,
  equipmentDisplayName,
  equipmentItems,
  equipmentMatchesQuery,
  heroes,
  heroesOrdered,
  heroMatchesQuery,
  releaseText,
  upcomingReleases,
} from '../lib/data';
import type { EquipmentCategory, EquipmentItem, Hero } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { AttributeBadge, SearchInput } from '../components/ui';
import { HeroCard } from '../components/HeroCard';
import {
  IconArrowRight,
  IconBook,
  IconCalendar,
  IconList,
  IconSearch,
  IconShield,
  IconSwords,
  IconTicket,
} from '../components/Icons';

const QUICK_SEARCHES = ['Dome', 'Crimson Mars', 'Dagon', 'Vanguard', 'Zeus', 'Medusa'];

type GearResult = {
  item: EquipmentItem;
  category: EquipmentCategory;
};

function SearchResultGroup({
  title,
  count,
  children,
  testId,
}: {
  title: string;
  count: number;
  children: ReactNode;
  testId: string;
}) {
  if (count === 0) return null;
  return (
    <div data-testid={testId} className="border-b border-borderwarm/50 last:border-b-0">
      <div className="flex items-center justify-between bg-cream/45 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
        <span>{title}</span>
        <span className="tabular-nums">{count}</span>
      </div>
      <ul className="divide-y divide-borderwarm/35">{children}</ul>
    </div>
  );
}

function HeroResultRow({ hero }: { hero: Hero }) {
  const { t } = useI18n();
  return (
    <li>
      <Link
        to={`/heroes/${hero.slug}`}
        data-result-type="hero"
        className="flex items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-cream/60"
      >
        <span className="h-11 w-7 shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]">
          <img
            src={assetUrl(hero.image)}
            alt={hero.name}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-ink">{hero.name}</span>
        <span className="rounded border border-borderwarm bg-cream/70 px-1.5 py-0.5 text-[10px] font-bold text-inksoft">
          {t.common.heroBadge}
        </span>
        <AttributeBadge attribute={hero.attribute} />
        <IconArrowRight size={14} className="text-muted" />
      </Link>
    </li>
  );
}

function GearResultRow({ item, category }: GearResult) {
  const { lang } = useI18n();
  const name = equipmentDisplayName(item, lang);
  const isUnique = category === 'unique';
  return (
    <li>
      <Link
        to={`/gear#item-${item.slug}`}
        data-result-type={isUnique ? 'unique-gear' : 'common-gear'}
        className="flex items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-cream/60"
      >
        <span className="h-9 w-[54px] shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]">
          <img
            src={assetUrl(item.image)}
            alt={name}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-ink">{name}</span>
        <span
          className={cx(
            'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold',
            isUnique
              ? 'border-amber/50 bg-amberwash text-[#8a5214]'
              : 'border-teal/45 bg-tealwash text-tealdeep',
          )}
        >
          {equipmentCategoryLabel(category, lang)}
        </span>
        <IconArrowRight size={14} className="text-muted" />
      </Link>
    </li>
  );
}

export function HomePage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const latestRelease = currentReleases[0];
  const upcomingRelease = upcomingReleases[0];
  const featured = useMemo(
    () => heroesOrdered.filter((hero) => !hero.upcoming).slice(0, 12),
    [],
  );

  const trimmedQuery = query.trim();

  const search = useMemo(() => {
    if (!trimmedQuery) {
      return {
        heroes: [] as Hero[],
        unique: [] as EquipmentItem[],
        common: [] as EquipmentItem[],
        heroTotal: 0,
        uniqueTotal: 0,
        commonTotal: 0,
        total: 0,
      };
    }
    const heroMatches = heroesOrdered.filter((hero) => heroMatchesQuery(hero, trimmedQuery));
    const uniqueMatches = equipmentByCategory.unique.filter((item) =>
      equipmentMatchesQuery(item, trimmedQuery),
    );
    const commonMatches = equipmentByCategory.common.filter((item) =>
      equipmentMatchesQuery(item, trimmedQuery),
    );
    return {
      heroes: heroMatches.slice(0, 5),
      unique: uniqueMatches.slice(0, 4),
      common: commonMatches.slice(0, 4),
      heroTotal: heroMatches.length,
      uniqueTotal: uniqueMatches.length,
      commonTotal: commonMatches.length,
      total: heroMatches.length + uniqueMatches.length + commonMatches.length,
    };
  }, [trimmedQuery]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmedQuery) navigate(`/heroes?q=${encodeURIComponent(trimmedQuery)}`);
  };

  const releasesCount = currentReleases.length + upcomingReleases.length;

  const stats = [
    { to: '/heroes', value: heroes.length, label: t.home.statHeroes, sub: t.home.statHeroesSub },
    { to: '/gear', value: equipmentItems.length, label: t.home.statGear, sub: t.home.statGearSub },
    { to: '/releases', value: releasesCount, label: t.home.statReleases, sub: t.home.statReleasesSub },
    { to: '/tier-list', value: 2, label: t.home.statTier, sub: t.home.statTierSub },
  ];

  const shortcuts = [
    { to: '/heroes', icon: <IconSwords size={17} />, title: t.home.browseHeroesTitle, desc: t.home.browseHeroesDesc },
    { to: '/gear', icon: <IconShield size={17} />, title: t.home.browseGearTitle, desc: t.home.browseGearDesc },
    { to: '/releases', icon: <IconCalendar size={17} />, title: t.home.browseReleasesTitle, desc: t.home.browseReleasesDesc },
    { to: '/tier-list', icon: <IconList size={17} />, title: t.home.browseTierTitle, desc: t.home.browseTierDesc },
    { to: '/guides', icon: <IconBook size={17} />, title: t.home.browseGuidesTitle, desc: t.home.browseGuidesDesc },
    { to: '/codes', icon: <IconTicket size={17} />, title: t.home.browseCodesTitle, desc: t.home.browseCodesDesc },
  ];

  return (
    <div className="space-y-9">
      {/* Masthead */}
      <section className="grid gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
        <div>
          <p className="text-[12.5px] font-semibold text-tealdeep">
            {t.patch.current} · {t.patch.dome} · {t.common.o2Long}
          </p>
          <h1 className="mt-2 max-w-[17ch] text-[32px] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-[42px]">
            {t.home.title}
          </h1>
          <p className="mt-3 max-w-[58ch] text-[14.5px] leading-relaxed text-muted">{t.home.subtitle}</p>

          <form onSubmit={handleSubmit} className="mt-5 max-w-xl" role="search">
            <div className="relative">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder={t.home.searchPlaceholder}
                ariaLabel={t.home.searchPlaceholder}
                size="lg"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
              <span>{t.home.searchHint}:</span>
              {QUICK_SEARCHES.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setQuery(name)}
                  className="font-semibold text-inksoft underline decoration-borderwarm decoration-1 underline-offset-2 transition hover:text-teal hover:decoration-teal"
                >
                  {name}
                </button>
              ))}
            </div>
          </form>

          {trimmedQuery && (
            <div className="panel mt-3 max-w-xl overflow-hidden" data-testid="home-search-results">
              <div className="flex items-center justify-between border-b border-borderwarm/60 px-3.5 py-2 text-[11.5px] font-semibold text-muted">
                <span>{t.common.search}</span>
                <span data-testid="home-search-total">{search.total}</span>
              </div>
              {search.total === 0 ? (
                <p className="px-3.5 py-3 text-[13px] text-muted">{t.home.searchEmpty}</p>
              ) : (
                <>
                  <SearchResultGroup
                    title={t.home.searchHeroes}
                    count={search.heroTotal}
                    testId="home-search-heroes"
                  >
                    {search.heroes.map((hero) => (
                      <HeroResultRow key={hero.id} hero={hero} />
                    ))}
                  </SearchResultGroup>
                  <SearchResultGroup
                    title={t.home.searchUniqueGear}
                    count={search.uniqueTotal}
                    testId="home-search-unique-gear"
                  >
                    {search.unique.map((item) => (
                      <GearResultRow key={item.id} item={item} category="unique" />
                    ))}
                  </SearchResultGroup>
                  <SearchResultGroup
                    title={t.home.searchCommonGear}
                    count={search.commonTotal}
                    testId="home-search-common-gear"
                  >
                    {search.common.map((item) => (
                      <GearResultRow key={item.id} item={item} category="common" />
                    ))}
                  </SearchResultGroup>
                </>
              )}
              <Link
                to={`/heroes?q=${encodeURIComponent(trimmedQuery)}`}
                className="flex items-center justify-between border-t border-borderwarm/60 px-3.5 py-2 text-[12px] font-bold text-teal transition-colors hover:bg-tealwash/40"
              >
                {t.home.searchGo}
                <IconSearch size={13} />
              </Link>
            </div>
          )}
        </div>

        {/* Compact latest release highlight */}
        <div>
          <div className="mb-2 flex items-end justify-between gap-2">
            <div>
              <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-tealdeep">
                {t.home.latestTitle}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">{t.home.latestSub}</p>
            </div>
            <Link
              to="/releases"
              className="inline-flex items-center gap-1 text-[12px] font-bold text-teal transition-colors hover:text-tealdeep"
            >
              {t.home.latestCta}
              <IconArrowRight size={13} />
            </Link>
          </div>
          {upcomingRelease && (
            <Link
              to={`/releases/${upcomingRelease.slug}`}
              className="panel group block overflow-hidden transition-colors hover:border-teal/55 hover:bg-paper"
              data-testid="home-upcoming-release"
              data-release-id={upcomingRelease.id}
              data-release-status={upcomingRelease.status}
            >
              {upcomingRelease.heroBanner && (
                <div
                  data-testid="home-upcoming-banner"
                  className="aspect-video w-full overflow-hidden border-b border-borderwarm/70 bg-[#20140b]"
                >
                  <img
                    data-testid="home-upcoming-image"
                    src={assetUrl(upcomingRelease.heroBanner.image)}
                    alt={upcomingRelease.heroBanner.heroName}
                    width={1672}
                    height={941}
                    className="h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              )}
              <div className="flex min-w-0 flex-col p-3.5 sm:p-4">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-teal px-2 py-0.5 text-[10px] font-extrabold tracking-[0.08em] text-ivory">
                  <span className="h-1.5 w-1.5 rounded-full bg-ivory" aria-hidden="true" />
                  {t.releases.upcoming}
                </span>
                <h2 className="mt-1.5 text-[18px] font-extrabold leading-tight tracking-tight text-ink sm:text-[20px]">
                  {releaseText(upcomingRelease.title, lang)}
                </h2>
                {upcomingRelease.heroBanner && (
                  <>
                    <p className="mt-1 flex items-start gap-1 text-[11.5px] font-semibold leading-snug text-tealdeep">
                      <IconCalendar size={12} className="mt-0.5 shrink-0 text-amber" />
                      <span>{releaseText(upcomingRelease.heroBanner.window, lang)}</span>
                    </p>
                    <p className="mt-2 text-[12px] leading-relaxed text-inksoft">
                      {releaseText(upcomingRelease.heroBanner.summary, lang)}
                    </p>
                  </>
                )}
                <span className="btn btn-teal mt-3 w-full justify-center text-[12px] sm:w-fit">
                  {t.common.viewDetails}
                  <IconArrowRight size={13} />
                </span>
              </div>
            </Link>
          )}
          {latestRelease && (
            <Link
              to={`/releases/${latestRelease.slug}`}
              className="panel group mt-3 block overflow-hidden transition-colors hover:border-teal/55 hover:bg-paper"
              data-testid="home-latest-release"
              data-release-id={latestRelease.id}
              data-release-status={latestRelease.status}
            >
              {latestRelease.heroBanner && (
                <div
                  data-testid="home-latest-banner"
                  className="aspect-video w-full overflow-hidden border-b border-borderwarm/70 bg-[#20140b]"
                >
                  <img
                    data-testid="home-latest-image"
                    src={assetUrl(latestRelease.heroBanner.image)}
                    alt={latestRelease.heroBanner.heroName}
                    width={1670}
                    height={942}
                    className="h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              )}
              <div className="flex min-w-0 items-center gap-3 p-3.5 sm:p-4">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-amber px-2 py-0.5 text-[10px] font-extrabold tracking-[0.08em] text-[#2b1a0e]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2b1a0e]" aria-hidden="true" />
                    {t.releases.live}
                  </span>
                  <h3 className="mt-1 break-words text-[14px] font-extrabold leading-tight text-ink sm:text-[15px]">
                    {releaseText(latestRelease.title, lang)}
                  </h3>
                  {latestRelease.heroBanner && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-muted">
                      <IconCalendar size={11} className="shrink-0 text-amber" />
                      {releaseText(latestRelease.heroBanner.window, lang)}
                    </p>
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-borderwarm bg-cream/50 text-inksoft transition-colors group-hover:border-teal/50 group-hover:bg-tealwash group-hover:text-tealdeep"
                >
                  <IconArrowRight size={15} />
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Dataset counters */}
      <section
        aria-label={t.home.title}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-borderwarm/80 bg-borderwarm/50 lg:grid-cols-4"
      >
        {stats.map((stat) => (
          <Link
            key={stat.to + stat.label}
            to={stat.to}
            className="bg-paper/80 px-4 py-3.5 transition-colors hover:bg-cream/70"
          >
            <span className="block text-[27px] font-extrabold leading-none tabular-nums text-ink">{stat.value}</span>
            <span className="mt-1.5 block text-[12.5px] font-bold text-ink">{stat.label}</span>
            <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{stat.sub}</span>
          </Link>
        ))}
      </section>

      {/* Featured hero portraits */}
      <section aria-labelledby="home-featured">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-borderwarm/70 pb-2.5">
          <div>
            <h2 id="home-featured" className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">{t.home.featuredSub}</p>
          </div>
          <Link
            to="/heroes"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-teal transition-colors hover:text-tealdeep"
          >
            {t.home.featuredCta}
            <IconArrowRight size={13} />
          </Link>
        </div>
        <div className="hero-grid">
          {featured.map((hero, index) => (
            <HeroCard key={hero.id} hero={hero} eager={index < 8} />
          ))}
        </div>
      </section>

      {/* Shortcuts */}
      <section aria-labelledby="home-shortcuts">
        <h2 id="home-shortcuts" className="mb-3 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          {t.home.browseTitle}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="panel group flex items-start gap-3 p-4 transition-colors hover:border-teal/55 hover:bg-paper"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-borderwarm bg-cream/70 text-inksoft transition-colors group-hover:border-teal/50 group-hover:bg-tealwash group-hover:text-tealdeep">
                {item.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[14.5px] font-extrabold text-ink">{item.title}</span>
                  <IconArrowRight size={14} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-teal" />
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{item.desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <p className="text-[11.5px] leading-relaxed text-muted">
        {t.common.gameStandard} ·{' '}
        {interpolate(t.footer.dataNote, {
          heroes: heroes.length,
          gear: equipmentItems.length,
          releases: releasesCount,
        })}
      </p>
    </div>
  );
}
