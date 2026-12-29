import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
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
const RELEASE_SECTIONS = ['new-hero', 'awakening', 'balance', 'updates', 'events', 'fixes'] as const;
const OBSERVED_SECTIONS = [...RELEASE_SECTIONS, 'past-releases'] as const;
type ReleaseSectionId = (typeof RELEASE_SECTIONS)[number];
type ObservedSectionId = (typeof OBSERVED_SECTIONS)[number];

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
  const title = releaseText(release.title, lang);
  const maintenance = releaseText(release.maintenanceWindow, lang);
  const banner = release.heroBanner;
  const heroExists = Boolean(banner && heroesBySlug.has(banner.heroSlug));
  const hasAwakening = release.awakenings.length > 0;

  const stageDefs = [
    { key: 'heroTeaser', done: release.stages.heroTeaser, label: t.releases.stageHeroTeaser },
    {
      key: 'awakeningTeaser',
      done: release.stages.awakeningTeaser,
      label: t.releases.stageAwakeningTeaser,
    },
    { key: 'patchNotes', done: release.stages.patchNotes, label: t.releases.stagePatchNotes },
  ];

  let sectionNumber = 0;
  const nextIndex = () => String((sectionNumber += 1)).padStart(2, '0');
  const newHeroIndex = nextIndex();
  const awakeningIndex = hasAwakening ? nextIndex() : '';
  const balanceIndex = nextIndex();
  const updatesIndex = nextIndex();
  const eventsIndex = nextIndex();
  const fixesIndex = nextIndex();

  return (
    <article
      data-testid="release-card"
      data-release-id={release.id}
      data-release-status={release.status}
      className="space-y-4"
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
        id="new-hero"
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
              {heroExists ? (
                <Link
                  to={`/heroes/${banner.heroSlug}`}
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
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-[#2b1a0e] shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2b1a0e]" aria-hidden="true" />
                  {banner.badge || t.releases.live}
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

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]">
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

                {heroExists && (
                  <Link
                    to={`/heroes/${banner.heroSlug}`}
                    data-testid="release-hero-link"
                    className="btn btn-amber mt-3 w-full"
                  >
                    {interpolate(t.releases.viewHero, { name: banner.heroName })}
                    <IconArrowRight size={14} />
                  </Link>
                )}
              </aside>
            </div>
          </div>
        )}
      </section>

      {/* 3. Awakening / Astrolabe (hidden automatically when empty) */}
      {hasAwakening && (
        <section
          id="awakening"
          data-testid="release-awakenings"
          className="section-anchor panel p-4 sm:p-5"
        >
          <SectionHeading index={awakeningIndex} title={t.releases.awakeningSection} />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {release.awakenings.map((awakening) => {
              const heroExists = Boolean(
                awakening.heroSlug && heroesBySlug.has(awakening.heroSlug),
              );
              return (
                <div
                  key={awakening.id}
                  className="rounded-xl border border-borderwarm/75 bg-paper/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[14px] font-extrabold text-ink">
                      {awakening.heroName}
                    </h4>
                    {heroExists && awakening.heroSlug && (
                      <Link
                        to={`/heroes/${awakening.heroSlug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-teal hover:text-tealdeep"
                      >
                        {t.releases.openHero}
                        <IconArrowRight size={11} />
                      </Link>
                    )}
                  </div>
                  <p className="mt-1 text-[12.5px] font-bold text-[#8a5214]">
                    {releaseText(awakening.name, lang)}
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-inksoft">
                    {releaseText(awakening.description, lang)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Hero Balance */}
      <section
        id="balance"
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
        id="updates"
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
        id="events"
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
      <section id="fixes" data-testid="release-fixes" className="section-anchor panel p-4 sm:p-5">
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
    </article>
  );
}

function UpcomingCard({ release }: { release: ReleaseEntry }) {
  const { t, lang } = useI18n();
  const banner = release.heroBanner;
  return (
    <article
      data-testid="release-card"
      data-release-id={release.id}
      data-release-status={release.status}
      className="panel overflow-hidden"
    >
      {banner && (
        <div className="relative aspect-[16/9] overflow-hidden bg-[#20140b]">
          <img
            src={assetUrl(banner.image)}
            alt={banner.heroName}
            className="h-full w-full object-cover object-[center_18%]"
            loading="lazy"
            decoding="async"
          />
          <span
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(21,13,7,0.94)_0%,rgba(21,13,7,0.62)_28%,rgba(21,13,7,0.12)_58%,rgba(21,13,7,0.02)_78%)]"
            aria-hidden="true"
          />
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-teal px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-ivory">
            <span className="h-1.5 w-1.5 rounded-full bg-ivory" aria-hidden="true" />
            {t.releases.upcoming}
          </span>
          <h2 className="absolute inset-x-0 bottom-0 p-4 text-[24px] font-extrabold leading-tight tracking-tight text-ivory drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
            {releaseText(release.title, lang)}
          </h2>
        </div>
      )}
      <div className="space-y-2 p-4 sm:p-5">
        <p className="text-[12.5px] leading-relaxed text-inksoft">
          {releaseText(release.maintenanceWindow, lang)}
        </p>
        <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
          <IconInfo size={13} className="mt-0.5 shrink-0" />
          {t.releases.upcomingNote}
        </p>
      </div>
    </article>
  );
}

export function ReleasesPage() {
  const { t } = useI18n();
  const [pastQuery, setPastQuery] = useState('');
  const deferredPastQuery = useDeferredValue(pastQuery);
  const [showAllPast, setShowAllPast] = useState(false);
  const [activeSection, setActiveSection] = useState<ObservedSectionId>('new-hero');
  const cancelScrollRef = useRef<() => void>(() => {});

  const primaryRelease = currentReleases[0];
  const hasAwakening = Boolean(primaryRelease && primaryRelease.awakenings.length > 0);

  useEffect(() => {
    const updateActiveSection = () => {
      let current: ObservedSectionId = 'new-hero';
      for (const id of OBSERVED_SECTIONS) {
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
  }, []);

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

  const handleTocClick = (event: MouseEvent<HTMLAnchorElement>, id: ObservedSectionId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    window.history.pushState(null, '', `#${id}`);
    cancelScrollRef.current();
    cancelScrollRef.current = animateScrollTo(target, 112);
    setActiveSection(id);
  };

  // Section numbers mirror the visible sections inside the primary release hub.
  let counter = 0;
  const idx = () => String((counter += 1)).padStart(2, '0');
  const newHeroIdx = idx();
  const awakeningIdx = hasAwakening ? idx() : '';
  const balanceIdx = idx();
  const updatesIdx = idx();
  const eventsIdx = idx();
  const fixesIdx = idx();

  const tocItems: Array<{ id: ReleaseSectionId; label: string; index: string }> = [
    { id: 'new-hero', label: t.releases.tocNewHero, index: newHeroIdx },
    ...(hasAwakening
      ? [{ id: 'awakening' as const, label: t.releases.awakeningSection, index: awakeningIdx }]
      : []),
    { id: 'balance', label: t.releases.tocBalance, index: balanceIdx },
    { id: 'updates', label: t.releases.tocUpdates, index: updatesIdx },
    { id: 'events', label: t.releases.tocEvents, index: eventsIdx },
    { id: 'fixes', label: t.releases.tocFixes, index: fixesIdx },
  ];

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.releases.breadcrumb }]}
      />

      <PageHeader
        title={t.releases.title}
        meta={`${t.releases.live}: ${currentReleases.length} · ${interpolate(t.releases.pastSub, {
          count: pastCount,
        })}`}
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
              onClick={(event) => handleTocClick(event, item.id)}
              className={cx('chip', activeSection === item.id && 'chip-active')}
            >
              {item.label}
            </a>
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_230px] lg:items-start">
        <div className="min-w-0 space-y-8">
          {/* Current release hub */}
          <section id="current-release" className="section-anchor space-y-4">
            {currentReleases.length === 0 ? (
              <p className="panel p-5 text-sm text-muted">{t.releases.empty}</p>
            ) : (
              <div className="space-y-5" data-testid="current-releases">
                {currentReleases.map((release) => (
                  <ReleaseHub key={release.id} release={release} />
                ))}
              </div>
            )}
          </section>

          {/* Upcoming releases (only when a real upcoming release exists) */}
          {upcomingReleases.length > 0 && (
            <section id="upcoming-release" className="section-anchor space-y-3">
              <div className="flex items-center gap-2 border-b border-borderwarm/70 pb-2">
                <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  {t.releases.upcomingTitle}
                </h2>
                <Pill className="border-teal/45 bg-tealwash text-tealdeep">
                  {t.releases.upcoming}
                </Pill>
              </div>
              <div className="space-y-4" data-testid="upcoming-releases">
                {upcomingReleases.map((release) => (
                  <UpcomingCard key={release.id} release={release} />
                ))}
              </div>
            </section>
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
                      onClick={(event) => handleTocClick(event, item.id)}
                      aria-current={active ? 'location' : undefined}
                      className={cx(
                        'flex items-center gap-2 rounded-lg px-2 py-2 text-[12.5px] transition-colors',
                        active
                          ? 'bg-ivory font-bold text-ink shadow-[inset_3px_0_0_#D48622]'
                          : 'font-medium text-inksoft hover:bg-ivory/70 hover:text-ink',
                      )}
                    >
                      <span className="text-[10px] font-extrabold tabular-nums text-amber">
                        {item.index}
                      </span>
                      <span className="min-w-0 flex-1">{item.label}</span>
                      <IconArrowRight size={12} className="text-muted" />
                    </a>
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
                <span className="text-[10px] font-extrabold tabular-nums text-amber">
                  {String(tocItems.length + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">{t.releases.tocPast}</span>
                <IconArrowRight size={12} className="text-muted" />
              </a>
            </div>
            <div className="mt-3 border-t border-borderwarm/60 px-1.5 pt-2.5 text-[11px] leading-relaxed text-muted">
              {t.releases.live} · {pastCount} {t.releases.tocPast}
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}
