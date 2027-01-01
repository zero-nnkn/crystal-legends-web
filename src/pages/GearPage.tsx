import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  equipmentDisplayName,
  equipmentNodeText,
  equipmentOrdered,
  equipmentSearchMatch,
  equipmentSecondaryName,
  equipmentSectionTitle,
  equipmentSummary,
  localizedStatus,
} from '../lib/data';
import { isAsciiAlias } from '../lib/search';
import type { EquipmentItem } from '../lib/types';
import { cx } from '../lib/utils';
import { Breadcrumbs, DetailNodes, EmptyState, PageHeader, Pill } from '../components/ui';
import { GearFilterBar } from '../components/Filters';
import { GearArtwork } from '../components/GearArtwork';
import { IconChevronDown, IconShield } from '../components/Icons';

type CategoryFilter = 'all' | 'unique' | 'common';

function EquipmentCard({
  item,
  expanded,
  aliasHint,
  onToggle,
}: {
  item: EquipmentItem;
  expanded: boolean;
  aliasHint?: string;
  onToggle: () => void;
}) {
  const { t, lang } = useI18n();
  const name = equipmentDisplayName(item, lang);
  const secondaryName = equipmentSecondaryName(item, lang);
  const visibleAliasHint =
    aliasHint && aliasHint !== secondaryName && (lang === 'vi' || isAsciiAlias(aliasHint))
      ? aliasHint
      : undefined;
  const summary = equipmentSummary(item, lang);
  const statsSection =
    item.sections.find((section) => /thuộc tính cơ bản|basic stats/i.test(`${section.title} ${section.titleEn}`)) ??
    item.sections[0];
  const previewItems = statsSection ? statsSection.items.slice(0, 5) : [];

  return (
    <article
      id={`item-${item.slug}`}
      data-item={item.slug}
      data-category={item.category}
      className="panel scroll-mt-24 flex flex-col overflow-hidden"
    >
      <GearArtwork
        image={item.image}
        name={name}
        alt={interpolate(t.equipment.altPrefix, { name })}
        category={item.category}
        className="border-b border-borderwarm/70"
      >
        {item.status && (
          <span className="absolute right-2.5 top-2.5 z-10 rounded-md bg-[#2a1a0e]/85 px-1.5 py-0.5 text-[10.5px] font-bold text-amber backdrop-blur">
            {localizedStatus(item.status, lang)}
          </span>
        )}
      </GearArtwork>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-[17px] font-extrabold leading-snug tracking-tight text-ink">{name}</h2>
        {secondaryName && (
          <p
            data-testid="gear-english-name"
            className="mt-0.5 text-[11px] font-medium italic leading-snug text-muted"
          >
            {secondaryName}
          </p>
        )}
        {visibleAliasHint && (
          <p
            data-testid="gear-alias-hint"
            className="mt-0.5 text-[11px] font-medium italic leading-snug text-muted"
          >
            {t.home.searchAliasHint}:{' '}
            <span className="font-semibold text-inksoft">{aliasHint}</span>
          </p>
        )}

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

  const filtered = useMemo(() => {
    const trimmedQuery = deferredQuery.trim();
    return equipmentOrdered
      .map((item) => ({ item, match: equipmentSearchMatch(item, trimmedQuery) }))
      .filter(({ item, match }) => {
        if (category !== 'all' && item.category !== category) return false;
        if (trimmedQuery && !match.matched) return false;
        return true;
      });
  }, [category, deferredQuery]);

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
          <GearFilterBar
            query={query}
            onQueryChange={setQuery}
            category={category}
            onCategoryChange={setCategory}
            onReset={resetFilters}
            testId="gear-filter-bar"
          />
          <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">{t.equipment.cutoffChip}</Pill>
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
          {filtered.map(({ item, match }) => (
            <EquipmentCard
              key={item.id}
              item={item}
              expanded={expanded.has(item.slug)}
              aliasHint={
                match.viaAlias && match.matchedAlias && isAsciiAlias(match.matchedAlias)
                  ? match.matchedAlias
                  : undefined
              }
              onToggle={() => toggle(item.slug)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
