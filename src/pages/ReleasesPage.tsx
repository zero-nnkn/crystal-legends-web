import {
  Fragment,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { interpolate, useI18n, type Copy, type Lang } from '../lib/i18n';
import {
  attributeLabel,
  currentReleases,
  heroesBySlug,
  pastReleases,
  releaseText,
  upcomingReleases,
} from '../lib/data';
import type { HeroPosition, ReleaseEntry } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { AttributeBadge, Breadcrumbs, PageHeader, Pill, SearchInput } from '../components/ui';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconGem,
  IconInfo,
  IconSearch,
  IconSparkles,
  IconStar,
} from '../components/Icons';

const PAST_PREVIEW_COUNT = 6;
type TocSectionKey =
  | 'new-hero'
  | 'awakening'
  | 'patch-notes'
  | 'balance'
  | 'updates'
  | 'events'
  | 'fixes';

interface TocSection {
  key: TocSectionKey;
  id: string;
  index: string;
}

function releaseAnchorId(release: ReleaseEntry): string {
  return `release-${release.slug}`;
}

/**
 * Upcoming hubs get their own prefixed section IDs so they can live above the
 * live hub without colliding with the existing #new-hero / #balance anchors.
 */
function releaseSectionPrefix(release: ReleaseEntry): string {
  return release.status === 'upcoming' ? 'upcoming-' : '';
}

function hasPendingPatchNotes(release: ReleaseEntry): boolean {
  return release.status === 'upcoming' && !release.stages.patchNotes;
}

function releaseSectionPlan(release: ReleaseEntry): TocSection[] {
  const prefix = releaseSectionPrefix(release);
  let counter = 0;
  const nextIndex = () => String((counter += 1)).padStart(2, '0');
  const sections: TocSection[] = [
    { key: 'new-hero', id: `${prefix}new-hero`, index: nextIndex() },
  ];
  if (release.awakenings.length > 0) {
    sections.push({ key: 'awakening', id: `${prefix}awakening`, index: nextIndex() });
  }
  if (hasPendingPatchNotes(release)) {
    sections.push({ key: 'patch-notes', id: `${prefix}patch-notes`, index: nextIndex() });
    return sections;
  }
  sections.push({ key: 'balance', id: `${prefix}balance`, index: nextIndex() });
  sections.push({ key: 'updates', id: `${prefix}updates`, index: nextIndex() });
  sections.push({ key: 'events', id: `${prefix}events`, index: nextIndex() });
  sections.push({ key: 'fixes', id: `${prefix}fixes`, index: nextIndex() });
  return sections;
}

function tocObservedIds(orderedReleases: ReleaseEntry[]): string[] {
  return [
    ...orderedReleases.flatMap((release) => [
      releaseAnchorId(release),
      ...releaseSectionPlan(release).map((section) => section.id),
    ]),
    'past-releases',
  ];
}

function tocSectionLabel(key: TocSectionKey, t: Copy): string {
  switch (key) {
    case 'new-hero':
      return t.releases.tocNewHero;
    case 'awakening':
      return t.releases.awakeningSection;
    case 'patch-notes':
      return t.releases.tocPatchNotes;
    case 'balance':
      return t.releases.tocBalance;
    case 'updates':
      return t.releases.tocUpdates;
    case 'events':
      return t.releases.tocEvents;
    case 'fixes':
      return t.releases.tocFixes;
  }
}

function positionLabel(position: HeroPosition | undefined, t: Copy): string {
  if (position === 'front') return t.hero.positionFront;
  if (position === 'mid') return t.hero.positionMid;
  if (position === 'back') return t.hero.positionBack;
  return '—';
}

function formatReleaseDate(iso: string, lang: Lang): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  if (lang === 'vi') return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Drive the TOC jump with rAF so it scrolls smoothly when the main thread is
 * free, but is guaranteed to land on the section even if frames are delayed.
 */
