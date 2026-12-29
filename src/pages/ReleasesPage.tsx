import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { interpolate, useI18n, type Copy } from '../lib/i18n';
import {
  attributeLabel,
  currentReleases,
  heroesBySlug,
  pastReleases,
  releaseText,
  upcomingReleases,
} from '../lib/data';
import type { ReleaseEntry, ReleaseStatus } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { AttributeBadge, Breadcrumbs, PageHeader, SearchInput } from '../components/ui';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconClock,
} from '../components/Icons';

const PAST_PREVIEW_COUNT = 6;

function statusLabel(status: ReleaseStatus, t: Copy): string {
  if (status === 'live') return t.releases.statusLive;
  if (status === 'upcoming') return t.releases.statusUpcoming;
  return t.releases.statusPast;
}

function releaseHighlights(release: ReleaseEntry, t: Copy): string {
  const parts: string[] = [];
  if (release.heroBanner?.heroName) parts.push(release.heroBanner.heroName);
  if (release.awakenings.length > 0) {
    parts.push(
      `${t.releases.stageAwakeningTeaser}: ${release.awakenings
        .map((awakening) => awakening.heroName)
        .join(', ')}`,
    );
  }
  if (release.balanceChanges.length > 0) {
    parts.push(
      interpolate(t.releases.balanceCount, { count: release.balanceChanges.length }),
    );
  }
  if (release.events.length > 0) {
    parts.push(interpolate(t.releases.eventsCount, { count: release.events.length }));
  }
  if (release.bugFixes.length > 0) {
    parts.push(interpolate(t.releases.fixesCount, { count: release.bugFixes.length }));
  }
  if (!release.stages.patchNotes) parts.push(t.releases.patchNotesPendingBadge);
  return parts.join(' · ');
}

