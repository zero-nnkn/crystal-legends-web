import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import {
  getAttributeMeta,
  heroes,
  heroesBySlug,
  scheduleByHeroSlug,
  scheduleStatusLabel,
  staffByHeroSlug,
} from '../lib/data';
import type { BaseStats, DetailNode } from '../lib/types';
import { cx, formatDate, formatNumber } from '../lib/utils';
import { AttributeBadge, DetailNodes, Pill, TagBadge } from '../components/ui';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconInfo,
  IconShield,
  IconSparkles,
  IconStaff,
  IconSwords,
} from '../components/Icons';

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

function SkillTagPill({ tag }: { tag: string }) {
  const { lang } = useI18n();
  if (!tag) return null;
  const lower = tag.toLowerCase();
  const normalized = lower.trim();
  let label = tag;
  if (normalized === 'bị động' || normalized === 'passive') label = lang === 'vi' ? 'Bị động' : 'Passive';
  else if (normalized === 'aura' || normalized === 'hào quang') label = lang === 'vi' ? 'Hào quang' : 'Aura';
  const tone = lower.includes('ultimate')
    ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
    : lower.includes('aura') || lower.includes('hào quang')
      ? 'border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-200'
      : lower.includes('bị động') || lower.includes('passive')
        ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
        : 'border-sky-400/40 bg-sky-400/10 text-sky-200';
  return (
    <span className={cx('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', tone)}>
      {label}
    </span>
  );
}

function AwakeningList({ nodes }: { nodes: DetailNode[] }) {
  return <DetailNodes nodes={nodes} />;
}

