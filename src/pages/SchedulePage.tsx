import { Link } from 'react-router-dom';
import { interpolate, useI18n, type Lang } from '../lib/i18n';
import { getAttributeMeta, heroesBySlug, scheduleEntries, scheduleFile } from '../lib/data';
import type { AttributeKey, ScheduleEntry } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { Breadcrumbs, PageHeader } from '../components/ui';
import {
  IconAgility,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconGem,
  IconInfo,
  IconIntelligence,
  IconSparkles,
  IconStrength,
} from '../components/Icons';

function AttributeIcon({ attribute, size = 14 }: { attribute: AttributeKey; size?: number }) {
  if (attribute === 'strength') return <IconStrength size={size} />;
  if (attribute === 'agility') return <IconAgility size={size} />;
  if (attribute === 'intelligence') return <IconIntelligence size={size} />;
  return null;
}

function formatGlobalDate(iso: string, lang: Lang): string {
  if (!iso) return '';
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

function scheduleHeroName(entry: ScheduleEntry): string {
  return heroesBySlug.get(entry.slug)?.name ?? entry.name;
}

export function SchedulePage() {
  const { t, lang } = useI18n();

  // Newest Global limited hero first; every entry carries its explicit Global order.
  const entries = [...scheduleEntries].sort((a, b) => b.globalOrder - a.globalOrder);
  const inChestCount = entries.filter((entry) => entry.globalChest3Status === 'in').length;
  const upcomingCount = entries.filter((entry) => entry.globalChest3Status === 'upcoming').length;
  const lastEntered =
    entries.find((entry) => entry.slug === scheduleFile.meta.globalLastEntered) ??
    entries.find((entry) => entry.globalChest3DateConfirmed);
  const confirmedDate = lastEntered?.globalChest3Date ?? scheduleFile.meta.globalLastEnteredDate ?? '';
  const lastEnteredName = lastEntered ? scheduleHeroName(lastEntered) : '';
  const asOfDate = formatGlobalDate(scheduleFile.meta.globalAsOf ?? '', lang);

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.schedule.breadcrumb }]}
      />

      <PageHeader
        title={t.schedule.title}
        meta={interpolate(t.schedule.meta, { count: entries.length })}
        description={t.schedule.subtitle}
      />

      <section className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div className="panel p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.06em] text-tealdeep">
            <IconSparkles size={14} className="text-amber" />
            {t.schedule.ruleTitle}
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-inksoft">
            {interpolate(t.schedule.ruleBody, { date: formatGlobalDate(confirmedDate, lang) })}
          </p>
          <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
            <IconInfo size={13} className="mt-0.5 shrink-0 text-amber" />
            {t.schedule.noRawDates}
          </p>
          {asOfDate && (
            <p className="mt-1.5 text-[11.5px] font-semibold text-muted">
              {interpolate(t.schedule.asOf, {
                date: asOfDate,
                patch: `${t.patch.dome} (${t.patch.o2})`,
              })}
            </p>
          )}
        </div>

        <div className="panel flex flex-col justify-between gap-3 p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              {t.schedule.confirmedEntry}
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-[19px] font-extrabold leading-tight tracking-tight text-ink">
              {lastEntered?.heroSlug ? (
                <Link
                  to={`/heroes/${lastEntered.heroSlug}`}
                  className="transition-colors hover:text-teal"
                >
                  {lastEnteredName}
                </Link>
              ) : (
                lastEnteredName
              )}
            </p>
            {confirmedDate && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-tealdeep">
                <IconCheck size={13} className="text-teal" />
                {interpolate(t.schedule.confirmedDate, {
                  date: formatGlobalDate(confirmedDate, lang),
                })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-teal/45 bg-tealwash/70 px-2 py-1 text-[11px] font-bold text-tealdeep">
              <IconGem size={12} />
              {interpolate(t.schedule.inChestCount, { count: inChestCount })}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber/50 bg-amberwash/70 px-2 py-1 text-[11px] font-bold text-[#8a5214]">
              <IconClock size={12} />
              {interpolate(t.schedule.upcomingCount, { count: upcomingCount })}
            </span>
          </div>
        </div>
      </section>

      <section aria-label={t.schedule.title} data-testid="schedule-grid" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => {
          const hero = heroesBySlug.get(entry.slug);
          const heroName = hero?.name ?? entry.name;
          const heroSlug = entry.heroSlug ?? entry.slug;
          const attrLabel = getAttributeMeta(entry.attribute).label[lang];
          const inChest = entry.globalChest3Status === 'in';
          const windowLabel =
            entry.globalStartConfirmed && entry.globalEndConfirmed
              ? t.schedule.confirmed
              : t.schedule.estimated;
          return (
            <article
              key={entry.id}
              data-testid="schedule-entry"
              data-hero-slug={heroSlug}
              data-global-order={entry.globalOrder}
              data-chest-status={entry.globalChest3Status}
              className="panel flex min-w-0 gap-3 p-3 transition-colors hover:border-teal/55 hover:bg-paper"
            >
              <Link
                to={`/heroes/${heroSlug}`}
                aria-label={interpolate(t.schedule.openHero, { name: heroName })}
                className="relative h-[112px] w-[70px] shrink-0 overflow-hidden rounded-lg border border-amber/60 bg-[#2a1a0e] shadow-[0_6px_14px_-10px_rgba(58,38,22,0.7)]"
              >
                {hero?.image && (
                  <img
                    data-testid="schedule-portrait"
                    src={assetUrl(hero.image)}
                    alt={interpolate(t.schedule.heroPortrait, { name: heroName })}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    data-testid="schedule-order"
                    title={interpolate(t.schedule.globalOrder, { order: entry.globalOrder })}
                    className="inline-flex items-center rounded-md border border-amber/55 bg-amberwash/75 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-[#8a5214]"
                  >
                    #{String(entry.globalOrder).padStart(2, '0')}
                  </span>
                  <span
                    data-testid="schedule-attribute"
                    title={interpolate(t.schedule.attributeLabel, { attribute: attrLabel })}
                    aria-label={interpolate(t.schedule.attributeLabel, { attribute: attrLabel })}
                    className="inline-flex items-center gap-1 rounded-md border border-borderwarm bg-cream/70 px-1.5 py-0.5 text-[10px] font-bold text-inksoft"
                  >
                    <AttributeIcon attribute={entry.attribute} size={13} />
                    {getAttributeMeta(entry.attribute).short}
                  </span>
                  {hero?.upcoming && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-teal px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.05em] text-ivory">
                      <span className="h-1 w-1 rounded-full bg-ivory" aria-hidden="true" />
                      {t.schedule.upcomingHero}
                    </span>
                  )}
                </div>

                <h2 className="mt-1.5 truncate text-[15.5px] font-extrabold leading-snug tracking-tight text-ink">
                  <Link to={`/heroes/${heroSlug}`} className="transition-colors hover:text-teal">
                    {heroName}
                  </Link>
                </h2>

                <dl className="mt-2 space-y-1.5">
                  <div>
                    <dt className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.05em] text-muted">
                      {t.schedule.globalBanner}
                      <span
                        className={cx(
                          'rounded px-1 py-px text-[9px] font-extrabold normal-case tracking-normal',
                          windowLabel === t.schedule.confirmed
                            ? 'bg-tealwash/80 text-tealdeep'
                            : 'bg-cream text-muted',
                        )}
                      >
                        {windowLabel}
                      </span>
                    </dt>
                    <dd className="mt-0.5 text-[11.5px] font-bold tabular-nums leading-snug text-ink">
                      {formatGlobalDate(entry.globalStart, lang)} – {formatGlobalDate(entry.globalEnd, lang)}
                    </dd>
                  </div>

                  <div>
                    <dt className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.05em] text-muted">
                      <IconGem size={11} className="text-amber" />
                      {t.schedule.chest3}
                    </dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span
                        className={cx(
                          'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold leading-tight',
                          inChest
                            ? 'border-teal/45 bg-tealwash/70 text-tealdeep'
                            : 'border-amber/55 bg-amberwash/70 text-[#8a5214]',
                        )}
                      >
                        {inChest ? <IconCheck size={10} /> : <IconClock size={10} />}
                        {inChest ? t.schedule.chestIn : t.schedule.chestUpcoming}
                      </span>
                      {entry.globalChest3Date ? (
                        <span
                          className={cx(
                            'text-[10.5px] font-semibold leading-snug',
                            entry.globalChest3DateConfirmed ? 'text-tealdeep' : 'text-inksoft',
                          )}
                        >
                          {entry.globalChest3DateConfirmed
                            ? interpolate(t.schedule.confirmedDate, {
                                date: formatGlobalDate(entry.globalChest3Date, lang),
                              })
                            : interpolate(t.schedule.estimatedDate, {
                                date: formatGlobalDate(entry.globalChest3Date, lang),
                              })}
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-semibold leading-snug text-muted">
                          {t.schedule.inChestNoDate}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                <Link
                  to={`/heroes/${heroSlug}`}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-teal transition-colors hover:text-tealdeep"
                >
                  {t.common.viewDetails}
                  <IconArrowRight size={12} />
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
