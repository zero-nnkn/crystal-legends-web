import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { useTheme, type ThemeMode } from '../lib/theme';
import { cx } from '../lib/utils';
import {
  IconBook,
  IconCalculator,
  IconCalendar,
  IconChevronDown,
  IconClock,
  IconCheck,
  IconHome,
  IconMenu,
  IconMoon,
  IconPodium,
  IconShield,
  IconSun,
  IconSwords,
  IconTicket,
  IconX,
} from './Icons';

const SIDEBAR_STORAGE_KEY = 'crystal-legends-global:sidebar-collapsed';

type NavItem = {
  to: string;
  key:
    | 'home'
    | 'heroes'
    | 'gear'
    | 'releases'
    | 'forecast'
    | 'tierHeroes'
    | 'tierGear'
    | 'guides'
    | 'codes'
    | 'tools';
  icon: (props: { size?: number }) => ReactNode;
  end?: boolean;
  titleKey?: 'tierHeroesLong' | 'tierGearLong';
};

type NavGroup = {
  labelKey: 'groupDatabase' | 'groupTimeline' | 'groupTierLists' | 'groupGuides';
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'groupDatabase',
    items: [
      { to: '/heroes', key: 'heroes', icon: IconSwords },
      { to: '/gear', key: 'gear', icon: IconShield },
    ],
  },
  {
    labelKey: 'groupTimeline',
    items: [
      { to: '/releases', key: 'releases', icon: IconCalendar },
      { to: '/forecast', key: 'forecast', icon: IconClock },
    ],
  },
  {
    labelKey: 'groupTierLists',
    items: [
      {
        to: '/tier-list/heroes',
        key: 'tierHeroes',
        icon: IconPodium,
        titleKey: 'tierHeroesLong',
      },
      {
        to: '/tier-list/gear',
        key: 'tierGear',
        icon: IconPodium,
        titleKey: 'tierGearLong',
      },
    ],
  },
  {
    labelKey: 'groupGuides',
    items: [
      { to: '/guides', key: 'guides', icon: IconBook },
      { to: '/codes', key: 'codes', icon: IconTicket },
      { to: '/tools', key: 'tools', icon: IconCalculator },
    ],
  },
];

const HOME_NAV_ITEM: NavItem = { to: '/', key: 'home', icon: IconHome, end: true };

function readCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function SidebarNavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { t } = useI18n();
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={item.titleKey ? t.nav[item.titleKey] : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors',
          isActive
            ? 'bg-soft font-bold text-ink shadow-[inset_3px_0_0_#D48622] dark:shadow-[inset_3px_0_0_#E5A93C]'
            : 'font-medium text-inksoft hover:bg-soft/70 hover:text-ink',
        )
      }
    >
      <Icon size={16} />
      {t.nav[item.key]}
    </NavLink>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();

  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="block px-5 pb-4 pt-5" aria-label={`${t.brand} — ${t.brandSub}`}>
        <span className="block text-[18px] font-extrabold leading-tight tracking-tight text-ink">{t.brand}</span>
        <span className="mt-0.5 block text-[12px] font-medium text-muted">{t.brandSub}</span>
      </Link>

      <div className="mx-4 mb-4 flex items-center justify-between gap-2 rounded-lg border border-borderwarm bg-soft/75 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10.5px] leading-tight text-muted">{t.patch.current}</p>
          <p className="truncate text-[13px] font-bold leading-snug text-ink">{t.patch.dome}</p>
        </div>
        <span className="rounded-md bg-amber px-1.5 py-0.5 text-[10.5px] font-extrabold leading-tight text-[#2b1a0e]">
          {t.patch.o2}
        </span>
      </div>

      <nav aria-label={t.nav.groupDatabase} className="scroll-slim flex-1 overflow-y-auto px-3 pb-4">
        <div data-nav-home="true">
          <SidebarNavLink item={HOME_NAV_ITEM} onNavigate={onNavigate} />
        </div>
        <div className="mt-5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.labelKey} data-nav-group={group.labelKey}>
              <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                {t.nav[group.labelKey]}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <SidebarNavLink key={item.to} item={item} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}

