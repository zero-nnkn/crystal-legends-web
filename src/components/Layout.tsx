import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import { communityLinks, equipmentItems, heroesFile, scheduleEntries, staffs } from '../lib/data';
import { cx, formatDate } from '../lib/utils';
import {
  IconArrowRight,
  IconCalendar,
  IconChat,
  IconFacebook,
  IconFlask,
  IconHome,
  IconList,
  IconMenu,
  IconShield,
  IconStaff,
  IconSwords,
  IconX,
  IconYoutube,
} from './Icons';

const SIDEBAR_STORAGE_KEY = 'crystal-legends-global:sidebar-collapsed';

type NavItem = {
  to: string;
  key: 'home' | 'heroes' | 'mythicGear' | 'divineStaffs' | 'schedule' | 'tierList' | 'lab';
  icon: (props: { size?: number }) => ReactNode;
  end?: boolean;
};

type NavGroup = {
  labelKey: 'groupLookup' | 'groupMeta' | 'groupTools';
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'groupLookup',
    items: [
      { to: '/', key: 'home', icon: IconHome, end: true },
      { to: '/heroes', key: 'heroes', icon: IconSwords },
      { to: '/equipment', key: 'mythicGear', icon: IconShield },
      { to: '/staffs', key: 'divineStaffs', icon: IconStaff },
    ],
  },
  {
    labelKey: 'groupMeta',
    items: [
      { to: '/schedule', key: 'schedule', icon: IconCalendar },
      { to: '/tier-list', key: 'tierList', icon: IconList },
    ],
  },
  {
    labelKey: 'groupTools',
    items: [{ to: '/lab', key: 'lab', icon: IconFlask }],
  },
];

function readCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const syncedDate = formatDate(heroesFile.meta.syncedAt.slice(0, 10));

  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="block px-5 pb-4 pt-5" aria-label={`${t.brand} — ${t.brandSub}`}>
        <span className="block text-[18px] font-extrabold leading-tight tracking-tight text-ink">{t.brand}</span>
        <span className="mt-0.5 block text-[12px] font-medium text-muted">{t.brandSub}</span>
      </Link>

      <div className="mx-4 mb-4 flex items-center justify-between gap-2 rounded-lg border border-borderwarm bg-ivory/75 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10.5px] leading-tight text-muted">{t.patch.current}</p>
          <p className="truncate text-[13px] font-bold leading-snug text-ink">{t.patch.dome}</p>
        </div>
        <span className="rounded-md bg-amber px-1.5 py-0.5 text-[10.5px] font-extrabold leading-tight text-[#2b1a0e]">
          {t.patch.o2}
        </span>
      </div>

      <nav aria-label={t.nav.groupLookup} className="scroll-slim flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.labelKey}>
            <p className="px-3 pb-1.5 text-[11.5px] font-semibold text-muted">{t.nav[group.labelKey]}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors',
                        isActive
                          ? 'bg-ivory font-bold text-ink shadow-[inset_3px_0_0_#D48622]'
                          : 'font-medium text-inksoft hover:bg-ivory/70 hover:text-ink',
                      )
                    }
                  >
                    <Icon size={16} />
                    {t.nav[item.key]}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-borderwarm/70 px-5 py-4 text-[11px] leading-relaxed text-muted">
        <p>{t.footer.standardNote}</p>
        <p className="mt-1">
          {t.common.updated}: {syncedDate}
        </p>
      </div>
    </div>
  );
}

function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.common.language} className="flex items-center gap-1.5 text-[12.5px]">
      {(
        [
          ['vi', t.common.vi],
          ['en', t.common.en],
        ] as const
      ).map(([code, label], index) => {
        const active = lang === code;
        return (
          <span key={code} className="inline-flex items-center gap-1.5">
            {index > 0 && (
              <span className="text-borderwarm" aria-hidden="true">
                /
              </span>
            )}
            <button
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={active}
              className={cx(
                'border-b-2 pb-0.5 transition-colors',
                active
                  ? 'border-amber font-bold text-ink'
                  : 'border-transparent font-medium text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          </span>
        );
      })}
    </div>
  );
}

