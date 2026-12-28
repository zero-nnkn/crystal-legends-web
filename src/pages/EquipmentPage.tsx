import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import {
  equipmentDisplayName,
  equipmentItems,
  equipmentSecondaryName,
  localizedStatus,
  matchesSearch,
  staffDisplayName,
  staffs,
} from '../lib/data';
import type { DetailSection, EquipmentItem, Staff } from '../lib/types';
import { cx } from '../lib/utils';
import { DetailNodes, PageHero, Pill, SearchInput } from '../components/ui';
import {
  IconArrowRight,
  IconChevronDown,
  IconInfo,
  IconShield,
  IconStaff,
  IconX,
} from '../components/Icons';

function sectionsToSearchText(sections: DetailSection[]): string {
  return sections
    .map((section) => [section.title, ...section.items.map((item) => item.text)].join(' '))
    .join(' ');
}

function StatusPill({ status }: { status: string }) {
  const { lang, t } = useI18n();
  if (!status) return null;
  const label = localizedStatus(status, lang);
  const isPending = /chưa|not started|đang|progress/i.test(status);
  return (
    <Pill
      className={cx(
        isPending
          ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
          : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
      )}
    >
      {label || t.equipment.notStarted}
    </Pill>
  );
}

function EquipmentCard({
  item,
  expanded,
  onToggle,
}: {
  item: EquipmentItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t, lang } = useI18n();
  const name = equipmentDisplayName(item, lang);
  const secondary = equipmentSecondaryName(item, lang);
  const statsSection = item.sections.find((section) => /thuộc tính cơ bản|basic stats/i.test(section.title)) ?? item.sections[0];
  const previewItems = statsSection ? statsSection.items.slice(0, 6) : [];

  return (
    <article className="panel flex flex-col overflow-hidden p-4 transition hover:border-white/20">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cx(
                'inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                item.tier === 1
                  ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                  : 'border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-200',
              )}
            >
              {interpolate(t.equipment.tierLabel, { tier: item.tier })}
            </span>
            <StatusPill status={item.status} />
          </div>
          <h3 className="mt-2 text-base font-extrabold leading-snug tracking-tight text-white">{name}</h3>
          {secondary && <p className="mt-0.5 text-xs text-slate-400">{secondary}</p>}
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/[0.07] text-amber-200">
          <IconShield size={19} />
        </span>
      </div>

      {!expanded && previewItems.length > 0 && (
        <ul className="mt-3 space-y-1">
          {previewItems.map((node, index) => (
            <li key={index} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amber-300/70" aria-hidden="true" />
              <span>{node.text}</span>
            </li>
          ))}
        </ul>
      )}

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-white/[0.07] pt-4">
          {item.sections.map((section, index) => (
            <div key={`${section.title}-${index}`}>
              {section.title && (
                <h4 className="mb-1.5 text-[13px] font-bold text-amber-100/90">{section.title}</h4>
              )}
              {section.items.length > 0 && <DetailNodes nodes={section.items} />}
            </div>
          ))}
          {item.sections.length === 0 && <p className="text-xs text-slate-500">{t.hero.statsPending}</p>}
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-amber-300/40 hover:bg-amber-400/10 hover:text-amber-100"
      >
        {expanded ? t.equipment.hideDetails : t.equipment.viewDetails}
        <IconChevronDown size={15} className={cx('transition', expanded && 'rotate-180')} />
      </button>
    </article>
  );
}