function LanguageDropdown() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const options = [
    { code: 'vi' as const, label: t.common.vi },
    { code: 'en' as const, label: t.common.en },
  ];
  const currentLabel = options.find((option) => option.code === lang)?.label ?? t.common.vi;

  return (
    <div ref={wrapRef} className="relative" data-testid="language-dropdown">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.common.language}: ${currentLabel}`}
        data-testid="language-trigger"
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-borderwarm bg-paper/90 px-2.5 text-[12.5px] font-semibold text-ink shadow-[0_1px_2px_rgba(58,38,22,0.05)] transition-colors hover:border-amber/70 hover:bg-soft sm:px-3"
      >
        <span className="whitespace-nowrap">{currentLabel}</span>
        <IconChevronDown
          size={14}
          className={cx('text-muted transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t.common.language}
          data-testid="language-menu"
          className="absolute right-0 top-[calc(100%+0.4rem)] z-50 min-w-[158px] overflow-hidden rounded-xl border border-borderwarm bg-paper p-1 shadow-[0_18px_38px_-18px_rgba(58,38,22,0.55)] dark:shadow-[0_18px_38px_-18px_rgba(0,0,0,0.85)]"
        >
          {options.map((option) => {
            const active = option.code === lang;
            return (
              <li key={option.code} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    setLang(option.code);
                    setOpen(false);
                  }}
                  data-lang-option={option.code}
                  className={cx(
                    'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors',
                    active
                      ? 'bg-cream font-bold text-ink'
                      : 'font-medium text-inksoft hover:bg-cream/70 hover:text-ink',
                  )}
                >
                  <span>{option.label}</span>
                  {active && <IconCheck size={14} className="text-amber" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function IconMonitor({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icon="monitor"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

const THEME_MENU_ID = 'theme-menu';

function ThemeDropdown() {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const options: { mode: ThemeMode; label: string; Icon: (props: { size?: number; className?: string }) => ReactNode }[] = [
    { mode: 'system', label: t.common.themeSystem, Icon: IconMonitor },
    { mode: 'light', label: t.common.themeLight, Icon: IconSun },
    { mode: 'dark', label: t.common.themeDark, Icon: IconMoon },
  ];
  const current = options.find((option) => option.mode === theme) ?? options[0];
  const CurrentIcon = current.Icon;
  const currentLabel = `${t.common.theme}: ${current.label}`;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative" data-testid="theme-dropdown">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? THEME_MENU_ID : undefined}
        aria-label={currentLabel}
        title={currentLabel}
        data-testid="theme-toggle"
        data-theme={theme}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-borderwarm bg-paper/90 px-2 text-inksoft shadow-[0_1px_2px_rgba(58,38,22,0.05)] transition-colors hover:border-amber/70 hover:bg-soft hover:text-ink"
      >
        <CurrentIcon size={16} />
        <IconChevronDown
          size={13}
          className={cx('text-muted transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div
          id={THEME_MENU_ID}
          role="menu"
          aria-label={t.common.theme}
          data-testid="theme-menu"
          className="absolute right-0 top-[calc(100%+0.4rem)] z-50 w-[196px] max-w-[calc(100vw-1.5rem)] overflow-hidden bg-[#FFFDF9] dark:bg-[#17212B] border border-[#E5DCC9] dark:border-[#2A394A] shadow-xl rounded-xl p-1.5"
        >
          {options.map(({ mode, label, Icon }) => {
            const active = mode === theme;
            return (
              <button
                key={mode}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(mode);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                data-theme-option={mode}
                data-testid={`theme-option-${mode}`}
                className={cx(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                  active
                    ? 'bg-[#F4EAD2] font-bold text-ink dark:bg-[#22303F]'
                    : 'font-medium text-inksoft hover:bg-[#F4EAD2]/70 dark:hover:bg-[#22303F]/70 hover:text-ink',
                )}
              >
                <Icon size={16} className={active ? 'text-amber' : 'text-muted'} />
                <span className="flex-1 whitespace-nowrap">{label}</span>
                {active && (
                  <span aria-hidden="true" className="text-[13px] font-bold text-amber">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Footer() {
  const { t } = useI18n();

  return (
    <footer className="mt-12 border-t border-borderwarm/70 bg-creamlight/70">
      <div className="mx-auto grid max-w-[1560px] gap-7 px-4 py-8 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8">
        <div>
          <p className="text-[15px] font-extrabold tracking-tight text-ink">{t.brand}</p>
          <p className="text-[12px] font-medium text-muted">{t.brandSub}</p>
          <div className="mt-3 space-y-1">
            <p className="text-xs text-credit">
              {t.footer.creditPrefix}{' '}
              <span className="font-semibold text-creditstrong">🇻🇳 Zero</span>{' '}
              <span>(S135)</span> &amp;{' '}
              <span className="font-semibold text-creditstrong">Stitch Tee🇻🇳</span>{' '}
              <span>(S134)</span>
            </p>
            <p className="max-w-md text-[12.5px] leading-relaxed text-muted">
              {t.footer.communityNote}
            </p>
          </div>
        </div>
        <div>
          <p className="mb-2.5 text-[12px] font-bold text-ink">{t.footer.navigate}</p>
          <ul className="space-y-1.5 text-[13px]">
            {[HOME_NAV_ITEM, ...NAV_GROUPS.flatMap((group) => group.items)].map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-inksoft transition-colors hover:text-teal">
                  {t.nav[item.titleKey ?? item.key]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-borderwarm/50">
        <div className="mx-auto flex max-w-[1560px] flex-col gap-1.5 px-4 py-4 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>{t.footer.rights}</span>
        </div>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-solid focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-onsolid"
      >
        {t.nav.home}
      </a>
      <ScrollToTop />

      {!collapsed && (
        <aside
          aria-label={t.brand}
          className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-borderwarm bg-cream dark:bg-paper lg:flex lg:flex-col"
        >
          <SidebarBody />
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 flex h-12 items-center gap-2 border-b border-borderwarm/70 bg-creamlight/90 px-3 backdrop-blur sm:px-5">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
            aria-expanded={!collapsed}
            title={collapsed ? t.nav.expand : t.nav.collapse}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-[17px] font-semibold leading-none text-inksoft transition-colors hover:bg-soft hover:text-ink lg:inline-flex"
          >
            {collapsed ? '→' : '←'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={t.nav.menu}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-inksoft transition-colors hover:bg-soft hover:text-ink lg:hidden"
          >
            <IconMenu size={19} />
          </button>
          <Link to="/" className="text-[13.5px] font-extrabold tracking-tight text-ink lg:hidden">
            {t.brand}
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <LanguageDropdown />
            <ThemeDropdown />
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
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t.brand}
            className="absolute inset-y-0 left-0 flex w-[276px] max-w-[86vw] flex-col border-r border-borderwarm bg-cream shadow-[0_24px_60px_-20px_rgba(21,13,7,0.7)] dark:bg-paper dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={t.nav.close}
              title={t.nav.close}
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-inksoft transition-colors hover:bg-soft hover:text-ink"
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
