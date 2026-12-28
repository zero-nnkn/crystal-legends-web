import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  attributeCounts,
  bosses,
  communityLinks,
  equipmentItems,
  heroes,
  heroesFile,
  heroMatchesQuery,
  scheduleEntries,
  scheduleStatusLabel,
  staffs,
} from '../lib/data';
import { formatDate } from '../lib/utils';
import { AttributeBadge, Pill, SearchInput } from '../components/ui';
import {
  IconArrowRight,
  IconCalendar,
  IconChat,
  IconDiamond,
  IconFacebook,
  IconFlask,
  IconShield,
  IconSparkles,
  IconStaff,
  IconSwords,
  IconYoutube,
} from '../components/Icons';

const QUICK_SEARCHES = ['Crimson Mars', 'Roshan', 'Zeus', 'Medusa', 'Spectre', 'Prophet'];

export function HomePage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return heroes.filter((hero) => heroMatchesQuery(hero, q)).slice(0, 6);
  }, [query]);

  const totalMatches = useMemo(() => {
    const q = query.trim();
    if (!q) return 0;
    return heroes.filter((hero) => heroMatchesQuery(hero, q)).length;
  }, [query]);

  const latestSchedule = useMemo(() => scheduleEntries.slice(0, 5), []);
  const syncedDate = formatDate(heroesFile.meta.syncedAt.slice(0, 10));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q) navigate(`/heroes?q=${encodeURIComponent(q)}`);
  };

  const stats = [
    {
      key: 'heroes',
      to: '/heroes',
      value: heroes.length,
      unit: t.home.unitHero,
      label: t.home.statHeroes,
      sub: t.home.statHeroesSub,
      icon: <IconSwords size={22} />,
      accent: 'from-rose-500/20 to-orange-400/5 text-rose-200 border-rose-400/20',
    },
    {
      key: 'equipment',
      to: '/equipment',
      value: equipmentItems.length,
      unit: t.home.unitItem,
      label: t.home.statEquipment,
      sub: t.home.statEquipmentSub,
      icon: <IconShield size={22} />,
      accent: 'from-amber-500/20 to-yellow-400/5 text-amber-200 border-amber-400/20',
    },
    {
      key: 'staffs',
      to: '/equipment#staffs',
      value: staffs.length,
      unit: t.home.unitStaff,
      label: t.home.statStaffs,
      sub: t.home.statStaffsSub,
      icon: <IconStaff size={22} />,
      accent: 'from-fuchsia-500/20 to-violet-400/5 text-fuchsia-200 border-fuchsia-400/20',
    },
    {
      key: 'bosses',
      to: '/lab',
      value: bosses.length,
      unit: t.home.unitBoss,
      label: t.home.statBosses,
      sub: t.home.statBossesSub,
      icon: <IconFlask size={22} />,
      accent: 'from-cyan-500/20 to-indigo-400/5 text-cyan-200 border-cyan-400/20',
    },
  ];

  const quickCards = [
    {
      to: '/heroes',
      title: t.home.quickHeroesTitle,
      desc: t.home.quickHeroesDesc,
      cta: t.home.quickHeroesCta,
      icon: <IconSwords size={24} />,
      accent: true,
      gradient: 'from-indigo-500/25 via-slate-900/10 to-cyan-500/10',
    },
    {
      to: '/lab',
      title: t.home.quickLabTitle,
      desc: t.home.quickLabDesc,
      cta: t.home.quickLabCta,
      icon: <IconFlask size={24} />,
      accent: true,
      gradient: 'from-fuchsia-500/20 via-slate-900/10 to-indigo-500/20',
    },
    {
      to: '/equipment',
      title: t.home.quickEquipTitle,
      desc: t.home.quickEquipDesc,
      cta: t.home.quickEquipCta,
      icon: <IconShield size={22} />,
      accent: false,
      gradient: 'from-amber-500/10 to-transparent',
    },
    {
      to: '/schedule',
      title: t.home.quickScheduleTitle,
      desc: t.home.quickScheduleDesc,
      cta: t.home.quickScheduleCta,
      icon: <IconCalendar size={22} />,
      accent: false,
      gradient: 'from-emerald-500/10 to-transparent',
    },
  ];

  const communityIcons: Record<string, ReactNode> = {
    youtube: <IconYoutube size={20} />,
    zalo: <IconChat size={20} />,
    facebook: <IconFacebook size={20} />,
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-600/[0.16] via-slate-900/50 to-cyan-500/[0.1] px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 left-10 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute right-12 top-14 hidden h-52 w-52 rotate-12 rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-white/10 to-transparent lg:block" aria-hidden="true" />
        <div className="relative max-w-4xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
            <IconSparkles size={14} />
            {t.home.eyebrow}
          </div>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t.home.titleA}
            {lang === 'vi' ? (
              <>
                <br />
                <span className="text-slate-300">{t.home.titleB}</span>
              </>
            ) : (
              <>
                {' '}
                <span className="text-slate-300">{t.home.titleB}</span>
              </>
            )}
            <br />
            <span className="text-gradient">{t.home.titleAccent}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{t.home.subtitle}</p>

          <form onSubmit={handleSubmit} className="mt-7 max-w-2xl" role="search">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t.home.searchPlaceholder}
              ariaLabel={t.home.searchPlaceholder}
              size="lg"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{t.home.searchHint}:</span>
              {QUICK_SEARCHES.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setQuery(name)}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-100"
                >
                  {name}
                </button>
              ))}
            </div>
          </form>

          {query.trim() && (
            <div className="panel animate-fade-up mt-4 max-w-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
                <span className="label-caps">{t.home.searchResults}</span>
                <span className="text-xs text-slate-400">{totalMatches}</span>
              </div>
              {results.length === 0 ? (
                <p className="px-4 py-4 text-sm text-slate-400">{t.home.searchEmpty}</p>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {results.map((hero) => (
                    <li key={hero.id}>
                      <Link
                        to={`/heroes/${hero.slug}`}
                        className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/[0.05]"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br from-indigo-500/40 to-cyan-400/20 text-xs font-extrabold text-white">
                          {hero.name.charAt(0)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{hero.name}</span>
                        <AttributeBadge attribute={hero.attribute} />
                        <IconArrowRight size={15} className="text-slate-500" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to={`/heroes?q=${encodeURIComponent(query.trim())}`}
                className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/10"
              >
                {t.home.searchGo}
                <IconArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Dataset counters */}
      <section aria-label={t.home.statsTitle}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="label-caps mb-1 text-cyan-300/80">{t.home.statsTitle}</p>
            <p className="text-sm text-slate-400">{t.home.statsSub}</p>
          </div>
          <Pill>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {t.common.synced}: {syncedDate}
          </Pill>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.key}
              to={stat.to}
              className="panel group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/20"
            >
              <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${stat.accent.split(' ')[0]} ${stat.accent.split(' ')[1]} opacity-60`} aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold leading-none tracking-tight text-white">{stat.value}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{stat.unit}</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-white">{stat.label}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{stat.sub}</p>
                </div>
                <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${stat.accent.split(' ').slice(2).join(' ')}`}>
                  {stat.icon}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick cards */}
      <section aria-label={t.home.quickTitle}>
        <div className="mb-5">
          <p className="label-caps mb-1 text-cyan-300/80">{t.home.quickTitle}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {quickCards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className={`panel group relative flex flex-col overflow-hidden p-5 transition duration-200 hover:-translate-y-1 hover:border-white/25 ${
                card.accent ? 'panel-accent' : ''
              }`}
            >
              <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.gradient}`} aria-hidden="true" />
              <div className="relative flex flex-1 flex-col">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/60 text-cyan-200 shadow-inner transition group-hover:scale-105 group-hover:text-white">
                  {card.icon}
                </span>
                <h3 className="mt-4 text-lg font-extrabold tracking-tight text-white">{card.title}</h3>
                <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-slate-400">{card.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-cyan-200">
                  {card.cta}
                  <IconArrowRight size={15} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Attribute split + latest schedule */}
      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white">{t.home.attrTitle}</h2>
              <p className="mt-1 text-xs text-slate-400">{t.home.attrSub}</p>
            </div>
            <IconDiamond size={20} className="text-indigo-300/80" />
          </div>
          <div className="mt-5 space-y-4">
            {ATTRIBUTE_KEYS.map((key) => {
              const meta = ATTRIBUTE_META[key];
              const count = attributeCounts[key] ?? 0;
              const pct = heroes.length ? Math.round((count / heroes.length) * 100) : 0;
              return (
                <div key={key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-bold ${meta.textClass}`}>
                      <span aria-hidden="true">{meta.emoji}</span>
                      {meta.label[lang]}
                    </span>
                    <span className="font-semibold text-slate-300">
                      {count} <span className="text-slate-500">· {pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className={`h-full rounded-full ${meta.barClass}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {ATTRIBUTE_KEYS.map((key) => (
              <Link
                key={key}
                to={`/heroes?attribute=${key}`}
                className="chip text-xs"
              >
                <span aria-hidden="true">{ATTRIBUTE_META[key].emoji}</span>
                {ATTRIBUTE_META[key].label[lang]}
              </Link>
            ))}
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white">{t.home.recentTitle}</h2>
              <p className="mt-1 text-xs text-slate-400">{t.home.recentSub}</p>
            </div>
            <Link
              to="/schedule"
              className="inline-flex items-center gap-1 text-xs font-bold text-cyan-200 transition hover:text-cyan-100"
            >
              {t.home.recentCta}
              <IconArrowRight size={14} />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {latestSchedule.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                  {entry.heroSlug ? (
                    <Link to={`/heroes/${entry.heroSlug}`} className="transition hover:text-cyan-200">
                      {entry.name}
                    </Link>
                  ) : (
                    entry.name
                  )}
                </span>
                <AttributeBadge attribute={entry.attribute} />
                <span className="w-full text-xs text-slate-400 sm:w-auto sm:text-right">
                  {formatDate(entry.limitedStart)} → {formatDate(entry.limitedEnd)}
                </span>
                {entry.soulChest3PredictedDate && (
                  <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
                    {scheduleStatusLabel(entry, lang)}: {formatDate(entry.soulChest3PredictedDate)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Community */}
      <section className="panel relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="label-caps mb-1 text-cyan-300/80">{t.footer.community}</p>
            <h2 className="text-xl font-extrabold tracking-tight text-white">{t.home.communityTitle}</h2>
            <p className="mt-1 text-sm text-slate-400">{t.home.communitySub}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {communityLinks.map((link) => (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-slate-900/70"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200 transition group-hover:bg-white/10 group-hover:text-white">
                  {communityIcons[link.key]}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-white">{link.label}</span>
                  <span className="block truncate text-[11px] text-slate-400">{link.handle}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
        <p className="relative mt-5 text-[11px] text-slate-500">
          {t.common.gameStandard} · {t.footer.dataNote}
        </p>
      </section>
    </div>
  );
}