function animateScrollTo(target: HTMLElement, offset: number): () => void {
  const startY = window.scrollY;
  const targetY = Math.max(0, target.getBoundingClientRect().top + startY - offset);
  const distance = targetY - startY;
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  let finished = false;
  let raf = 0;
  let timer = 0;

  const cleanup = () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    root.style.scrollBehavior = previousBehavior;
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    cleanup();
    window.scrollTo({ top: targetY, behavior: 'instant' });
  };
  const cancel = () => {
    if (finished) return;
    finished = true;
    cleanup();
  };

  if (Math.abs(distance) < 1) {
    finish();
    return cancel;
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    finish();
    return cancel;
  }

  root.style.scrollBehavior = 'auto';
  const duration = Math.min(520, Math.max(260, Math.abs(distance) * 0.3));
  const startedAt = performance.now();
  const step = (now: number) => {
    if (finished) return;
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo({ top: startY + distance * eased, behavior: 'instant' });
    if (progress < 1) raf = requestAnimationFrame(step);
    else finish();
  };
  raf = requestAnimationFrame(step);
  timer = window.setTimeout(finish, duration + 80);
  return cancel;
}

function SectionHeading({
  index,
  title,
  sub,
}: {
  index: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-borderwarm/70 pb-2.5">
      <span className="mt-0.5 inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg border border-amber/50 bg-amberwash/60 px-1.5 text-[11px] font-extrabold tabular-nums text-[#8a5214]">
        {index}
      </span>
      <div className="min-w-0">
        <h3 className="text-[18px] font-extrabold leading-tight tracking-tight text-ink sm:text-xl">
          {title}
        </h3>
        {sub && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{sub}</p>}
      </div>
    </div>
  );
}

function UpdateIcon({ icon }: { icon?: string }) {
  if (icon === 'auto') return <IconSparkles size={14} />;
  if (icon === 'soul') return <IconGem size={14} />;
  if (icon === 'astrolabe') return <IconStar size={13} />;
  return <IconInfo size={14} />;
}

