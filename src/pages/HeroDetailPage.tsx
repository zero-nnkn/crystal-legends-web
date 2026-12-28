import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  bosses,
  bossDisplayName,
  damageTypeLabel,
  getAttributeMeta,
  heroesBySlug,
  heroesOrdered,
  scheduleByHeroSlug,
  scheduleStatusLabel,
  staffByHeroSlug,
  tagLabel,
} from '../lib/data';
import { loadComps, normalizeHeroSlots } from '../lib/labStorage';
import type { BaseStats } from '../lib/types';
import { assetUrl, cx, formatDate, formatNumber } from '../lib/utils';
import { Breadcrumbs, DetailNodes, EmptyState, Pill } from '../components/ui';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconFlask,
  IconInfo,
  IconPlus,
  IconShield,
  IconSparkles,
  IconStaff,
  IconSwords,
} from '../components/Icons';
import type { Copy } from '../lib/i18n';

const STAT_KEYS: Array<keyof BaseStats> = [
  'hp',
  'physicalAttack',
  'magicAttack',
  'physicalArmor',
  'magicResist',
  'physicalCrit',
  'magicCrit',
  'physicalDodge',
  'magicDodge',
  'attackSpeed',
  'energy',
];

const TAB_IDS = ['skills', 'stats-gear', 'boss-synergies'] as const;
type TabId = (typeof TAB_IDS)[number];

function skillTagLabel(tag: string, t: Copy): string {
  const norm = tag.trim().toLowerCase();
  if (!norm) return '';
  if (norm === 'ultimate') return t.hero.ultimate;
  if (norm === 'bị động' || norm === 'passive') return t.hero.passive;
  if (norm === 'aura' || norm === 'hào quang') return t.hero.aura;
  return tag;
}

function tagChipClass(tag: string): string {
  if (tag === 'next-patch-awakening') return 'border-teal/60 bg-tealwash text-tealdeep';
  if (tag === 'latest' || tag === 'next-week') return 'border-teal/50 bg-tealwash/70 text-tealdeep';
  if (tag === 'divine-staff') return 'border-amber/50 bg-amberwash text-[#8a5214]';
  return 'border-borderwarm bg-cream/70 text-inksoft';
}

function HeroNotFound({ t }: { t: Copy }) {
  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[
          { label: t.heroes.breadcrumbRoot, to: '/' },
          { label: t.hero.breadcrumb, to: '/heroes' },
          { label: t.common.notFoundTag },
        ]}
      />
      <EmptyState
        icon={<IconSwords size={24} />}
        title={t.hero.notFound}
        hint={t.hero.notFoundDesc}
        action={
          <Link to="/heroes" className="btn btn-ink">
            <IconArrowLeft size={15} />
            {t.hero.back}
          </Link>
        }
      />
    </div>
  );
}

