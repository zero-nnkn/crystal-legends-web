import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  getAttributeMeta,
  heroesBySlug,
  heroesOrdered,
  skillDescription,
  skillName,
  skillUpgrades,
  tagLabel,
} from '../lib/data';
import type { AwakeningStatKey, BaseStats } from '../lib/types';
import { assetUrl, cx, formatDate, formatNumber } from '../lib/utils';
import { Breadcrumbs, EmptyState } from '../components/ui';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBow,
  IconInfo,
  IconShield,
  IconSparkles,
  IconStar,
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

type TabId = 'skills' | 'awakening' | 'stats';

const AWAKENING_STAT_ORDER: AwakeningStatKey[] = [
  'strength',
  'agility',
  'intelligence',
  'hp',
  'physicalAttack',
  'magicPower',
];

function awakeningStatLabel(key: AwakeningStatKey, t: Copy): string {
  switch (key) {
    case 'strength':
      return t.attributes.strength;
    case 'agility':
      return t.attributes.agility;
    case 'intelligence':
      return t.attributes.intelligence;
    case 'hp':
      return t.hero.stat.hp;
    case 'physicalAttack':
      return t.hero.stat.physicalAttack;
    case 'magicPower':
      return t.hero.stat.magicAttack;
  }
}

function formatAwakeningDate(iso: string, lang: 'vi' | 'en'): string {
  if (!iso) return '';
  if (lang === 'vi') return formatDate(iso);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function skillTagLabel(tag: string, t: Copy): string {
  const norm = tag.trim().toLowerCase();
  if (!norm) return '';
  if (norm === 'ultimate') return t.hero.ultimate;
  if (norm === 'bị động' || norm === 'passive') return t.hero.passive;
  if (norm === 'aura' || norm === 'hào quang') return t.hero.aura;
  return tag;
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

  useEffect(() => {
    setActiveTab('skills');
  }, [slug]);

  useEffect(() => {
    if (!hero) return undefined;
    const ids: TabId[] = hero.awakening ? ['skills', 'awakening', 'stats'] : ['skills', 'stats'];
    const elements = ids.map((id) => document.getElementById(id)).filter(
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

  const awakening = hero.awakening;
  const awakeningDateText = awakening?.releaseDate
    ? formatAwakeningDate(awakening.releaseDate, lang)
    : '';
  const heroIndex = heroesOrdered.findIndex((item) => item.id === hero.id);
  const prevHero = heroIndex > 0 ? heroesOrdered[heroIndex - 1] : heroesOrdered[heroesOrdered.length - 1];
  const nextHero = heroIndex < heroesOrdered.length - 1 ? heroesOrdered[heroIndex + 1] : heroesOrdered[0];
  const meta = getAttributeMeta(hero.attribute);
  const hasStats = STAT_KEYS.some((key) => hero.baseStats[key] !== null && hero.baseStats[key] !== undefined);
  const positionText =
    hero.position === 'front'
      ? t.hero.positionFront
      : hero.position === 'mid'
        ? t.hero.positionMid
        : hero.position === 'back'
          ? t.hero.positionBack
          : '';
  const positionIcon =
    hero.position === 'front' ? (
      <IconShield size={12} />
    ) : hero.position === 'mid' ? (
      <IconSwords size={12} />
    ) : hero.position === 'back' ? (
      <IconBow size={12} />
    ) : null;
  const starsText =
    hero.initialStars !== null && hero.initialStars !== undefined
      ? interpolate(t.hero.initialStarsValue, { n: hero.initialStars })
      : '';

  const scrollToSection = (id: TabId) => {
    setActiveTab(id);
    const element = document.getElementById(id);
    if (!element) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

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
        <span className="absolute inset-x-0 top-0 h-[3px] bg-amber" aria-hidden="true" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div
            className="relative w-[164px] shrink-0 overflow-hidden rounded-xl border-2 border-amber bg-[#2a1a0e] shadow-[0_14px_30px_-18px_rgba(21,13,7,0.8)] sm:w-[200px]"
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
              {hero.upcoming && (
                <span
                  data-testid="hero-upcoming-badge"
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal px-2 py-0.5 text-[11.5px] font-bold text-ivory shadow-[0_1px_2px_rgba(58,38,22,0.14)]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-ivory" aria-hidden="true" />
                  {t.card.upcoming}
                </span>
              )}
              {positionText && (
                <span
                  data-testid="hero-position-pill"
                  title={`${t.hero.positionLabel}: ${positionText}`}
                  aria-label={`${t.hero.positionLabel}: ${positionText}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-teal/45 bg-tealwash/70 px-2 py-0.5 text-[11.5px] font-semibold text-tealdeep"
                >
                  {positionIcon}
                  {positionText}
                </span>
              )}
              {starsText && (
                <span
                  data-testid="hero-stars-pill"
                  title={`${t.hero.initialStarsLabel}: ${starsText}`}
                  aria-label={`${t.hero.initialStarsLabel}: ${starsText}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber/55 bg-amberwash/80 px-2 py-0.5 text-[11.5px] font-semibold text-[#8a5214]"
                >
                  <IconStar size={11} className="text-amber" />
                  {starsText}
                </span>
              )}
              {hero.tags
                .filter((tag) => tag === 'anniversary')
                .map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md border border-borderwarm bg-cream/70 px-2 py-0.5 text-[11.5px] font-semibold text-inksoft"
                  >
                    {tagLabel(tag, lang)}
                  </span>
                ))}
            </div>

            <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight text-ink sm:text-[36px]">
              {hero.name}
            </h1>
            {lang === 'vi' && hero.aliases && hero.aliases.length > 0 && (
              <div
                data-testid="hero-aliases"
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <span className="text-[11.5px] font-semibold text-muted">
                  {t.hero.alsoKnownAs}:
                </span>
                {hero.aliases.map((alias) => (
                  <span
                    key={alias}
                    data-testid="hero-alias-chip"
                    className="inline-flex items-center rounded-md border border-amber/45 bg-cream px-2 py-0.5 text-[11.5px] font-semibold text-[#6e4512]"
                  >
                    {alias}
                  </span>
                ))}
              </div>
            )}
            <p className="mt-1.5 text-[13px] text-muted">{t.hero.o2Sub}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/gear" className="btn btn-outline-teal">
                <IconShield size={15} />
                {t.hero.gearLink}
              </Link>
              <Link to="/heroes" className="btn">
                <IconArrowLeft size={14} />
                {t.hero.back}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="detail-tabs" role="tablist" aria-label={hero.name}>
        {(
          [
            ['skills', t.hero.tabs.skills],
            ...(awakening ? ([['awakening', t.hero.tabs.awakening]] as Array<[TabId, string]>) : []),
            ['stats', t.hero.tabs.stats],
          ] as Array<[TabId, string]>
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
        </div>

        {hero.skills.length === 0 ? (
          <div className="panel p-6 text-sm text-muted">{t.common.loading}</div>
        ) : (
          <div className="space-y-3">
            {hero.skills.map((skill) => {
              const isUltimate = skill.tag.trim().toLowerCase() === 'ultimate';
              const tagLabelText = skillTagLabel(skill.tag, t);
              const displayName = skillName(skill, lang);
              const description = skillDescription(skill, lang);
              const upgrades = skillUpgrades(skill, lang);
              return (
                <article
                  key={`${skill.slot}-${skill.nameEn || skill.name}`}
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
                  <h3 className="mt-2 text-lg font-extrabold tracking-tight text-ink sm:text-xl">{displayName}</h3>

                  {description.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      {description.map((line, index) => (
                        <p key={index} className="text-[13.5px] leading-relaxed text-inksoft">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}

                  {upgrades.length > 0 && (
                    <div className="mt-3.5">
                      <p className="mb-1.5 text-[11.5px] font-bold text-muted">
                        {t.hero.upgrades} · {upgrades.length}
                      </p>
                      <div className="space-y-1.5">
                        {upgrades.map((upgrade, index) => (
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

      {/* Awakening (only heroes with published awakening data) */}
      {awakening && (
        <section id="awakening" data-testid="hero-awakening" className="section-anchor space-y-3 pt-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                {t.hero.awakeningTitle}
              </h2>
              <p className="mt-1 text-[13px] text-muted">{t.hero.awakeningSub}</p>
            </div>
            {awakening.upcoming ? (
              <span
                data-testid="hero-awakening-upcoming"
                className="inline-flex items-center gap-1.5 rounded-md border border-teal/45 bg-tealwash/70 px-2.5 py-1 text-[11px] font-bold leading-tight text-tealdeep"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal" aria-hidden="true" />
                {interpolate(t.hero.awakeningUpcoming, { date: awakeningDateText })}
              </span>
            ) : (
              <span
                data-testid="hero-awakening-live"
                className="inline-flex items-center gap-1.5 rounded-md border border-amber/55 bg-amberwash/75 px-2.5 py-1 text-[11px] font-extrabold leading-tight text-[#8a5214]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber" aria-hidden="true" />
                {t.hero.awakeningLive}
              </span>
            )}
          </div>

          <article className="panel overflow-hidden p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber/55 bg-amberwash/70 text-[#8a5214]"
                aria-hidden="true"
              >
                <IconSparkles size={17} />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold leading-tight tracking-tight text-ink sm:text-xl">
                  {awakening.name[lang]}
                </h3>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#8a5214]">
                  {t.hero.awakeningTitle} ·{' '}
                  {interpolate(t.hero.awakeningLevel, { n: awakening.level })}
                </p>
              </div>
              {awakening.releaseDate && (
                <Link
                  to="/releases/morphling"
                  data-testid="hero-awakening-release-link"
                  className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-bold text-teal transition-colors hover:text-tealdeep"
                >
                  {t.hero.awakeningReleaseLink}
                  <IconArrowRight size={12} />
                </Link>
              )}
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">
                {t.hero.awakeningStats}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="hero-awakening-stats">
                {AWAKENING_STAT_ORDER.filter(
                  (key) => awakening.stats[key] !== undefined && awakening.stats[key] !== null,
                ).map((key) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-borderwarm/70 bg-cream/45 px-3 py-2 text-[12.5px]"
                  >
                    <span className="text-muted">{awakeningStatLabel(key, t)}</span>
                    <span className="font-extrabold tabular-nums text-ink">
                      {formatNumber(awakening.stats[key], lang)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">
                {t.hero.awakeningEffects}
              </p>
              <ul className="space-y-2" data-testid="hero-awakening-effects">
                {awakening.effects.map((effect, index) => (
                  <li
                    key={index}
                    className="flex gap-2.5 rounded-lg border border-borderwarm/70 bg-paper/70 px-3 py-2.5 text-[13px] leading-relaxed text-inksoft"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-extrabold tabular-nums text-ivory">
                      {index + 1}
                    </span>
                    <span className="min-w-0">{effect[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </section>
      )}

      {/* O2 Base Stats */}
      <section id="stats" className="section-anchor space-y-3 pt-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{t.hero.statsTitle}</h2>
          <p className="mt-1 text-[13px] text-muted">{t.hero.statsSub}</p>
        </div>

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