function ReleaseHub({ release }: { release: ReleaseEntry }) {
  const { t, lang } = useI18n();
  const live = release.status === 'live';
  const upcoming = release.status === 'upcoming';
  const title = releaseText(release.title, lang);
  const maintenance = releaseText(release.maintenanceWindow, lang);
  const banner = release.heroBanner;
  const bannerHeroSlug = banner?.heroSlug;
  const heroExists = Boolean(bannerHeroSlug && heroesBySlug.has(bannerHeroSlug));
  const hasAwakening = release.awakenings.length > 0;
  const pendingPatchNotes = hasPendingPatchNotes(release);
  const prefix = releaseSectionPrefix(release);
  const sectionPlan = releaseSectionPlan(release);
  const indexFor = (key: TocSectionKey) =>
    sectionPlan.find((section) => section.key === key)?.index ?? '';

  const stageDefs = [
    { key: 'heroTeaser', done: release.stages.heroTeaser, label: t.releases.stageHeroTeaser },
    {
      key: 'awakeningTeaser',
      done: release.stages.awakeningTeaser,
      label: t.releases.stageAwakeningTeaser,
    },
    { key: 'patchNotes', done: release.stages.patchNotes, label: t.releases.stagePatchNotes },
  ];

  const newHeroIndex = indexFor('new-hero');
  const awakeningIndex = hasAwakening ? indexFor('awakening') : '';
  const patchNotesIndex = pendingPatchNotes ? indexFor('patch-notes') : '';
  const balanceIndex = indexFor('balance');
  const updatesIndex = indexFor('updates');
  const eventsIndex = indexFor('events');
  const fixesIndex = indexFor('fixes');

  return (
    <article
      id={releaseAnchorId(release)}
      data-testid="release-card"
      data-release-id={release.id}
      data-release-status={release.status}
      className="section-anchor space-y-4"
    >
      {/* 1. New Server Alert (only when the release opens a new server) */}
      {release.newServer?.active && (
        <aside
          data-testid="new-server-alert"
          className="rounded-xl border border-amber/60 bg-amberwash/70 p-3.5 shadow-[0_1px_2px_rgba(58,38,22,0.05)] sm:p-4"
        >
          <p className="flex flex-wrap items-center gap-2 text-[13px] font-extrabold text-ink">
            <span className="inline-flex items-center gap-1 rounded-md bg-amber px-2 py-0.5 text-[10.5px] font-extrabold tracking-[0.08em] text-[#2b1a0e]">
              <IconSparkles size={12} />
              {t.releases.newServerBadge}
            </span>
            {releaseText(release.newServer.title, lang)}
          </p>
          {release.newServer.openTime && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#8a5214]">
              <IconClock size={13} />
              {t.releases.newServerOpen}: {release.newServer.openTime}
            </p>
          )}
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-inksoft">
            {releaseText(release.newServer.note, lang)}
          </p>
        </aside>
      )}

      {/* Release header + 3-step progress strip */}
      <header className="panel overflow-hidden">
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cx(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] shadow-[0_2px_8px_rgba(58,38,22,0.12)]',
                live ? 'bg-amber text-[#2b1a0e]' : 'bg-teal text-ivory',
              )}
            >
              <span
                className={cx('h-1.5 w-1.5 rounded-full', live ? 'bg-[#2b1a0e]' : 'bg-ivory')}
                aria-hidden="true"
              />
              {live ? t.releases.live : t.releases.upcoming}
            </span>
            <Pill className="border-borderwarm bg-cream/60">
              <IconCalendar size={12} className="text-amber" />
              {formatReleaseDate(release.releaseDate, lang)}
            </Pill>
          </div>

          <h2 className="mt-2.5 text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {title}
          </h2>
          <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft">
            <IconClock size={14} className="mt-0.5 shrink-0 text-teal" />
            <span>
              <span className="font-bold text-ink">{t.releases.maintenanceLabel}: </span>
              {maintenance}
            </span>
          </p>
        </div>

        <div className="border-t border-borderwarm/70 bg-cream/45 p-4 sm:p-5">
          <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            <IconSparkles size={12} className="text-amber" />
            {t.releases.stagesTitle}
          </p>
          <ol className="grid gap-2 sm:grid-cols-3" data-testid="release-stage-progress">
            {stageDefs.map((stage, index) => (
              <li
                key={stage.key}
                data-stage={stage.key}
                data-stage-active={stage.done ? 'true' : 'false'}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border px-3 py-2.5',
                  stage.done
                    ? 'border-amber/50 bg-paper/85 shadow-[0_1px_2px_rgba(58,38,22,0.05)]'
                    : 'border-borderwarm/60 bg-ivory/45',
                )}
              >
                <span
                  className={cx(
                    'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold',
                    stage.done
                      ? 'bg-amber text-[#2b1a0e]'
                      : 'border border-borderwarm bg-cream/70 text-muted',
                  )}
                >
                  {stage.done ? <IconCheck size={14} /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span
                    className={cx(
                      'block text-[12.5px] font-bold leading-snug',
                      stage.done ? 'text-ink' : 'text-muted',
                    )}
                  >
                    {stage.label}
                  </span>
                  <span
                    className={cx(
                      'mt-0.5 block text-[10.5px] font-semibold',
                      stage.done ? 'text-[#8a5214]' : 'text-muted',
                    )}
                  >
                    {stage.done ? t.releases.stageDone : t.releases.stagePending}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      {/* 2. New Hero */}
      <section
        id={`${prefix}new-hero`}
        data-testid="release-new-hero"
        className="section-anchor panel p-4 sm:p-5"
      >
        <SectionHeading index={newHeroIndex} title={t.releases.newHeroSection} />

        {banner && (
          <div className="mt-4 space-y-4">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-amber/50 bg-[#20140b] shadow-[0_12px_28px_-20px_rgba(58,38,22,0.65)]">
              <span
                className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-95 blur-md"
                style={{
                  backgroundImage: `url("${assetUrl(banner.image)}")`,
                  backgroundPosition: 'center 18%',
                }}
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(21,13,7,0.82)_0%,rgba(21,13,7,0.6)_38%,rgba(21,13,7,0.16)_66%,rgba(21,13,7,0)_100%)]"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(21,13,7,0.86)_0%,rgba(21,13,7,0.22)_44%,rgba(21,13,7,0)_72%)]"
                aria-hidden="true"
              />
              {heroExists && bannerHeroSlug ? (
                <Link
                  to={`/heroes/${bannerHeroSlug}`}
                  aria-label={interpolate(t.releases.viewHero, { name: banner.heroName })}
                  className="absolute inset-0 z-[1]"
                >
                  <img
                    data-testid="release-hero-banner"
                    src={assetUrl(banner.image)}
                    alt={banner.heroName}
                    className="absolute bottom-0 right-0 h-full w-auto max-w-[62%] object-contain drop-shadow-[0_12px_26px_rgba(0,0,0,0.55)]"
                    loading="eager"
                    decoding="async"
                  />
                </Link>
              ) : (
                <img
                  data-testid="release-hero-banner"
                  src={assetUrl(banner.image)}
                  alt={banner.heroName}
                  className="absolute bottom-0 right-0 h-full w-auto max-w-[62%] object-contain drop-shadow-[0_12px_26px_rgba(0,0,0,0.55)]"
                  loading="eager"
                  decoding="async"
                />
              )}
              <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2 sm:left-4 sm:top-4">
                <span
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] shadow-[0_2px_8px_rgba(0,0,0,0.35)]',
                    live ? 'bg-amber text-[#2b1a0e]' : 'bg-teal text-ivory',
                  )}
                >
                  <span
                    className={cx(
                      'h-1.5 w-1.5 rounded-full',
                      live ? 'bg-[#2b1a0e]' : 'bg-ivory',
                    )}
                    aria-hidden="true"
                  />
                  {banner.badge || (live ? t.releases.live : t.releases.upcoming)}
                </span>
                <span className="rounded-md border border-ivory/25 bg-[#1d1209]/65 px-2.5 py-1 text-[11px] font-semibold text-ivory backdrop-blur">
                  {t.releases.limitedSummon}
                </span>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 max-w-[72%] p-3.5 sm:max-w-[62%] sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-amber">
                  {t.releases.summonWindow}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-ivory">
                  <IconClock size={14} className="shrink-0 text-amber" />
                  {releaseText(banner.window, lang)}
                </p>
                <h4 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-tight text-ivory drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] sm:text-[34px]">
                  {banner.heroName}
                </h4>
              </div>
            </div>

            <p className="text-[13.5px] leading-relaxed text-inksoft">
              {releaseText(banner.summary, lang)}
            </p>

            {upcoming && (
              <p
                data-testid="release-upcoming-note"
                className="flex items-start gap-1.5 text-[12px] leading-relaxed text-muted"
              >
                <IconInfo size={14} className="mt-0.5 shrink-0 text-teal" />
                {t.releases.upcomingNote}
              </p>
            )}

            {Boolean(banner.rules?.length || banner.preview) && (
              <div
                className={cx(
                  'grid gap-4',
                  Boolean(banner.rules?.length && banner.preview) &&
                    'lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]',
                )}
              >
                {banner.rules && banner.rules.length > 0 && (
                  <div className="rounded-xl border border-borderwarm/75 bg-cream/40 p-3.5">
                    <h4 className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">
                      <IconSparkles size={13} className="text-amber" />
                      {t.releases.keyRules}
                    </h4>
                    <ul className="mt-2.5 space-y-2">
                      {banner.rules.map((rule) => (
                        <li
                          key={rule.id}
                          className="flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft"
                        >
                          <span
                            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber"
                            aria-hidden="true"
                          />
                          <span>{releaseText(rule, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {banner.preview && (
                  <aside
                    data-testid="hero-tactical-preview"
                    className="rounded-xl border border-teal/35 bg-tealwash/35 p-3.5"
                  >
                    <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-tealdeep">
                      <IconSparkles size={13} />
                      {t.releases.quickPreview}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="h-[54px] w-[34px] shrink-0 overflow-hidden rounded-md border border-amber/70 bg-[#2a1a0e]">
                        <img
                          src={assetUrl(banner.image)}
                          alt={banner.heroName}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-extrabold leading-tight text-ink">
                          {banner.heroName}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-muted">
                          {t.common.heroBadge}
                        </p>
                      </div>
                    </div>

                    <dl className="mt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-borderwarm/60 bg-paper/80 px-2.5 py-2">
                        <dt className="text-[11px] font-semibold text-muted">
                          {t.releases.previewAttribute}
                        </dt>
                        <dd>
                          <AttributeBadge attribute={banner.preview.attribute} />
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-borderwarm/60 bg-paper/80 px-2.5 py-2">
                        <dt className="text-[11px] font-semibold text-muted">
                          {t.releases.previewPosition}
                        </dt>
                        <dd className="text-[12px] font-bold text-ink">
                          {positionLabel(banner.preview.position, t)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-borderwarm/60 bg-paper/80 px-2.5 py-2">
                        <dt className="text-[11px] font-semibold text-muted">
                          {t.releases.previewStars}
                        </dt>
                        <dd className="inline-flex items-center gap-1 text-[12px] font-bold text-ink">
                          {banner.preview.stars}★
                        </dd>
                      </div>
                      <div className="rounded-lg border border-borderwarm/60 bg-paper/80 px-2.5 py-2">
                        <dt className="text-[11px] font-semibold text-muted">
                          {t.releases.previewRole}
                        </dt>
                        <dd className="mt-0.5 text-[12.5px] font-bold leading-snug text-ink">
                          {releaseText(banner.preview.role, lang)}
                        </dd>
                      </div>
                    </dl>

                    {heroExists && bannerHeroSlug && (
                      <Link
                        to={`/heroes/${bannerHeroSlug}`}
                        data-testid="release-hero-link"
                        className="btn btn-amber mt-3 w-full"
                      >
                        {interpolate(t.releases.viewHero, { name: banner.heroName })}
                        <IconArrowRight size={14} />
                      </Link>
                    )}
                  </aside>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Awakening / Astrolabe (hidden automatically when empty) */}
      {hasAwakening && (
        <section
          id={`${prefix}awakening`}
          data-testid="release-awakenings"
          className="section-anchor panel p-4 sm:p-5"
        >
          <SectionHeading index={awakeningIndex} title={t.releases.awakeningSection} />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {release.awakenings.map((awakening) => {
              const heroSlug = awakening.heroSlug;
              const linkedHeroExists = Boolean(
                heroSlug && heroesBySlug.has(heroSlug),
              );
              return (
                <div
                  key={awakening.id}
                  data-testid="awakening-card"
                  data-hero-slug={awakening.id}
                  className="rounded-xl border border-borderwarm/75 bg-paper/70 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    {awakening.image && (
                      <span className="h-[78px] w-[49px] shrink-0 overflow-hidden rounded-md border border-amber/70 bg-[#2a1a0e]">
                        {linkedHeroExists && heroSlug ? (
                          <Link
                            to={`/heroes/${heroSlug}`}
                            aria-label={interpolate(t.releases.viewHero, { name: awakening.heroName })}
                            className="block h-full w-full"
                          >
                            <img
                              data-testid="awakening-portrait"
                              src={assetUrl(awakening.image)}
                              alt={awakening.heroName}
                              className="h-full w-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          </Link>
                        ) : (
                          <img
                            data-testid="awakening-portrait"
                            src={assetUrl(awakening.image)}
                            alt={awakening.heroName}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="text-[14px] font-extrabold text-ink">
                        {awakening.heroName}
                      </h4>
                      {awakening.note && (
                        <p className="mt-1 text-[12.5px] font-bold text-[#8a5214]">
                          {releaseText(awakening.note, lang)}
                        </p>
                      )}
                    </div>
                  </div>
                  {linkedHeroExists && heroSlug && (
                    <Link
                      to={`/heroes/${heroSlug}`}
                      data-testid="awakening-hero-link"
                      className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-teal hover:text-tealdeep"
                    >
                      {t.releases.openHero}
                      <IconArrowRight size={12} />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {pendingPatchNotes && (
        <section
          id={`${prefix}patch-notes`}
          data-testid="release-patch-notes"
          className="section-anchor panel p-4 sm:p-5"
        >
          <SectionHeading index={patchNotesIndex} title={t.releases.tocPatchNotes} />
          <div
            data-testid="pending-patch-notes"
            className="mt-4 flex items-start gap-3 rounded-xl border border-borderwarm/75 bg-cream/35 p-3.5 sm:p-4"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-borderwarm bg-paper/80 text-muted">
              <IconClock size={15} />
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[13px] font-extrabold leading-snug text-ink">
                {t.releases.patchNotesPendingTitle}
                <span className="rounded border border-borderwarm bg-paper/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-muted">
                  {t.releases.patchNotesPendingBadge}
                </span>
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-inksoft">
                {t.releases.patchNotesPendingBody}
              </p>
            </div>
          </div>
        </section>
      )}

      {!pendingPatchNotes && (
        <>
      {/* 4. Hero Balance */}
      <section
        id={`${prefix}balance`}
        data-testid="release-balance"
        className="section-anchor panel p-4 sm:p-5"
      >
        <SectionHeading
          index={balanceIndex}
          title={t.releases.balanceSection}
          sub={interpolate(t.releases.balanceSub, { count: release.balanceChanges.length })}
        />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {release.balanceChanges.map((change) => {
            const hero = heroesBySlug.get(change.heroSlug);
            const heroExists = Boolean(hero);
            const portrait = change.image || hero?.image;
            return (
              <div
                key={change.heroSlug}
                data-testid="balance-card"
                data-hero-slug={change.heroSlug}
                className="rounded-xl border border-borderwarm/75 bg-paper/70 p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  {portrait && (
                    <span className="h-[54px] w-[34px] shrink-0 overflow-hidden rounded-md border border-amber/70 bg-[#2a1a0e]">
                      <img
                        src={assetUrl(portrait)}
                        alt={change.heroName}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[14px] font-extrabold leading-tight text-ink">
                      {heroExists ? (
                        <Link
                          to={`/heroes/${change.heroSlug}`}
                          className="transition-colors hover:text-teal"
                        >
                          {change.heroName}
                        </Link>
                      ) : (
                        change.heroName
                      )}
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {change.attribute && <AttributeBadge attribute={change.attribute} />}
                    </div>
                  </div>
                  {heroExists && (
                    <Link
                      to={`/heroes/${change.heroSlug}`}
                      title={t.releases.openHero}
                      aria-label={`${t.releases.openHero}: ${change.heroName}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-teal/45 bg-tealwash/40 px-2 py-1 text-[11px] font-bold text-tealdeep transition-colors hover:border-teal hover:bg-tealwash"
                    >
                      {t.releases.openHero}
                      <IconArrowRight size={12} />
                    </Link>
                  )}
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
                  <IconSparkles size={12} className="text-amber" />
                  {t.releases.balanceChanges}
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {change.changes.map((line, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft"
                    >
                      <span
                        className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-teal"
                        aria-hidden="true"
                      />
                      <span>{releaseText(line, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. System Updates & QoL */}
      <section
        id={`${prefix}updates`}
        data-testid="release-updates"
        className="section-anchor panel p-4 sm:p-5"
      >
        <SectionHeading
          index={updatesIndex}
          title={t.releases.updatesSection}
          sub={t.releases.updatesSub}
        />
        <ul className="mt-4 space-y-2.5">
          {release.updates.map((update) => (
            <li
              key={update.id}
              data-testid="release-update"
              className="flex items-start gap-3 rounded-xl border border-borderwarm/70 bg-paper/70 p-3"
            >
              <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber/45 bg-amberwash/55 text-[#8a5214]">
                <UpdateIcon icon={update.icon} />
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="text-[13px] font-extrabold leading-snug text-ink">
                  {releaseText(update.title, lang)}
                </h4>
                <p className="mt-1 text-[12.5px] leading-relaxed text-inksoft">
                  {releaseText(update.description, lang)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 6. Events & Schedule */}
      <section
        id={`${prefix}events`}
        data-testid="release-events"
        className="section-anchor panel p-4 sm:p-5"
      >
        <SectionHeading
          index={eventsIndex}
          title={t.releases.eventsSection}
          sub={t.releases.eventsSub}
        />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {release.events.map((event) => (
            <article
              key={event.id}
              data-testid="release-event"
              data-event-id={event.id}
              className="flex flex-col rounded-xl border border-borderwarm/75 bg-paper/70 p-3.5"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber/50 bg-amberwash/55 text-[#8a5214]">
                  <IconCalendar size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[13.5px] font-extrabold leading-snug text-ink">
                    {releaseText(event.title, lang)}
                  </h4>
                  <p className="mt-1 flex items-start gap-1 text-[11.5px] font-semibold leading-snug text-tealdeep">
                    <IconClock size={12} className="mt-0.5 shrink-0" />
                    <span>{releaseText(event.window, lang)}</span>
                  </p>
                </div>
              </div>
              <p className="mt-2.5 flex-1 text-[12.5px] leading-relaxed text-inksoft">
                {releaseText(event.description, lang)}
              </p>
              {event.rewards && (
                <p className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-teal/35 bg-tealwash/35 px-2.5 py-2 text-[11.5px] leading-relaxed text-inksoft">
                  <IconSparkles size={13} className="mt-0.5 shrink-0 text-tealdeep" />
                  <span>
                    <span className="font-bold text-ink">
                      {t.releases.eventRewards}:{' '}
                    </span>
                    {releaseText(event.rewards, lang)}
                  </span>
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 7. Bug Fixes */}
      <section
        id={`${prefix}fixes`}
        data-testid="release-fixes"
        className="section-anchor panel p-4 sm:p-5"
      >
        <SectionHeading
          index={fixesIndex}
          title={t.releases.fixesSection}
          sub={interpolate(t.releases.fixesCount, { count: release.bugFixes.length })}
        />
        <details
          data-testid="release-fixes-details"
          className="group mt-4 rounded-xl border border-borderwarm/75 bg-paper/70"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-[13px] font-extrabold text-ink transition-colors hover:bg-cream/40 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-teal/40 bg-tealwash/40 text-tealdeep">
                <IconInfo size={14} />
              </span>
              {t.releases.fixesDetails}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-muted">
              {interpolate(t.releases.fixesCount, { count: release.bugFixes.length })}
              <IconChevronDown
                size={15}
                className="transition-transform group-open:rotate-180"
              />
            </span>
          </summary>
          <ul className="space-y-2 border-t border-borderwarm/60 px-3.5 py-3">
            {release.bugFixes.map((fix) => (
              <li
                key={fix.id}
                data-testid="release-bug-fix"
                className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-inksoft"
              >
                <span
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-teal"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-bold text-ink">{fix.target}: </span>
                  {releaseText(fix.description, lang)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </section>
        </>
      )}
    </article>
  );
}

export function ReleasesPage() {
  const { t, lang } = useI18n();
  const [pastQuery, setPastQuery] = useState('');
  const deferredPastQuery = useDeferredValue(pastQuery);
  const [showAllPast, setShowAllPast] = useState(false);
  const orderedReleases = useMemo(() => [...upcomingReleases, ...currentReleases], []);
  const observedIds = useMemo(() => tocObservedIds(orderedReleases), [orderedReleases]);
  const [activeSection, setActiveSection] = useState<string>(
    () => observedIds.find((id) => id !== 'past-releases') ?? 'past-releases',
  );
  const cancelScrollRef = useRef<() => void>(() => {});

  useEffect(() => {
    const updateActiveSection = () => {
      let current = observedIds[0] ?? 'past-releases';
      for (const id of observedIds) {
        const section = document.getElementById(id);
        if (!section) continue;
        if (section.getBoundingClientRect().top <= 164) current = id;
      }
      setActiveSection((previous) => (previous === current ? previous : current));
    };
    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection);
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, [observedIds]);

  useEffect(() => () => cancelScrollRef.current(), []);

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

  const handleTocClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    window.history.pushState(null, '', `#${id}`);
    cancelScrollRef.current();
    cancelScrollRef.current = animateScrollTo(target, 112);
    setActiveSection(id);
  };

  const tocGroups = orderedReleases.map((release) => {
    const upcoming = release.status === 'upcoming';
    const releaseName = release.heroBanner?.heroName || releaseText(release.title, lang);
    const label = upcoming
      ? interpolate(t.releases.tocUpcomingRelease, { name: releaseName })
      : interpolate(t.releases.tocLiveRelease, {
          name: `${releaseName} (${formatReleaseDate(release.releaseDate, lang)})`,
        });
    return {
      anchorId: releaseAnchorId(release),
      label,
      status: release.status,
      sections: releaseSectionPlan(release).map((section) => ({
        id: section.id,
        index: section.index,
        label: tocSectionLabel(section.key, t),
      })),
    };
  });

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.releases.breadcrumb }]}
      />

      <PageHeader
        title={t.releases.title}
        meta={`${t.releases.upcoming}: ${upcomingReleases.length} · ${t.releases.live}: ${
          currentReleases.length
        } · ${interpolate(t.releases.pastSub, { count: pastCount })}`}
        description={t.releases.subtitle}
      />

      <div className="lg:hidden">
        <nav
          aria-label={t.releases.tocTitle}
          data-testid="releases-toc-mobile"
          className="scroll-slim flex gap-2 overflow-x-auto pb-1"
        >
          {tocGroups.map((group) => (
            <Fragment key={group.anchorId}>
              <a
                href={`#${group.anchorId}`}
                onClick={(event) => handleTocClick(event, group.anchorId)}
                className={cx('chip font-bold', activeSection === group.anchorId && 'chip-active')}
              >
                {group.label}
              </a>
              {group.sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={(event) => handleTocClick(event, section.id)}
                  className={cx('chip', activeSection === section.id && 'chip-active')}
                >
                  <span className="mr-1 text-[10px] font-extrabold tabular-nums text-amber">
                    {section.index}
                  </span>
                  {section.label}
                </a>
              ))}
            </Fragment>
          ))}
          <a
            href="#past-releases"
            onClick={(event) => handleTocClick(event, 'past-releases')}
            className={cx('chip', activeSection === 'past-releases' && 'chip-active')}
          >
            {t.releases.tocPast}
          </a>
        </nav>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_230px]">
        <div className="min-w-0 space-y-8">
          {/* Upcoming release hub(s) — rendered at the top, above the live release */}
          {upcomingReleases.length > 0 && (
            <section
              id="upcoming-release"
              data-testid="upcoming-releases"
              className="section-anchor space-y-4"
            >
              {upcomingReleases.map((release) => (
                <ReleaseHub key={release.id} release={release} />
              ))}
            </section>
          )}

          {/* Current release hub */}
          <section
            id="current-release"
            data-testid="current-releases"
            className="section-anchor space-y-4"
          >
            {currentReleases.length === 0 ? (
              <p className="panel p-5 text-sm text-muted">{t.releases.empty}</p>
            ) : (
              <div className="space-y-5">
                {currentReleases.map((release) => (
                  <ReleaseHub key={release.id} release={release} />
                ))}
              </div>
            )}
          </section>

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

        {/* Sticky right-hand table of contents */}
        <aside className="hidden lg:block">
          <nav
            aria-label={t.releases.tocTitle}
            data-testid="releases-toc"
            className="scroll-slim panel sticky top-[60px] max-h-[calc(100vh-76px)] overflow-y-auto p-3"
          >
            <p className="mb-2 flex items-center gap-1.5 px-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              <IconSearch size={12} className="text-amber" />
              {t.releases.tocTitle}
            </p>
            <ul className="space-y-1.5">
              {tocGroups.map((group) => {
                const groupActive = activeSection === group.anchorId;
                const childActive = group.sections.some(
                  (section) => section.id === activeSection,
                );
                const upcoming = group.status === 'upcoming';
                return (
                  <li key={group.anchorId}>
                    <a
                      href={`#${group.anchorId}`}
                      onClick={(event) => handleTocClick(event, group.anchorId)}
                      data-testid={`toc-release-${group.status}`}
                      aria-current={groupActive ? 'location' : undefined}
                      className={cx(
                        'flex items-start gap-2 rounded-lg border px-2 py-2 text-[12px] transition-colors',
                        groupActive
                          ? 'border-teal/45 bg-tealwash/45 text-ink shadow-[inset_3px_0_0_#2F7F78]'
                          : childActive
                            ? 'border-teal/35 bg-tealwash/25 text-ink'
                            : 'border-borderwarm/60 bg-cream/35 text-ink hover:bg-ivory/70',
                      )}
                    >
                      <span
                        className={cx(
                          'mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full',
                          upcoming ? 'bg-teal' : 'bg-amber',
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 font-bold leading-snug">{group.label}</span>
                    </a>
                    <ul className="ml-3 mt-1 space-y-0.5 border-l border-borderwarm/60 pl-2">
                      {group.sections.map((section) => {
                        const active = activeSection === section.id;
                        return (
                          <li key={section.id}>
                            <a
                              href={`#${section.id}`}
                              onClick={(event) => handleTocClick(event, section.id)}
                              aria-current={active ? 'location' : undefined}
                              className={cx(
                                'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] transition-colors',
                                active
                                  ? 'bg-ivory font-bold text-ink shadow-[inset_3px_0_0_#D48622]'
                                  : 'font-medium text-inksoft hover:bg-ivory/70 hover:text-ink',
                              )}
                            >
                              <span className="text-[10px] font-extrabold tabular-nums text-amber">
                                {section.index}
                              </span>
                              <span className="min-w-0 flex-1 leading-snug">{section.label}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 border-t border-borderwarm/60 pt-2.5">
              <a
                href="#past-releases"
                onClick={(event) => handleTocClick(event, 'past-releases')}
                aria-current={activeSection === 'past-releases' ? 'location' : undefined}
                className={cx(
                  'flex items-center gap-2 rounded-lg px-2 py-2 text-[12.5px] transition-colors',
                  activeSection === 'past-releases'
                    ? 'bg-ivory font-bold text-ink shadow-[inset_3px_0_0_#D48622]'
                    : 'font-medium text-inksoft hover:bg-ivory/70 hover:text-ink',
                )}
              >
                <IconCalendar size={13} className="text-amber" />
                <span className="min-w-0 flex-1">{t.releases.tocPast}</span>
                <IconArrowRight size={12} className="text-muted" />
              </a>
            </div>
            <div className="mt-3 border-t border-borderwarm/60 px-1.5 pt-2.5 text-[11px] leading-relaxed text-muted">
              {t.releases.upcoming} {upcomingReleases.length} · {t.releases.live}{' '}
              {currentReleases.length} · {pastCount} {t.releases.tocPast}
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}