export function HeroDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang } = useI18n();
  const hero = slug ? heroesBySlug.get(slug) : undefined;

  const [activeTab, setActiveTab] = useState<TabId>('skills');
  const savedComps = useMemo(() => loadComps(), []);

  useEffect(() => {
    setActiveTab('skills');
  }, [slug]);

  useEffect(() => {
    if (!hero) return undefined;
    const elements = TAB_IDS.map((id) => document.getElementById(id)).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActiveTab(visible[0].target.id as TabId);
      },
      { rootMargin: '-110px 0px -62% 0px', threshold: 0 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [hero]);

  if (!hero) return <HeroNotFound t={t} />;

  const heroIndex = heroesOrdered.findIndex((item) => item.id === hero.id);
  const prevHero = heroIndex > 0 ? heroesOrdered[heroIndex - 1] : heroesOrdered[heroesOrdered.length - 1];
  const nextHero = heroIndex < heroesOrdered.length - 1 ? heroesOrdered[heroIndex + 1] : heroesOrdered[0];
  const staff = staffByHeroSlug.get(hero.slug);
  const schedule = scheduleByHeroSlug.get(hero.slug);
  const meta = getAttributeMeta(hero.attribute);
  const isPortal = hero.tags.some((tag) => ['latest', 'next-week', 'next-patch-awakening'].includes(tag));
  const hasStats = STAT_KEYS.some((key) => hero.baseStats[key] !== null && hero.baseStats[key] !== undefined);
  const badgeLabel = hero.tags.includes('latest')
    ? t.card.latest
    : hero.tags.includes('next-week')
      ? t.card.nextWeek
      : hero.tags.includes('next-patch-awakening')
        ? t.card.nextAwakening
        : t.card.o2;

  const scrollToSection = (id: TabId) => {
    setActiveTab(id);
    const element = document.getElementById(id);
    if (!element) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const savedInBosses = bosses.filter((boss) => {
    const override = savedComps[boss.id];
    if (!override) return false;
    const safe = normalizeHeroSlots(override.safeComp);
    const high = normalizeHeroSlots(override.highRollComp);
    return safe.includes(hero.id) || high.includes(hero.id);
  });

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[
          { label: t.heroes.breadcrumbRoot, to: '/' },
          { label: t.hero.breadcrumb, to: '/heroes' },
          { label: hero.name },
        ]}
      />

      <header className="panel relative overflow-hidden p-4 sm:p-6">
        <span
          className={cx('absolute inset-x-0 top-0 h-[3px]', isPortal ? 'bg-teal' : 'bg-amber')}
          aria-hidden="true"
        />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div
            className={cx(
              'relative w-[164px] shrink-0 overflow-hidden rounded-xl border-2 bg-[#2a1a0e] shadow-[0_14px_30px_-18px_rgba(21,13,7,0.8)] sm:w-[200px]',
              isPortal ? 'border-teal' : 'border-amber',
            )}
            style={{ aspectRatio: '328 / 526' }}
          >
            <img
              src={assetUrl(hero.image)}
              alt={interpolate(t.common.heroPortrait, { name: hero.name })}
              width={328}
              height={526}
              className="h-full w-full object-cover"
              decoding="async"
              data-testid="hero-detail-portrait"
            />
            <span className="portrait-badge portrait-badge--o2 left-2 right-auto top-2">{t.card.o2}</span>
            {isPortal && (
              <span className="portrait-badge portrait-badge--portal left-auto right-2 top-2">{badgeLabel}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-borderwarm bg-cream px-2 py-0.5 text-[11.5px] font-semibold text-ink">
                <span className="font-extrabold text-[#8a5214]">{meta.short}</span>
                {meta.label[lang]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber/50 bg-amberwash px-2 py-0.5 text-[11.5px] font-bold text-[#8a5214]">
                <IconShield size={12} />
                {t.common.o2Badge}
              </span>
              {hero.tags.map((tag) => (
                <span
                  key={tag}
                  className={cx(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold',
                    tagChipClass(tag),
                  )}
                >
                  {tagLabel(tag, lang)}
                </span>
              ))}
            </div>

            <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight text-ink sm:text-[36px]">
              {hero.name}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted">{t.hero.o2Sub}</p>

            {hero.tags.includes('next-patch-awakening') && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-teal/40 bg-tealwash/60 px-3 py-2 text-[12.5px] leading-relaxed text-tealdeep">
                <IconSparkles size={15} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">{t.hero.awakeningTitle}</p>
                  <p className="mt-0.5 text-[12px] text-[#1a5c66]">{t.hero.awakeningNote}</p>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/lab?hero=${hero.slug}`} className="btn btn-amber">
                <IconFlask size={15} />
                {t.hero.bossTry}
              </Link>
              {staff && (
                <Link to={`/staffs#staff-${staff.slug}`} className="btn btn-outline-teal">
                  <IconStaff size={15} />
                  {t.hero.openStaff}: {staff.name}
                </Link>
              )}
              {schedule && (
                <Link to={`/schedule?q=${encodeURIComponent(hero.name)}`} className="btn">
                  <IconCalendar size={15} />
                  {formatDate(schedule.limitedStart)} → {formatDate(schedule.limitedEnd)}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="detail-tabs" role="tablist" aria-label={hero.name}>
        {(
          [
            ['skills', t.hero.tabs.skills],
            ['stats-gear', t.hero.tabs.statsGear],
            ['boss-synergies', t.hero.tabs.bossSynergies],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={id}
            onClick={() => scrollToSection(id)}
            className="detail-tab"
          >
            {label}
          </button>
        ))}
      </div>

      {/* Skills */}
      <section id="skills" className="section-anchor space-y-3 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{t.hero.skillsTitle}</h2>
            <p className="mt-1 text-[13px] text-muted">{t.hero.skillsSub}</p>
          </div>
          {lang === 'en' && (
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
              <IconInfo size={13} />
              {t.common.sourceLanguageNote}
            </span>
          )}
        </div>

        {hero.awakening.length > 0 && hero.tags.includes('next-patch-awakening') && (
          <article className="panel overflow-hidden border-teal/45 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-teal/50 bg-tealwash text-tealdeep">
                <IconSparkles size={16} />
              </span>
              <h3 className="text-base font-extrabold text-ink sm:text-lg">{t.hero.awakeningTitle}</h3>
              <span className="inline-flex items-center rounded-md border border-teal/50 bg-tealwash px-2 py-0.5 text-[11px] font-bold text-tealdeep">
                {t.hero.awakeningBadge}
              </span>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{t.hero.awakeningNote}</p>
            <div className="mt-3 rounded-lg border border-borderwarm/70 bg-paper/70 p-3">
              <p className="mb-2 text-[11.5px] font-bold text-tealdeep">{t.hero.awakeningPreviewTitle}</p>
              <DetailNodes nodes={hero.awakening} />
            </div>
          </article>
        )}

        {hero.skills.length === 0 ? (
          <div className="panel p-6 text-sm text-muted">{t.common.loading}</div>
        ) : (
          <div className="space-y-3">
            {hero.skills.map((skill) => {
              const isUltimate = skill.tag.trim().toLowerCase() === 'ultimate';
              const tagLabelText = skillTagLabel(skill.tag, t);
              return (
                <article
                  key={`${skill.slot}-${skill.name}`}
                  className={cx(
                    'panel overflow-hidden p-4 sm:p-5',
                    isUltimate && 'border-amber/65 shadow-[inset_3px_0_0_#D48622]',
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cx(
                        'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-extrabold',
                        isUltimate
                          ? 'bg-amber text-[#2b1a0e]'
                          : 'border border-borderwarm bg-cream text-inksoft',
                      )}
                    >
                      S{skill.slot}
                    </span>
                    <span className="text-[11.5px] font-semibold text-muted">
                      {interpolate(t.hero.skillLabel, { n: skill.slot })}
                    </span>
                    {tagLabelText && (
                      <span
                        className={cx(
                          'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold',
                          isUltimate
                            ? 'border-amber/60 bg-amberwash text-[#8a5214]'
                            : 'border-borderwarm bg-paper text-inksoft',
                        )}
                      >
                        {tagLabelText}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-extrabold tracking-tight text-ink sm:text-xl">{skill.name}</h3>

                  {skill.description.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      {skill.description.map((line, index) => (
                        <p key={index} className="text-[13.5px] leading-relaxed text-inksoft">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}

                  {skill.upgrades.length > 0 && (
                    <div className="mt-3.5">
                      <p className="mb-1.5 text-[11.5px] font-bold text-muted">
                        {t.hero.upgrades} · {skill.upgrades.length}
                      </p>
                      <div className="space-y-1.5">
                        {skill.upgrades.map((upgrade, index) => (
                          <div key={index} className="upgrade-row">
                            <span className="upgrade-chip">
                              {interpolate(t.hero.upgradeChip, { n: index + 1 })}
                            </span>
                            <span className="min-w-0 text-[13px] leading-relaxed text-inksoft">{upgrade}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* O2 Stats & Gear */}
      <section id="stats-gear" className="section-anchor space-y-3 pt-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{t.hero.statsTitle}</h2>
          <p className="mt-1 text-[13px] text-muted">{t.hero.statsSub}</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="panel p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
              {STAT_KEYS.map((key) => {
                const value = hero.baseStats[key];
                const pending = value === null || value === undefined;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 border-b border-borderwarm/50 py-2 text-[13px] last:border-b-0"
                  >
                    <span className="text-muted">{t.hero.stat[key]}</span>
                    <span className={cx('font-bold tabular-nums', pending ? 'text-mutedsoft' : 'text-ink')}>
                      {pending ? '—' : formatNumber(value, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
            {!hasStats && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber/35 bg-amberwash/60 px-3 py-2 text-[12px] leading-relaxed text-[#6e4512]">
                <IconInfo size={14} className="mt-0.5 shrink-0 text-amber" />
                <div>
                  <p className="font-bold">{t.hero.statsPending}</p>
                  <p className="mt-0.5 text-[#7d5a2c]">{t.hero.statsPendingLong}</p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="panel p-4">
              <h3 className="text-[15px] font-extrabold text-ink">{t.hero.gearTitle}</h3>
              <p className="mt-0.5 text-[12px] text-muted">{t.hero.gearSub}</p>
              {staff ? (
                <Link
                  to={`/staffs#staff-${staff.slug}`}
                  className="group mt-3 flex items-center gap-3 rounded-lg border border-borderwarm/80 bg-paper/70 p-2.5 transition hover:border-teal/60 hover:bg-tealwash/30"
                >
                  <span className="h-[76px] w-[68px] shrink-0 overflow-hidden rounded-md border border-borderwarm bg-cream">
                    <img
                      src={assetUrl(staff.image)}
                      alt={staff.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold text-[#8a5214]">{t.hero.linkedStaff}</span>
                    <span className="block truncate text-sm font-bold text-ink">{staff.name}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{t.hero.linkedStaffDesc}</span>
                  </span>
                  <IconArrowRight size={15} className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" />
                </Link>
              ) : (
                <p className="mt-3 rounded-lg border border-dashed border-borderwarm bg-paper/50 px-3 py-2.5 text-[12.5px] text-muted">
                  {t.hero.noStaff}
                </p>
              )}
            </div>

            <div className="panel p-4">
              <h3 className="flex items-center gap-1.5 text-[15px] font-extrabold text-ink">
                <IconCalendar size={15} className="text-teal" />
                {t.hero.inSchedule}
              </h3>
              {schedule ? (
                <div className="mt-2 space-y-2">
                  <p className="text-[13px] font-semibold text-inksoft">
                    {interpolate(t.hero.inScheduleDesc, {
                      start: formatDate(schedule.limitedStart),
                      end: formatDate(schedule.limitedEnd),
                    })}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Pill className="border-teal/40 bg-tealwash text-tealdeep">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal" aria-hidden="true" />
                      {scheduleStatusLabel(schedule, lang)}
                    </Pill>
                    {schedule.soulChest3PredictedDate && (
                      <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">
                        <IconCheck size={12} />
                        {interpolate(t.hero.predictedChest, {
                          date: formatDate(schedule.soulChest3PredictedDate),
                        })}
                      </Pill>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{t.hero.noSchedule}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Boss Synergies */}
      <section id="boss-synergies" className="section-anchor space-y-3 pt-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{t.hero.bossTitle}</h2>
          <p className="mt-1 text-[13px] text-muted">{t.hero.bossSub}</p>
        </div>

        <div className="panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-extrabold text-ink">{t.hero.bossSavedIn}</h3>
            <Link to="/lab" className="inline-flex items-center gap-1 text-[12px] font-bold text-teal hover:text-tealdeep">
              {t.nav.lab}
              <IconArrowRight size={13} />
            </Link>
          </div>
          {savedInBosses.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {savedInBosses.map((boss) => {
                const override = savedComps[boss.id];
                const safe = override ? normalizeHeroSlots(override.safeComp).includes(hero.id) : false;
                const high = override ? normalizeHeroSlots(override.highRollComp).includes(hero.id) : false;
                return (
                  <Link
                    key={boss.id}
                    to={`/lab?boss=${boss.id}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-teal/45 bg-tealwash/60 px-2.5 py-1 text-[12px] font-semibold text-tealdeep transition hover:bg-tealwash"
                  >
                    {bossDisplayName(boss, lang)}
                    {safe && <span className="rounded bg-teal px-1.5 py-0.5 text-[10px] font-bold text-ivory">{t.hero.bossSavedSafe}</span>}
                    {high && <span className="rounded bg-amber px-1.5 py-0.5 text-[10px] font-bold text-[#2b1a0e]">{t.hero.bossSavedHigh}</span>}
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="mt-1.5 text-[12.5px] text-muted">{t.hero.bossEmptySaved}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {bosses.map((boss) => (
            <Link
              key={boss.id}
              to={`/lab?boss=${boss.id}&hero=${hero.slug}`}
              data-boss={boss.id}
              className="group flex items-center gap-3 rounded-lg border border-borderwarm/80 bg-paper/70 p-2.5 transition hover:border-teal/60 hover:bg-tealwash/35"
            >
              <span className="h-[70px] w-[44px] shrink-0 overflow-hidden rounded-md border border-amber/60 bg-[#2a1a0e]">
                <img
                  src={assetUrl(boss.image)}
                  alt={bossDisplayName(boss, lang)}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block text-[13px] font-bold leading-snug text-ink">
                  {bossDisplayName(boss, lang)}
                </span>
                <span className="mt-0.5 block text-[11.5px] text-muted">{damageTypeLabel(boss.damageType, lang)}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-bold text-teal">
                  <IconPlus size={12} />
                  {t.hero.bossAdd}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <nav className="flex flex-wrap items-center justify-between gap-2 border-t border-borderwarm/60 pt-4 text-[12.5px]">
        <Link to={`/heroes/${prevHero.slug}`} className="btn max-w-[48%] justify-start">
          <IconArrowLeft size={14} />
          <span className="truncate">{prevHero.name}</span>
        </Link>
        <Link to="/heroes" className="inline-flex items-center gap-1 font-semibold text-muted transition hover:text-ink">
          {t.hero.back}
        </Link>
        <Link to={`/heroes/${nextHero.slug}`} className="btn max-w-[48%] justify-end">
          <span className="truncate">{nextHero.name}</span>
          <IconArrowRight size={14} />
        </Link>
      </nav>
    </div>
  );
}
