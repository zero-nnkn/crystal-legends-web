import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  equipmentByCategory,
  equipmentCategoryLabel,
  equipmentDisplayName,
  equipmentItems,
  equipmentMatchesQuery,
  equipmentNodeText,
  equipmentOrdered,
  equipmentSectionTitle,
  equipmentSummary,
  localizedStatus,
} from '../lib/data';
import type { EquipmentItem } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { Breadcrumbs, DetailNodes, EmptyState, PageHeader, Pill, SearchInput } from '../components/ui';
import { IconChevronDown, IconShield, IconX } from '../components/Icons';

type CategoryFilter = 'all' | 'unique' | 'common';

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
  const summary = equipmentSummary(item, lang);
  const statsSection =
    item.sections.find((section) => /thuộc tính cơ bản|basic stats/i.test(`${section.title} ${section.titleEn}`)) ??
    item.sections[0];
  const previewItems = statsSection ? statsSection.items.slice(0, 5) : [];
  const categoryLabel = equipmentCategoryLabel(item.category, lang);

  return (
    <article
      id={`item-${item.slug}`}
      data-item={item.slug}
      data-category={item.category}
      className="panel scroll-mt-24 flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[415/273] overflow-hidden border-b border-borderwarm/70 bg-[#2a1a0e]">
        <img
          src={assetUrl(item.image)}
          alt={interpolate(t.equipment.altPrefix, { name })}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <span
          className={cx(
            'absolute left-2.5 top-2.5 rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold backdrop-blur',
            item.category === 'unique'
              ? 'border-amber/60 bg-[#2a1a0e]/85 text-amber'
              : 'border-teal/60 bg-[#2a1a0e]/85 text-[#8fe0ec]',
          )}
        >
          {categoryLabel}
        </span>
        {item.status && (
          <span className="absolute right-2.5 top-2.5 rounded-md bg-[#2a1a0e]/85 px-1.5 py-0.5 text-[10.5px] font-bold text-amber backdrop-blur">
            {localizedStatus(item.status, lang)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-[17px] font-extrabold leading-snug tracking-tight text-ink">{name}</h2>

        {!expanded && previewItems.length > 0 && (
          <ul className="mt-3 space-y-1">
            {previewItems.map((node, index) => (
              <li key={index} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                <span>{equipmentNodeText(node, lang)}</span>
              </li>
            ))}
          </ul>
        )}

        {expanded && (
          <div className="mt-3 space-y-3.5 border-t border-borderwarm/60 pt-3">
            {summary && <p className="text-[12.5px] leading-relaxed text-muted">{summary}</p>}
            {item.sections.map((section, index) => (
              <div key={`${section.title}-${index}`}>
                {section.title && (
                  <h3 className="mb-1.5 text-[13px] font-bold text-ink">
                    {equipmentSectionTitle(section, lang)}
                  </h3>
                )}
                {section.items.length > 0 && (
                  <DetailNodes
                    nodes={section.items.map((node) => ({
                      kind: node.kind,
                      text: equipmentNodeText(node, lang),
                      depth: node.depth,
                    }))}
                  />
                )}
              </div>
            ))}
            {item.sections.length === 0 && <p className="text-xs text-muted">{t.hero.statsPending}</p>}
          </div>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="btn mt-4 w-full justify-between"
        >
          {expanded ? t.common.hideDetails : t.common.viewDetails}
          <IconChevronDown size={15} className={cx('transition-transform', expanded && 'rotate-180')} />
        </button>
      </div>
    </article>
  );
}

export function GearPage() {
  const { t } = useI18n();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const deferredQuery = useDeferredValue(query);
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#item-')) return new Set([hash.slice('#item-'.length)]);
    return new Set<string>();
  });

  useEffect(() => {
    const hash = location.hash;
    if (!hash.startsWith('#item-')) return undefined;
    const slug = hash.slice('#item-'.length);
    setExpanded((prev) => new Set(prev).add(slug));
    const timer = window.setTimeout(() => {
      document.getElementById(`item-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 70);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const filtered = useMemo(
    () =>
      equipmentOrdered.filter((item) => {
        if (category !== 'all' && item.category !== category) return false;
        if (deferredQuery.trim() && !equipmentMatchesQuery(item, deferredQuery)) return false;
        return true;
      }),
    [category, deferredQuery],
  );

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
  };

  const toggle = (slug: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const filters: Array<{ key: CategoryFilter; label: string; count: number }> = [
    { key: 'all', label: interpolate(t.equipment.filterAll, { count: equipmentItems.length }), count: equipmentItems.length },
    {
      key: 'unique',
      label: interpolate(t.equipment.filterUnique, { count: equipmentByCategory.unique.length }),
      count: equipmentByCategory.unique.length,
    },
    {
      key: 'common',
      label: interpolate(t.equipment.filterCommon, { count: equipmentByCategory.common.length }),
      count: equipmentByCategory.common.length,
    },
  ];

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.equipment.breadcrumb }]}
      />

      <PageHeader
        title={t.equipment.title}
        meta={interpolate(t.equipment.count, { count: filtered.length })}
        description={t.equipment.note}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t.equipment.searchPlaceholder}
            ariaLabel={t.equipment.searchPlaceholder}
            className="w-full sm:w-80"
          />
          <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">{t.equipment.cutoffChip}</Pill>
          {query && (
            <button type="button" onClick={() => setQuery('')} className="chip">
              <IconX size={13} />
              {t.common.reset}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.equipment.title}>
          {filters.map((filter) => {
            const active = category === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                data-filter={filter.key}
                onClick={() => setCategory(filter.key)}
                aria-pressed={active}
                className={cx('chip', active && 'chip-active')}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
        {category === 'unique' && (
          <p className="text-[12px] text-muted">{t.equipment.uniqueNote}</p>
        )}
        {category === 'common' && (
          <p className="text-[12px] text-muted">{t.equipment.commonNote}</p>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconShield size={24} />}
          title={t.equipment.empty}
          hint={t.equipment.emptyHint}
          action={
            <button type="button" onClick={resetFilters} className="btn btn-ink">
              {t.common.reset}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="gear-grid">
          {filtered.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              expanded={expanded.has(item.slug)}
              onToggle={() => toggle(item.slug)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