export function HeroDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang } = useI18n();

  const hero = slug ? heroesBySlug.get(slug) : undefined;
  const heroIndex = slug ? heroes.findIndex((h) => h.slug === slug) : -1;

  const staff = hero ? staffByHeroSlug.get(hero.slug) : undefined;
  const schedule = hero ? scheduleByHeroSlug.get(hero.slug) : undefined;

  const prevHero = useMemo(() => {
    if (heroIndex < 0 || heroes.length === 0) return undefined;
    return heroes[(heroIndex - 1 + heroes.length) % heroes.length];
  }, [heroIndex]);
  const nextHero = useMemo(() => {
    if (heroIndex < 0 || heroes.length === 0) return undefined;
    return heroes[(heroIndex + 1) % heroes.length];
  }, [heroIndex]);

  if (!hero) {
    return (
      <div className="panel mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
          <IconSwords size={26} />
        </div>
        <p className="label-caps mb-1.5 text-rose-300">{t.common.notFoundTag}</p>
        <h1 className="text-2xl font-extrabold text-white">{t.hero.notFound}</h1>
        <p className="mt-2 text-sm text-slate-400">{t.hero.notFoundDesc}</p>
        <Link to="/heroes" className="btn btn-primary mt-6">
          <IconArrowLeft size={16} />
          {t.hero.back}
        </Link>
      </div>
    );
  }

  const attr = getAttributeMeta(hero.attribute);
  const initial = hero.name.trim().charAt(0).toUpperCase() || '?';
  const hasStats = STAT_KEYS.some((key) => hero.baseStats[key] !== null && hero.baseStats[key] !== undefined);

  return (
    <div className="space-y-6">
      <Link
        to="/heroes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 transition hover:text-cyan-200"
      >
        <IconArrowLeft size={16} />
        {t.hero.back}
      </Link>

      {/* Hero header */}
      <section className="panel panel-accent relative overflow-hidden p-5 sm:p-7">
        <div
          className={cx('pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r', attr.gradientClass)}
          aria-hidden="true"
        />
        <div
          className={cx(
            'pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br opacity-20 blur-3xl',
            attr.gradientClass,
          )}
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div
            className={cx(
              'relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border bg-gradient-to-br text-4xl font-extrabold text-white shadow-2xl',
              attr.borderClass,
              attr.gradientClass,
            )}
          >
            <span className="absolute inset-[3px] rounded-[21px] bg-slate-950/75" aria-hidden="true" />
            <span className={cx('relative', attr.textClass)}>{initial}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-400/15 to-orange-400/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                <IconShield size={13} />
                {t.common.o2Badge}
              </span>
              <AttributeBadge attribute={hero.attribute} size="md" />
              {hero.tags.map((tag) => (
                <TagBadge key={tag} tag={tag} />
              ))}
            </div>
            <h1 className="mt-2.5 break-words text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              {hero.name}
            </h1>
            <p className="mt-1.5 text-xs text-slate-400">
              {t.hero.o2Sub} · {interpolate(t.heroes.skillCount, { count: hero.skills.length })}
              {hero.awakening.length > 0 ? ` · ${t.heroes.awakening}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            {staff && (
              <Link
                to={`/equipment#staff-${staff.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-400/20"
              >
                <IconStaff size={16} />
                {t.hero.linkedStaff}
              </Link>
            )}
            {schedule && (
              <Link
                to={`/schedule?q=${encodeURIComponent(hero.name)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-400/20"
              >
                <IconCalendar size={16} />
                {t.hero.inSchedule}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_0.95fr] lg:items-start">
        {/* Left: skills + awakening */}
        <div className="space-y-5">
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="label-caps mb-1 text-cyan-300/80">{t.common.o2Badge}</p>
                <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{t.hero.skillsTitle}</h2>
                <p className="mt-1 text-sm text-slate-400">{t.hero.skillsSub}</p>
              </div>
              {lang === 'en' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-400">
                  <IconInfo size={13} />
                  {t.common.sourceLanguageNote}
                </span>
              )}
            </div>

            {hero.skills.length === 0 ? (
              <div className="panel p-6 text-sm text-slate-400">{t.common.loading}</div>
            ) : (
              <div className="space-y-4">
                {hero.skills.map((skill, index) => (
                  <article
                    key={`${skill.slot}-${skill.name}`}
                    style={{ animationDelay: `${index * 40}ms` }}
                    className="panel animate-fade-up overflow-hidden p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cx(
                          'inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-gradient-to-br px-2 text-sm font-extrabold text-slate-950 shadow-lg',
                          attr.gradientClass,
                        )}
                      >
                        S{skill.slot}
                      </span>
                      <span className="label-caps text-slate-500">{t.hero.skill} {skill.slot}</span>
                      <SkillTagPill tag={skill.tag} />
                    </div>
                    <h3 className="mt-2.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">{skill.name}</h3>

                    <div className="mt-3 space-y-2">
                      {skill.description.map((line, lineIndex) => (
                        <p key={lineIndex} className="text-[13.5px] leading-relaxed text-slate-300">
                          {line}
                        </p>
                      ))}
                    </div>

                    {skill.upgrades.length > 0 && (
                      <div className="mt-4 rounded-2xl border border-white/[0.07] bg-slate-950/45 p-3.5">
                        <div className="mb-2.5 flex items-center gap-2">
                          <IconSparkles size={14} className="text-amber-300" />
                          <span className="label-caps text-amber-200/90">{t.hero.upgrades}</span>
                          <span className="text-[11px] text-slate-500">
                            {interpolate(t.hero.upgradesCount, { count: skill.upgrades.length })}
                          </span>
                        </div>
                        <ol className="space-y-2">
                          {skill.upgrades.map((upgrade, upgradeIndex) => (
                            <li key={upgradeIndex} className="flex gap-2.5 text-[13px] leading-relaxed text-slate-300">
                              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-amber-400/25 bg-amber-400/10 text-[10px] font-extrabold text-amber-200">
                                {upgradeIndex + 1}
                              </span>
                              <span>{upgrade}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {hero.awakening.length > 0 && (
            <section className="panel p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-200">
                  <IconSparkles size={16} />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-white">{t.hero.awakeningTitle}</h2>
                  <p className="text-xs text-slate-400">{t.hero.awakeningSub}</p>
                </div>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-slate-950/40 p-4">
                <AwakeningList nodes={hero.awakening} />
              </div>
            </section>
          )}
        </div>

        {/* Right: O2 base stats + links */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="panel p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label-caps mb-1 text-amber-300/80">{t.common.o2Badge}</p>
                <h2 className="text-lg font-extrabold tracking-tight text-white">{t.hero.statsTitle}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{t.hero.statsSub}</p>
              </div>
              <IconShield size={20} className="shrink-0 text-amber-300/80" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {STAT_KEYS.map((key) => {
                const value = hero.baseStats[key];
                const pending = value === null || value === undefined;
                return (
                  <div
                    key={key}
                    className={cx(
                      'rounded-xl border px-3 py-2.5',
                      pending ? 'border-dashed border-white/10 bg-white/[0.02]' : 'border-white/10 bg-white/[0.04]',
                    )}
                  >
                    <p className="text-[11px] font-semibold text-slate-400">{t.hero.stat[key]}</p>
                    <p
                      className={cx(
                        'mt-0.5 text-sm font-extrabold tabular-nums',
                        pending ? 'text-slate-600' : 'text-white',
                      )}
                    >
                      {pending ? '—' : formatNumber(value, lang)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-100/85">
              <IconInfo size={15} className="mt-0.5 shrink-0 text-amber-300" />
              <div>
                <p className="font-bold text-amber-200">{hasStats ? t.common.o2Badge : t.hero.statsPending}</p>
                <p className="mt-0.5 text-amber-100/70">{t.hero.statsPendingLong}</p>
              </div>
            </div>
          </section>

          {staff && (
            <Link
              to={`/equipment#staff-${staff.slug}`}
              className="panel group block p-4 transition hover:-translate-y-0.5 hover:border-amber-400/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-200">
                  <IconStaff size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300/80">{t.hero.linkedStaff}</p>
                  <p className="truncate text-sm font-bold text-white">{staff.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{t.hero.linkedStaffDesc}</p>
                </div>
                <IconArrowRight size={16} className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-200" />
              </div>
            </Link>
          )}

          {schedule && (
            <Link
              to={`/schedule?q=${encodeURIComponent(hero.name)}`}
              className="panel group block p-4 transition hover:-translate-y-0.5 hover:border-emerald-400/40"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-200">
                  <IconCalendar size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300/80">{t.hero.inSchedule}</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {interpolate(t.hero.inScheduleDesc, {
                      start: formatDate(schedule.limitedStart),
                      end: formatDate(schedule.limitedEnd),
                    })}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Pill>{scheduleStatusLabel(schedule, lang)}</Pill>
                    {schedule.soulChest3PredictedDate && (
                      <Pill className="border-indigo-400/25 bg-indigo-500/10 text-indigo-200">
                        <IconCheck size={12} />
                        {interpolate(t.hero.predictedChest, { date: formatDate(schedule.soulChest3PredictedDate) })}
                      </Pill>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          )}

          <div className="panel p-4">
            <p className="label-caps mb-2">{t.hero.roleTags}</p>
            <div className="flex flex-wrap gap-1.5">
              <AttributeBadge attribute={hero.attribute} />
              {hero.tags.map((tag) => (
                <TagBadge key={tag} tag={tag} />
              ))}
              {hero.tags.length === 0 && <span className="text-xs text-slate-500">—</span>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {prevHero && (
              <Link to={`/heroes/${prevHero.slug}`} className="btn justify-start px-3 text-xs">
                <IconArrowLeft size={15} />
                <span className="truncate">{prevHero.name}</span>
              </Link>
            )}
            {nextHero && (
              <Link to={`/heroes/${nextHero.slug}`} className="btn justify-end px-3 text-xs">
                <span className="truncate">{nextHero.name}</span>
                <IconArrowRight size={15} />
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