function ReleaseCard({ release }: { release: ReleaseEntry }) {
  const { t, lang } = useI18n();
  const title = releaseText(release.title, lang);
  const maintenance = releaseText(release.maintenanceWindow, lang);
  const banner = release.heroBanner;
  const hasAwakening = release.awakenings.length > 0;
  const highlights = releaseHighlights(release, t);

  const stageDefs = [
    {
      key: 'heroTeaser',
      step: 1,
      done: release.stages.heroTeaser,
      label: t.releases.stageHeroTeaser,
    },
    ...(hasAwakening
      ? [
          {
            key: 'awakeningTeaser',
            step: 2,
            done: release.stages.awakeningTeaser,
            label: t.releases.stageAwakeningTeaser,
          },
        ]
      : []),
    {
      key: 'patchNotes',
      step: 3,
      done: release.stages.patchNotes,
      label: t.releases.stagePatchNotes,
    },
  ];

  return (
    <Link
      to={`/releases/${release.slug}`}
      data-testid="release-card"
      data-release-id={release.id}
      data-release-slug={release.slug}
      data-release-status={release.status}
      aria-label={`${title} — ${t.common.viewDetails}`}
      className="group panel flex flex-col overflow-hidden transition duration-150 hover:-translate-y-0.5 hover:border-teal/55 hover:bg-paper hover:shadow-[0_14px_32px_-22px_rgba(58,38,22,0.55)]"
    >
      {banner ? (
        <div className="relative aspect-[16/7] overflow-hidden border-b border-borderwarm/60 bg-[#20140b]">
          <span
            className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-90 blur-md"
            style={{
              backgroundImage: `url("${assetUrl(banner.image)}")`,
              backgroundPosition: 'center 18%',
            }}
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(21,13,7,0.88)_0%,rgba(21,13,7,0.58)_44%,rgba(21,13,7,0.14)_74%,rgba(21,13,7,0)_100%)]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(21,13,7,0.74)_0%,rgba(21,13,7,0.14)_48%,rgba(21,13,7,0)_76%)]"
            aria-hidden="true"
          />
          {banner.heroName && (
            <div className="pointer-events-none absolute bottom-0 left-0 z-10 p-3.5 sm:p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber">
                {t.releases.heroBannerLabel}
              </p>
              <p className="text-[21px] font-extrabold leading-tight tracking-tight text-ivory drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] sm:text-[24px]">
                {banner.heroName}
              </p>
            </div>
          )}
          <img
            data-testid="release-card-image"
            src={assetUrl(banner.image)}
            alt={banner.heroName}
            className="absolute bottom-0 right-0 h-full w-auto max-w-[58%] object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
          <span
            data-testid="release-status-badge"
            className={cx(
              'absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold tracking-[0.06em] shadow-[0_2px_8px_rgba(0,0,0,0.35)]',
              release.status === 'live'
                ? 'bg-amber text-[#2b1a0e]'
                : release.status === 'upcoming'
                  ? 'bg-teal text-ivory'
                  : 'bg-ink/85 text-ivory',
            )}
          >
            <span
              className={cx(
                'h-1.5 w-1.5 rounded-full',
                release.status === 'live' ? 'bg-[#2b1a0e]' : 'bg-ivory',
              )}
              aria-hidden="true"
            />
            {statusLabel(release.status, t)}
          </span>
        </div>
      ) : (
        <div className="flex aspect-[16/7] items-center justify-center border-b border-borderwarm/60 bg-[#20140b]">
          <span
            data-testid="release-status-badge"
            className="inline-flex items-center gap-1.5 rounded-md bg-teal px-2.5 py-1 text-[11px] font-extrabold tracking-[0.06em] text-ivory"
          >
            {statusLabel(release.status, t)}
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h2 className="text-[19px] font-extrabold leading-tight tracking-tight text-ink transition-colors group-hover:text-tealdeep sm:text-[21px]">
          {title}
        </h2>
        <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-snug text-inksoft">
          <IconClock size={13} className="mt-0.5 shrink-0 text-teal" />
          <span className="line-clamp-1" title={maintenance}>
            {maintenance}
          </span>
        </p>

        <ol
          data-testid="release-stage-progress"
          className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1.5"
        >
          {stageDefs.map((stage) => (
            <li
              key={stage.key}
              data-stage={stage.key}
              data-stage-active={stage.done ? 'true' : 'false'}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold leading-none',
                stage.done
                  ? 'border-amber/50 bg-amberwash/55 text-ink'
                  : 'border-borderwarm/70 bg-cream/35 text-muted',
              )}
            >
              <span
                className={cx(
                  'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full',
                  stage.done
                    ? 'bg-amber text-[#2b1a0e]'
                    : 'border border-borderwarm bg-paper/70 text-muted',
                )}
                aria-hidden="true"
              >
                {stage.done ? <IconCheck size={10} /> : null}
              </span>
              <span>
                {stage.step}. {stage.label}
              </span>
              <span className="sr-only">
                {stage.done ? t.releases.stageDone : t.releases.stagePending}
              </span>
            </li>
          ))}
        </ol>

        <p
          data-testid="release-card-highlights"
          className="mt-3 truncate text-[12.5px] font-semibold leading-snug text-inksoft"
          title={highlights}
        >
          {highlights}
        </p>

        <span
          data-testid="release-card-cta"
          className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-teal transition-colors group-hover:text-tealdeep"
        >
          {t.common.viewDetails}
          <IconArrowRight
            size={14}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  );
}

export function ReleasesPage() {
  const { t } = useI18n();
  const [pastQuery, setPastQuery] = useState('');
  const deferredPastQuery = useDeferredValue(pastQuery);
  const [showAllPast, setShowAllPast] = useState(false);
  const orderedReleases = useMemo(() => [...upcomingReleases, ...currentReleases], []);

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

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.releases.breadcrumb }]}
      />

      <PageHeader
        title={t.releases.title}
        meta={`${t.releases.statusUpcoming}: ${upcomingReleases.length} · ${t.releases.statusLive}: ${
          currentReleases.length
        } · ${interpolate(t.releases.pastSub, { count: pastCount })}`}
        description={t.releases.subtitle}
      />

      {/* Upcoming + live releases as clean, compact, fully clickable cards */}
      <section
        aria-label={t.releases.title}
        data-testid="releases-list"
        className="grid gap-4 md:grid-cols-2"
      >
        {orderedReleases.map((release) => (
          <ReleaseCard key={release.id} release={release} />
        ))}
      </section>
      {orderedReleases.length === 0 && (
        <p className="panel p-5 text-sm text-muted">{t.releases.empty}</p>
      )}

      {/* Past releases archive */}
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
          <ul
            className="panel divide-y divide-borderwarm/50 overflow-hidden"
            data-testid="past-releases-list"
          >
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
                      <span className="truncate text-[13.5px] font-bold text-ink">
                        {release.name}
                      </span>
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
    </div>
  );
}