function Footer() {
  const { t } = useI18n();
  const syncedDate = formatDate(heroesFile.meta.syncedAt.slice(0, 10));
  const dataNote = interpolate(t.footer.dataNote, {
    heroes: heroesFile.heroes.length,
    gear: equipmentItems.length,
    staffs: staffs.length,
    schedule: scheduleEntries.length,
  });
  const communityIcons: Record<string, ReactNode> = {
    youtube: <IconYoutube size={15} />,
    zalo: <IconChat size={15} />,
    facebook: <IconFacebook size={15} />,
  };

  return (
    <footer className="mt-12 border-t border-borderwarm/70 bg-creamlight/70">
      <div className="mx-auto grid max-w-[1560px] gap-7 px-4 py-8 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div>
          <p className="text-[15px] font-extrabold tracking-tight text-ink">{t.brand}</p>
          <p className="text-[12px] font-medium text-muted">{t.brandSub}</p>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">{t.footer.tagline}</p>
          <p className="mt-2 max-w-md text-[12px] leading-relaxed text-muted">{dataNote}</p>
        </div>
        <div>
          <p className="mb-2.5 text-[12px] font-bold text-ink">{t.footer.navigate}</p>
          <ul className="space-y-1.5 text-[13px]">
            {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-inksoft transition-colors hover:text-teal">
                  {t.nav[item.key]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2.5 text-[12px] font-bold text-ink">{t.footer.community}</p>
          <ul className="space-y-2 text-[13px]">
            {communityLinks.map((link) => (
              <li key={link.key}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-inksoft transition-colors hover:text-teal"
                >
                  {communityIcons[link.key]}
                  <span>{link.label}</span>
                  <span className="text-[11.5px] text-muted">{link.handle}</span>
                  <IconArrowRight size={12} className="text-muted" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] text-muted">
            {t.common.source} · {t.common.updated}: {syncedDate}
          </p>
        </div>
      </div>
      <div className="border-t border-borderwarm/50">
        <div className="mx-auto flex max-w-[1560px] flex-col gap-1.5 px-4 py-4 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>{t.footer.rights}</span>
          <span>{t.footer.disclaimer}</span>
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
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage access errors
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ivory"
      >
        {t.nav.home}
      </a>
      <ScrollToTop />

      {!collapsed && (
        <aside
          aria-label={t.brand}
          className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-borderwarm bg-cream lg:flex lg:flex-col"
        >
          <SidebarBody />
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-12 items-center gap-2 border-b border-borderwarm/70 bg-creamlight/90 px-3 backdrop-blur sm:px-5">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
            aria-expanded={!collapsed}
            title={collapsed ? t.nav.expand : t.nav.collapse}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-[17px] font-semibold leading-none text-inksoft transition-colors hover:bg-ivory hover:text-ink lg:inline-flex"
          >
            {collapsed ? '→' : '←'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={t.nav.menu}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-inksoft transition-colors hover:bg-ivory hover:text-ink lg:hidden"
          >
            <IconMenu size={19} />
          </button>
          <Link to="/" className="text-[13.5px] font-extrabold tracking-tight text-ink lg:hidden">
            {t.brand}
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <LanguageToggle />
            <Link
              to="/lab"
              className="btn btn-ink h-8 px-2.5 text-[12px] sm:px-3 sm:text-xs"
              aria-current={location.pathname.startsWith('/lab') ? 'page' : undefined}
            >
              {t.nav.labCta}
            </Link>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1560px] flex-1 px-4 pb-10 pt-5 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <Footer />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t.brand}
            className="absolute inset-y-0 left-0 flex w-[276px] max-w-[86vw] flex-col border-r border-borderwarm bg-cream shadow-[0_24px_60px_-20px_rgba(21,13,7,0.7)]"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={t.nav.close}
              title={t.nav.close}
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-inksoft transition-colors hover:bg-ivory hover:text-ink"
            >
              <IconX size={18} />
            </button>
            <SidebarBody onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
    </div>
  );
}
