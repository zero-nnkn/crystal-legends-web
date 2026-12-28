import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { communityLinks, heroesFile } from '../lib/data';
import { cx } from '../lib/utils';
import {
  CrystalMark,
  IconCalendar,
  IconChat,
  IconFacebook,
  IconFlask,
  IconHome,
  IconMenu,
  IconShield,
  IconSwords,
  IconX,
  IconYoutube,
} from './Icons';

const NAV_ITEMS = [
  { to: '/', key: 'home', icon: IconHome, end: true },
  { to: '/heroes', key: 'heroes', icon: IconSwords, end: false },
  { to: '/equipment', key: 'equipment', icon: IconShield, end: false },
  { to: '/schedule', key: 'schedule', icon: IconCalendar, end: false },
  { to: '/lab', key: 'lab', icon: IconFlask, end: false },
] as const;

function CommunityIconLink({
  name,
  href,
  label,
  compact = false,
}: {
  name: (typeof communityLinks)[number]['key'];
  href: string;
  label: string;
  compact?: boolean;
}) {
  const color =
    name === 'youtube'
      ? 'hover:border-rose-400/60 hover:bg-rose-500/15 hover:text-rose-200'
      : name === 'zalo'
        ? 'hover:border-sky-400/60 hover:bg-sky-500/15 hover:text-sky-200'
        : 'hover:border-blue-400/60 hover:bg-blue-500/15 hover:text-blue-200';
  const Icon = name === 'youtube' ? IconYoutube : name === 'zalo' ? IconChat : IconFacebook;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition',
        compact ? 'h-9 w-9' : 'h-9 px-2.5 text-xs font-semibold',
        color,
      )}
    >
      <Icon size={17} />
      {!compact && <span>{label}</span>}
    </a>
  );
}

function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t.common.language}
      className="flex items-center rounded-xl border border-white/10 bg-slate-950/60 p-0.5"
    >
      {(['vi', 'en'] as const).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            className={cx(
              'rounded-[10px] px-2.5 py-1.5 text-[11px] font-extrabold tracking-wider transition',
              active
                ? 'bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 shadow-[0_6px_18px_-8px_rgba(34,211,238,0.8)]'
                : 'text-slate-400 hover:text-white',
            )}
          >
            {code === 'vi' ? 'VN' : 'EN'}
          </button>
        );
      })}
    </div>
  );
}

function Header() {
  const { t } = useI18n();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#050810]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5" aria-label={t.brand}>
          <CrystalMark size={34} className="transition duration-300 group-hover:rotate-[8deg] group-hover:scale-105" />
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-extrabold tracking-tight text-white">
              Crystal Legends <span className="text-gradient">Lab</span>
            </span>
            <span className="mt-1 hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-500 sm:block">
              Global · O2 Full Gear
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="mx-auto hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  'relative rounded-xl px-3.5 py-2 text-[13px] font-semibold transition',
                  isActive
                    ? 'bg-white/[0.07] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {t.nav[item.key]}
                  {isActive && (
                    <span
                      className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-fuchsia-400"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-1.5 xl:flex">
            {communityLinks.map((link) => (
              <CommunityIconLink key={link.key} name={link.key} href={link.href} label={link.label} compact />
            ))}
          </div>
          <LanguageToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? t.nav.close : t.nav.menu}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? <IconX size={19} /> : <IconMenu size={19} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/[0.07] bg-[#060a15]/95 px-4 pb-5 pt-3 backdrop-blur-xl lg:hidden">
          <nav aria-label="Mobile navigation" className="grid gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition',
                      isActive
                        ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-100'
                        : 'border-transparent bg-white/[0.02] text-slate-300 hover:bg-white/[0.05] hover:text-white',
                    )
                  }
                >
                  <Icon size={17} />
                  {t.nav[item.key]}
                </NavLink>
              );
            })}
          </nav>
          <div className="mt-4 border-t border-white/[0.07] pt-4">
            <p className="label-caps mb-2">{t.nav.community}</p>
            <div className="flex flex-wrap gap-2">
              {communityLinks.map((link) => (
                <CommunityIconLink key={link.key} name={link.key} href={link.href} label={link.label} />
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useI18n();
  const syncedDate = heroesFile.meta.syncedAt.slice(0, 10).split('-').reverse().join('/');

  return (
    <footer className="mt-20 border-t border-white/[0.07] bg-[#040711]/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <CrystalMark size={28} />
            <span className="text-sm font-extrabold tracking-tight text-white">
              Crystal Legends <span className="text-gradient">Lab</span>
            </span>
          </div>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-400">{t.footer.tagline}</p>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500">{t.footer.dataNote}</p>
          <p className="mt-2 text-[11px] text-slate-500">
            {t.common.synced}: {syncedDate} · {t.common.o2Long}
          </p>
        </div>
        <div>
          <p className="label-caps mb-3">{t.footer.community}</p>
          <ul className="space-y-2 text-sm">
            {communityLinks.map((link) => (
              <li key={link.key}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-slate-300 transition hover:text-cyan-200"
                >
                  {link.label}
                  <span className="text-xs text-slate-500">{link.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-caps mb-3">{t.footer.navigate}</p>
          <ul className="space-y-2 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-slate-300 transition hover:text-cyan-200">
                  {t.nav[item.key]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.05]">
        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>{t.footer.rights}</span>
          <span>{t.footer.standardNote}</span>
        </div>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function Layout() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-cyan-400 focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950"
      >
        {t.nav.home}
      </a>
      <ScrollToTop />
      <Header />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