function StaffCard({
  staff,
  expanded,
  onToggle,
}: {
  staff: Staff;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  const name = staffDisplayName(staff);
  const allItems = staff.sections.flatMap((section) => section.items);
  const rootItems = allItems.filter((item) => item.depth === 0);
  const preview = rootItems.slice(0, 3);

  return (
    <article
      id={`staff-${staff.slug}`}
      className="panel flex scroll-mt-24 flex-col overflow-hidden p-4 transition hover:border-white/20 target:border-amber-400/60"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
              {t.common.staffs}
            </span>
            <StatusPill status={staff.status} />
          </div>
          <h3 className="mt-2 text-base font-extrabold leading-snug tracking-tight text-white">{name}</h3>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/[0.07] text-amber-200">
          <IconStaff size={19} />
        </span>
      </div>

      {!expanded && preview.length > 0 && (
        <ul className="mt-3 space-y-1">
          {preview.map((node, index) => (
            <li
              key={index}
              className="flex items-start gap-2 text-xs leading-relaxed text-slate-300 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden"
            >
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-fuchsia-300/70" aria-hidden="true" />
              <span className="min-w-0">{node.text}</span>
            </li>
          ))}
        </ul>
      )}

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-white/[0.07] pt-4">
          {staff.sections.map((section, index) => (
            <div key={index}>
              {section.title && <h4 className="mb-1.5 text-[13px] font-bold text-amber-100/90">{section.title}</h4>}
              <DetailNodes nodes={section.items} />
            </div>
          ))}
          {staff.sections.length === 0 && <p className="text-xs text-slate-500">{t.hero.statsPending}</p>}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="inline-flex flex-1 items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-amber-300/40 hover:bg-amber-400/10 hover:text-amber-100"
        >
          {expanded ? t.equipment.hideDetails : t.equipment.viewDetails}
          <IconChevronDown size={15} className={cx('transition', expanded && 'rotate-180')} />
        </button>
        {staff.heroSlug && (
          <Link
            to={`/heroes/${staff.heroSlug}`}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-300/40 hover:bg-cyan-400/10 hover:text-cyan-100"
          >
            {t.equipment.heroLink}
            <IconArrowRight size={14} />
          </Link>
        )}
      </div>
    </article>
  );
}

export function EquipmentPage() {
  const { t, lang } = useI18n();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#staff-')) return new Set([`staff:${hash.slice('#staff-'.length)}`]);
    return new Set<string>();
  });

  // Deep link from hero detail: /equipment#staff-<slug> -> expand + scroll.
  useEffect(() => {
    const hash = location.hash;
    if (hash.startsWith('#staff-')) {
      const slug = hash.slice('#staff-'.length);
      setExpanded((prev) => {
        const next = new Set(prev);
        next.add(`staff:${slug}`);
        return next;
      });
      const timer = window.setTimeout(() => {
        document.getElementById(`staff-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => window.clearTimeout(timer);
    }
    if (hash === '#staffs') {
      const timer = window.setTimeout(() => {
        document.getElementById('staffs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [location.hash]);

  const filteredEquipment = useMemo(() => {
    return equipmentItems.filter((item) =>
      matchesSearch(
        [
          item.name,
          item.nameEn,
          item.slug,
          item.status,
          ...item.sections.map((s) => s.title),
          sectionsToSearchText(item.sections),
        ],
        deferredQuery,
      ),
    );
  }, [deferredQuery]);

  const filteredStaffs = useMemo(() => {
    return staffs.filter((staff) =>
      matchesSearch([staff.name, staff.nameEn, staff.slug, staff.status, sectionsToSearchText(staff.sections)], deferredQuery),
    );
  }, [deferredQuery]);

  const tier1 = filteredEquipment.filter((item) => item.tier === 1);
  const tier2 = filteredEquipment.filter((item) => item.tier === 2);
  const nothingFound = filteredEquipment.length === 0 && filteredStaffs.length === 0;
  const isFiltering = deferredQuery.trim().length > 0;

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allEquipmentExpanded =
    filteredEquipment.length > 0 &&
    filteredEquipment.every((item) => expanded.has(`equip:${item.id}`));

  const toggleAll = () => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (allEquipmentExpanded) {
        for (const item of filteredEquipment) next.delete(`equip:${item.id}`);
      } else {
        for (const item of filteredEquipment) next.add(`equip:${item.id}`);
      }
      return next;
    });
  };

  const tiers = [
    {
      tier: 1 as const,
      title: t.equipment.tier1Title,
      desc: t.equipment.tier1Desc,
      items: tier1,
    },
    {
      tier: 2 as const,
      title: t.equipment.tier2Title,
      desc: t.equipment.tier2Desc,
      items: tier2,
    },
  ];

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={t.common.o2Long}
        title={t.equipment.title}
        subtitle={t.equipment.subtitle}
        icon={<IconShield size={15} />}
      />

      <section className="panel p-4 sm:p-5">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={t.equipment.searchPlaceholder}
          ariaLabel={t.equipment.searchPlaceholder}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
          <p aria-live="polite">
            {interpolate(t.equipment.results, { equip: filteredEquipment.length, staff: filteredStaffs.length })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a href="#mythic-equipment" className="chip text-xs">
              <IconShield size={13} />
              {t.home.statEquipment}
            </a>
            <a href="#staffs" className="chip text-xs">
              <IconStaff size={13} />
              {t.common.staffs}
            </a>
            {query && (
              <button type="button" onClick={() => setQuery('')} className="chip text-xs">
                <IconX size={13} />
                {t.heroes.reset}
              </button>
            )}
          </div>
        </div>
        {lang === 'en' && (
          <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-400">
            <IconInfo size={14} className="mt-0.5 shrink-0" />
            {t.common.sourceLanguageNote}
          </p>
        )}
      </section>

      {nothingFound ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
            <IconShield size={26} />
          </div>
          <h2 className="text-lg font-bold text-white">{t.equipment.empty}</h2>
          <p className="mt-1.5 text-sm text-slate-400">{t.equipment.emptyHint}</p>
          {isFiltering && (
            <button type="button" onClick={() => setQuery('')} className="btn-primary btn mt-5">
              {t.heroes.reset}
            </button>
          )}
        </div>
      ) : (
        <>
          <section id="mythic-equipment" className="scroll-mt-24 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label-caps mb-1 text-amber-300/80">{t.home.statEquipment}</p>
                <h2 className="text-2xl font-extrabold tracking-tight text-white">{t.equipment.mythicTitle}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill>
                  {interpolate(t.equipment.equipmentCount, { count: filteredEquipment.length })}
                </Pill>
                <button
                  type="button"
                  onClick={toggleAll}
                  disabled={filteredEquipment.length === 0}
                  className="chip text-xs disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {allEquipmentExpanded ? t.equipment.collapseAll : t.equipment.viewAll}
                </button>
              </div>
            </div>

            {tiers.map((tierGroup) => (
              <div key={tierGroup.tier}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
                      <span
                        className={cx(
                          'inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold',
                          tierGroup.tier === 1
                            ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                            : 'bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white',
                        )}
                      >
                        T{tierGroup.tier}
                      </span>
                      {tierGroup.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">{tierGroup.desc}</p>
                  </div>
                  <Pill>
                    {interpolate(t.equipment.equipmentCount, { count: tierGroup.items.length })}
                  </Pill>
                </div>
                {tierGroup.items.length === 0 ? (
                  <div className="panel-soft px-4 py-6 text-center text-sm text-slate-500">
                    {t.equipment.empty}
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {tierGroup.items.map((item) => {
                      const key = `equip:${item.id}`;
                      return (
                        <EquipmentCard
                          key={item.id}
                          item={item}
                          expanded={expanded.has(key)}
                          onToggle={() => toggle(key)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </section>

          <section id="staffs" className="scroll-mt-24">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200">
                  <IconStaff size={22} />
                </span>
                <div>
                  <p className="label-caps mb-1 text-fuchsia-300/80">{t.equipment.staffsTitle}</p>
                  <h2 className="text-2xl font-extrabold tracking-tight text-white">{t.equipment.staffsTitle}</h2>
                  <p className="mt-1 text-sm text-slate-400">{t.equipment.staffsDesc}</p>
                </div>
              </div>
              <Pill>{interpolate(t.equipment.staffCount, { count: filteredStaffs.length })}</Pill>
            </div>

            {filteredStaffs.length === 0 ? (
              <div className="panel-soft px-4 py-6 text-center text-sm text-slate-500">{t.equipment.empty}</div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {filteredStaffs.map((staff) => {
                  const key = `staff:${staff.slug}`;
                  return (
                    <StaffCard
                      key={staff.id}
                      staff={staff}
                      expanded={expanded.has(key)}
                      onToggle={() => toggle(key)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
