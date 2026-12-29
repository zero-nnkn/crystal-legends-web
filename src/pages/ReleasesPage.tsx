import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  attributeLabel,
  currentReleases,
  equipmentDisplayName,
  equipmentItems,
  heroesBySlug,
  pastReleases,
  releaseText,
  upcomingReleases,
} from '../lib/data';
import type { ReleaseEntry } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { AttributeBadge, Breadcrumbs, PageHeader, Pill, SearchInput } from '../components/ui';
import {
  IconArrowRight,
  IconCalendar,
  IconChevronDown,
  IconClock,
  IconInfo,
  IconSearch,
  IconSparkles,
} from '../components/Icons';

const PAST_PREVIEW_COUNT = 6;
const TOC_SECTIONS = ['current-release', 'upcoming-release', 'past-releases'] as const;
type TocSection = (typeof TOC_SECTIONS)[number];

function ReleaseCard({ release }: { release: ReleaseEntry }) {
  const { t, lang } = useI18n();
  const live = release.status === 'live';
  const banner = release.banner || release.featured[0]?.image || '';
  const title = releaseText(release.title, lang);
  const versionLabel = releaseText(release.versionLabel, lang);
  const timingLabel = releaseText(release.timing, lang);
  const summary = releaseText(release.summary, lang);
  const statusLabel = live ? t.releases.live : t.releases.upcoming;
  const gearItems = release.gear
    .map((slug) => equipmentItems.find((item) => item.slug === slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const metaParts = [versionLabel, release.dateLabel || timingLabel].filter(Boolean);

  return (
    <article
      data-testid="release-card"
      data-release-id={release.id}
      data-release-status={release.status}
      className="panel overflow-hidden"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[#20140b]">
        {banner && (
          <img
            src={assetUrl(banner)}
            alt={title}
            className="h-full w-full object-cover object-[center_22%]"
            loading="eager"
            decoding="async"
          />
        )}
        <span
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(21,13,7,0.94)_0%,rgba(21,13,7,0.68)_24%,rgba(21,13,7,0.18)_52%,rgba(21,13,7,0.04)_72%)]"
          aria-hidden="true"
        />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2 sm:left-4 sm:top-4">
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] shadow-[0_2px_8px_rgba(0,0,0,0.35)]',
              live ? 'bg-amber text-[#2b1a0e]' : 'bg-teal text-ivory',
            )}
          >
            <span className={cx('h-1.5 w-1.5 rounded-full', live ? 'bg-[#2b1a0e]' : 'bg-ivory')} aria-hidden="true" />
            {statusLabel}
          </span>
          {metaParts.length > 0 && (
            <span className="rounded-md border border-ivory/25 bg-[#1d1209]/65 px-2.5 py-1 text-[11px] font-semibold text-ivory backdrop-blur">
              {metaParts.join(' · ')}
            </span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-3.5 sm:p-5">
          <div className="min-w-0 flex-1">
            <h3 className="text-[24px] font-extrabold leading-tight tracking-tight text-ivory drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] sm:text-[34px]">
              {title}
            </h3>
            {timingLabel && release.dateLabel && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ivory/85">
                <IconClock size={13} />
                {timingLabel}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-end gap-2">
            {release.featured.map((hero) => (
              <span
                key={hero.slug}
                className="block w-[46px] overflow-hidden rounded-md border-2 border-amber/85 bg-[#2a1a0e] shadow-[0_8px_18px_-8px_rgba(0,0,0,0.85)] sm:w-[62px]"
                style={{ aspectRatio: '328 / 526' }}
                title={hero.name}
              >
                <img
                  src={assetUrl(hero.image)}
                  alt={hero.name}
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <p className="text-[13.5px] leading-relaxed text-inksoft">{summary}</p>

        {release.highlights && release.highlights.length > 0 && (
          <div className="rounded-lg border border-teal/35 bg-tealwash/45 px-3 py-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-bold text-tealdeep">
              <IconSparkles size={13} />
              {t.releases.highlights}
            </p>
            <ul className="space-y-1">
              {release.highlights.map((highlight, index) => (
                <li key={index} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#1a4f57]">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-teal" aria-hidden="true" />
                  <span>{releaseText(highlight, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {release.featured.map((hero) => {
            const heroExists = heroesBySlug.has(hero.slug);
            const inner = (
              <>
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-amber/70 bg-[#2a1a0e]">
                  <img
                    src={assetUrl(hero.image)}
                    alt={hero.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-bold leading-tight text-ink">{hero.name}</span>
                  <span className="mt-0.5 block text-[10.5px] font-semibold text-muted">
                    {t.common.heroBadge}
                    {hero.attribute ? ` · ${attributeLabel(hero.attribute, lang)}` : ''}
                  </span>
                </span>
              </>
            );
            return heroExists ? (
              <Link
                key={hero.slug}
                to={`/heroes/${hero.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-borderwarm bg-paper/80 py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-teal/55 hover:bg-tealwash/35"
                title={t.releases.openHero}
              >
                {inner}
              </Link>
            ) : (
              <span
                key={hero.slug}
                className="inline-flex items-center gap-2 rounded-lg border border-teal/40 bg-tealwash/30 py-1.5 pl-1.5 pr-2.5"
              >
                {inner}
              </span>
            );
          })}

          {gearItems.map((item) => (
            <Link
              key={item.slug}
              to={`/gear#item-${item.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-amber/45 bg-amberwash/40 py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-amber hover:bg-amberwash"
            >
              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-amber/60 bg-[#2a1a0e]">
                <img
                  src={assetUrl(item.image)}
                  alt={equipmentDisplayName(item, lang)}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="min-w-0">
                <span className="block max-w-[140px] truncate text-[12px] font-bold leading-tight text-ink">
                  {equipmentDisplayName(item, lang)}
                </span>
                <span className="mt-0.5 block text-[10.5px] font-semibold text-[#8a5214]">
                  {t.common.uniqueGearBadge}
                </span>
              </span>
            </Link>
          ))}
        </div>

        {!live && (
          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
            <IconInfo size={13} className="mt-0.5 shrink-0" />
            {t.releases.upcomingNote}
          </p>
        )}
      </div>
    </article>
  );
}

export function ReleasesPage() {
  const { t } = useI18n();
  const [pastQuery, setPastQuery] = useState('');
  const deferredPastQuery = useDeferredValue(pastQuery);
  const [showAllPast, setShowAllPast] = useState(false);
  const [activeSection, setActiveSection] = useState<TocSection>('current-release');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActiveSection(visible[0].target.id as TocSection);
      },
      { rootMargin: '-96px 0px -62% 0px', threshold: 0 },
    );
    const sections = TOC_SECTIONS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const filteredPast = useMemo(() => {
    const q = deferredPastQuery.trim().toLowerCase();
    if (!q) return pastReleases;
    return pastReleases.filter((release) => {
      const haystack = [
        release.name,
        release.slug,
        release.attribute,
        attributeLabel(release.attribute, 'vi'),
        attributeLabel(release.attribute, 'en'),
        release.limitedStart,
        release.limitedEnd,
        release.dateLabel,
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((token) => haystack.includes(token));
    });
  }, [deferredPastQuery]);

  const visiblePast =
    deferredPastQuery.trim() || showAllPast ? filteredPast : filteredPast.slice(0, PAST_PREVIEW_COUNT);
  const pastCount = pastReleases.length;
  const tocItems: Array<{ id: TocSection; label: string; index: string }> = [
    { id: 'current-release', label: t.releases.tocCurrent, index: '01' },
    { id: 'upcoming-release', label: t.releases.tocUpcoming, index: '02' },
    { id: 'past-releases', label: t.releases.tocPast, index: '03' },
  ];

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.releases.breadcrumb }]}
      />

      <PageHeader
        title={t.releases.title}
        meta={`${t.releases.live}: ${currentReleases.length} · ${t.releases.upcoming}: ${upcomingReleases.length}`}
        description={t.releases.subtitle}
      />

      <div className="lg:hidden">
        <nav
          aria-label={t.releases.tocTitle}
          data-testid="releases-toc-mobile"
          className="scroll-slim flex gap-2 overflow-x-auto pb-1"
        >
          {tocItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={cx(
                'chip',
                activeSection === item.id && 'chip-active',
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_230px] lg:items-start">
        <div className="min-w-0 space-y-9">
          {/* Current release */}
          <section id="current-release" className="section-anchor space-y-3">
            <div className="flex items-center gap-2 border-b border-borderwarm/70 pb-2">
              <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                {t.releases.currentTitle}
              </h2>
              <Pill className="border-amber/50 bg-amberwash text-[#8a5214]">{t.releases.live}</Pill>
            </div>
            {currentReleases.length === 0 ? (
              <p className="panel p-5 text-sm text-muted">{t.releases.empty}</p>
            ) : (
              <div className="space-y-4" data-testid="current-releases">
                {currentReleases.map((release) => (
                  <ReleaseCard key={release.id} release={release} />
                ))}
              </div>
            )}
          </section>

          {/* Upcoming releases */}
          <section id="upcoming-release" className="section-anchor space-y-3">
            <div className="flex items-center gap-2 border-b border-borderwarm/70 pb-2">
              <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                {t.releases.upcomingTitle}
              </h2>
              <Pill className="border-teal/45 bg-tealwash text-tealdeep">{t.releases.upcoming}</Pill>
            </div>
            <div className="space-y-4" data-testid="upcoming-releases">
              {upcomingReleases.map((release) => (
                <ReleaseCard key={release.id} release={release} />
              ))}
            </div>
          </section>

          {/* Past releases */}
          <section id="past-releases" className="section-anchor space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-borderwarm/70 pb-2">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  {t.releases.pastTitle}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {interpolate(t.releases.pastSub, { count: pastCount })}
                </p>
              </div>
              <SearchInput
                value={pastQuery}
                onChange={setPastQuery}
                placeholder={t.releases.pastSearchPlaceholder}
                ariaLabel={t.releases.pastSearchPlaceholder}
                className="w-full sm:w-64"
              />
            </div>

            {visiblePast.length === 0 ? (
              <div className="panel px-4 py-8 text-center text-[13px] text-muted">
                {t.releases.pastEmpty}
              </div>
            ) : (
              <ul className="panel divide-y divide-borderwarm/50 overflow-hidden" data-testid="past-releases-list">
                {visiblePast.map((release) => {
                  const heroExists = Boolean(release.heroSlug && heroesBySlug.has(release.heroSlug));
                  return (
                    <li
                      key={release.id}
                      data-release-slug={release.slug}
                      className="flex flex-wrap items-center gap-3 px-3 py-2.5 transition-colors hover:bg-cream/45 sm:px-4"
                    >
                      <span className="h-[54px] w-[34px] shrink-0 overflow-hidden rounded border border-amber/65 bg-[#2a1a0e]">
                        {release.image ? (
                          <img
                            src={assetUrl(release.image)}
                            alt={release.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[11px] font-extrabold text-ivory">
                            {release.name.charAt(0)}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        {heroExists ? (
                          <Link
                            to={`/heroes/${release.heroSlug}`}
                            className="truncate text-[13.5px] font-bold text-ink transition-colors hover:text-teal"
                          >
                            {release.name}
                          </Link>
                        ) : (
                          <span className="truncate text-[13.5px] font-bold text-ink">{release.name}</span>
                        )}
                        <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                          <IconCalendar size={12} className="text-amber" />
                          {release.dateLabel}
                        </p>
                      </div>
                      <AttributeBadge attribute={release.attribute} />
                    </li>
                  );
                })}
              </ul>
            )}

            {filteredPast.length > PAST_PREVIEW_COUNT && !deferredPastQuery.trim() && (
              <button
                type="button"
                onClick={() => setShowAllPast((value) => !value)}
                aria-expanded={showAllPast}
                data-testid="past-toggle"
                className="btn w-full justify-between sm:w-auto"
              >
                {showAllPast
                  ? t.releases.pastShowLess
                  : interpolate(t.releases.pastShowAll, { count: filteredPast.length })}
                <IconChevronDown
                  size={15}
                  className={cx('transition-transform', showAllPast && 'rotate-180')}
                />
              </button>
            )}
          </section>

          <p className="flex items-start gap-1.5 rounded-lg border border-borderwarm/70 bg-cream/40 px-3 py-2 text-[11.5px] leading-relaxed text-muted">
            <IconInfo size={13} className="mt-0.5 shrink-0" />
            {t.releases.bannerNote}
          </p>
        </div>

        {/* Sticky right-hand table of contents */}
        <aside className="hidden lg:block">
          <nav
            aria-label={t.releases.tocTitle}
            data-testid="releases-toc"
            className="panel sticky top-[60px] p-3"
          >
            <p className="mb-2 flex items-center gap-1.5 px-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              <IconSearch size={12} className="text-amber" />
              {t.releases.tocTitle}
            </p>
            <ul className="space-y-0.5">
              {tocItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={active ? 'location' : undefined}
                      className={cx(
                        'flex items-center gap-2 rounded-lg px-2 py-2 text-[12.5px] transition-colors',
                        active
                          ? 'bg-ivory font-bold text-ink shadow-[inset_3px_0_0_#D48622]'
                          : 'font-medium text-inksoft hover:bg-ivory/70 hover:text-ink',
                      )}
                    >
                      <span className="text-[10px] font-extrabold tabular-nums text-amber">{item.index}</span>
                      <span className="min-w-0 flex-1">{item.label}</span>
                      <IconArrowRight size={12} className="text-muted" />
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 border-t border-borderwarm/60 px-1.5 pt-2.5 text-[11px] leading-relaxed text-muted">
              {t.releases.live} · {t.releases.upcoming}
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}
