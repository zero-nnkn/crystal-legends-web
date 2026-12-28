import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  bosses,
  communityLinks,
  equipmentItems,
  heroes,
  heroesBySlug,
  heroesOrdered,
  heroMatchesQuery,
  scheduleEntries,
  scheduleStatusLabel,
  staffs,
} from '../lib/data';
import { assetUrl, cx, formatDate } from '../lib/utils';
import { AttributeBadge, SearchInput } from '../components/ui';
import { HeroCard } from '../components/HeroCard';
import {
  IconArrowRight,
  IconCalendar,
  IconChat,
  IconFacebook,
  IconFlask,
  IconList,
  IconSearch,
  IconShield,
  IconStaff,
  IconSwords,
  IconYoutube,
} from '../components/Icons';

const QUICK_SEARCHES = ['Dome', 'Morphling', 'Zeus', 'Medusa', 'Crimson Mars', 'Doomsday Envoy'];

function CommunityIcon({ name }: { name: string }): ReactNode {
  if (name === 'youtube') return <IconYoutube size={16} />;
  if (name === 'zalo') return <IconChat size={16} />;
  return <IconFacebook size={16} />;
}

export function HomePage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const spotlights = useMemo(
    () =>
      ['dome', 'morphling', 'zeus', 'doomsday-envoy']
        .map((slug) => heroesBySlug.get(slug))
        .filter((hero): hero is NonNullable<typeof hero> => Boolean(hero)),
    [],
  );

  const featured = useMemo(() => {
    const list: typeof heroes = [];
    const seen = new Set<string>();
    const push = (hero: (typeof heroes)[number]) => {
      if (seen.has(hero.id) || list.length >= 12) return;
      seen.add(hero.id);
      list.push(hero);
    };
    spotlights.forEach(push);
    heroesOrdered.filter((hero) => hero.startDate).slice(0, 6).forEach(push);
    heroesOrdered.filter((hero) => hero.tags.includes('divine-staff')).forEach(push);
    heroesOrdered.forEach(push);
    return list.slice(0, 12);
  }, [spotlights]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return heroesOrdered.filter((hero) => heroMatchesQuery(hero, q)).slice(0, 6);
  }, [query]);

  const totalMatches = useMemo(() => {
    const q = query.trim();
    if (!q) return 0;
    return heroesOrdered.filter((hero) => heroMatchesQuery(hero, q)).length;
  }, [query]);

  const latestSchedule = scheduleEntries.slice(0, 5);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q) navigate(`/heroes?q=${encodeURIComponent(q)}`);
  };

  const stats = [
    { to: '/heroes', value: heroes.length, label: t.home.statHeroes, sub: t.home.statHeroesSub },
    { to: '/equipment', value: equipmentItems.length, label: t.home.statGear, sub: t.home.statGearSub },
    { to: '/staffs', value: staffs.length, label: t.home.statStaffs, sub: t.home.statStaffsSub },
    { to: '/lab', value: bosses.length, label: t.home.statBosses, sub: t.home.statBossesSub },
  ];

  const shortcuts = [
    { to: '/heroes', icon: <IconSwords size={17} />, title: t.home.browseHeroesTitle, desc: t.home.browseHeroesDesc },
    { to: '/equipment', icon: <IconShield size={17} />, title: t.home.browseGearTitle, desc: t.home.browseGearDesc },
    { to: '/staffs', icon: <IconStaff size={17} />, title: t.home.browseStaffsTitle, desc: t.home.browseStaffsDesc },
    { to: '/schedule', icon: <IconCalendar size={17} />, title: t.home.browseScheduleTitle, desc: t.home.browseScheduleDesc },
    { to: '/lab', icon: <IconFlask size={17} />, title: t.home.browseLabTitle, desc: t.home.browseLabDesc },
    { to: '/tier-list', icon: <IconList size={17} />, title: t.home.browseTierTitle, desc: t.home.browseTierDesc },
  ];

  return (
    <div className="space-y-9">
      {/* Masthead */}
      <section className="grid gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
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

          {query.trim() && (
            <div className="panel mt-3 max-w-xl overflow-hidden" data-testid="home-search-results">
              <div className="flex items-center justify-between border-b border-borderwarm/60 px-3.5 py-2 text-[11.5px] font-semibold text-muted">
                <span>{t.home.searchResults}</span>
                <span>{totalMatches}</span>
              </div>
              {results.length === 0 ? (
                <p className="px-3.5 py-3 text-[13px] text-muted">{t.home.searchEmpty}</p>
              ) : (
                <ul className="divide-y divide-borderwarm/40">
                  {results.map((hero) => (
                    <li key={hero.id}>
                      <Link
                        to={`/heroes/${hero.slug}`}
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
                        <AttributeBadge attribute={hero.attribute} />
                        <IconArrowRight size={14} className="text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to={`/heroes?q=${encodeURIComponent(query.trim())}`}
                className="flex items-center justify-between border-t border-borderwarm/60 px-3.5 py-2 text-[12px] font-bold text-teal transition-colors hover:bg-tealwash/40"
              >
                {t.home.searchGo}
                <IconSearch size={13} />
              </Link>
            </div>
          )}
        </div>

        <div>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {spotlights.map((hero) => (
              <HeroCard key={hero.id} hero={hero} eager />
            ))}
          </div>
          <p className="mt-2.5 text-right text-[11.5px] text-muted">
            {t.home.latestSub}
          </p>
        </div>
      </section>

      {/* Compact dataset counters */}
      <section
        aria-label={t.home.title}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-borderwarm/80 bg-borderwarm/50 sm:grid-cols-4"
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
            {t.home.latestCta}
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

      {/* Latest schedule + community */}
      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="panel p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-ink">{t.home.browseScheduleTitle}</h2>
              <p className="mt-0.5 text-[12.5px] text-muted">{t.home.browseScheduleDesc}</p>
            </div>
            <Link
              to="/schedule"
              className="inline-flex items-center gap-1 text-[12px] font-bold text-teal hover:text-tealdeep"
            >
              {t.home.viewAll}
              <IconArrowRight size={13} />
            </Link>
          </div>
          <ul className="divide-y divide-borderwarm/50">
            {latestSchedule.map((entry) => {
              const hero = entry.heroSlug ? heroesBySlug.get(entry.heroSlug) : undefined;
              return (
                <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
                  {hero?.image && (
                    <Link
                      to={`/heroes/${hero.slug}`}
                      className="h-[46px] w-[30px] shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]"
                      aria-label={hero.name}
                    >
                      <img
                        src={assetUrl(hero.image)}
                        alt={hero.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </Link>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-ink">
                      {hero ? (
                        <Link to={`/heroes/${hero.slug}`} className="transition-colors hover:text-teal">
                          {entry.name}
                        </Link>
                      ) : (
                        entry.name
                      )}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      {formatDate(entry.limitedStart)} → {formatDate(entry.limitedEnd)} · {entry.days ?? '—'} {t.schedule.days}
                    </p>
                  </div>
                  <AttributeBadge attribute={entry.attribute} />
                  <span
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                      entry.soulChest3StatusKey === 'upcoming'
                        ? 'border-amber/50 bg-amberwash text-[#8a5214]'
                        : 'border-teal/45 bg-tealwash text-tealdeep',
                    )}
                  >
                    {scheduleStatusLabel(entry, lang)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="panel p-4 sm:p-5">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">{t.home.communityTitle}</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">{t.home.communitySub}</p>
          <ul className="mt-3 space-y-2">
            {communityLinks.map((link) => (
              <li key={link.key}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2.5 rounded-lg border border-borderwarm/70 bg-paper/70 px-3 py-2.5 transition-colors hover:border-teal/55 hover:bg-tealwash/30"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-borderwarm bg-cream/70 text-inksoft transition-colors group-hover:bg-tealwash group-hover:text-tealdeep">
                    <CommunityIcon name={link.key} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-ink">{link.label}</span>
                    <span className="block truncate text-[11.5px] text-muted">{link.handle}</span>
                  </span>
                  <IconArrowRight size={14} className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-teal" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
            {t.common.gameStandard} ·{' '}
            {interpolate(t.footer.dataNote, {
              heroes: heroes.length,
              gear: equipmentItems.length,
              staffs: staffs.length,
              schedule: scheduleEntries.length,
            })}
          </p>
        </div>
      </section>
    </div>
  );
}
