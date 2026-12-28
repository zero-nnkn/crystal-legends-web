import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  equipmentDisplayName,
  equipmentOrdered,
  equipmentSecondaryName,
  localizedStatus,
  matchesSearch,
} from '../lib/data';
import type { DetailSection, EquipmentItem } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';
import { Breadcrumbs, DetailNodes, EmptyState, PageHeader, Pill, SearchInput } from '../components/ui';
import { IconChevronDown, IconInfo, IconShield, IconX } from '../components/Icons';

function sectionsToSearchText(sections: DetailSection[]): string {
  return sections
    .map((section) => [section.title, ...section.items.map((item) => item.text)].join(' '))
    .join(' ');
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
  const statsSection =
    item.sections.find((section) => /thuộc tính cơ bản|basic stats/i.test(section.title)) ?? item.sections[0];
  const previewItems = statsSection ? statsSection.items.slice(0, 5) : [];

  return (
    <article id={`item-${item.slug}`} data-item={item.slug} className="panel scroll-mt-24 flex flex-col overflow-hidden">
      <div className="relative aspect-[415/273] overflow-hidden border-b border-borderwarm/70 bg-[#2a1a0e]">
        <img
          src={assetUrl(item.image)}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <span className="absolute left-2.5 top-2.5 rounded-md border border-amber/60 bg-[#2a1a0e]/80 px-1.5 py-0.5 text-[10.5px] font-bold text-amber backdrop-blur">
          Tier {item.tier}
        </span>
        {item.status && (
          <span className="absolute right-2.5 top-2.5 rounded-md bg-[#2a1a0e]/80 px-1.5 py-0.5 text-[10.5px] font-bold text-amber backdrop-blur">
            {localizedStatus(item.status, lang)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-[17px] font-extrabold leading-snug tracking-tight text-ink">{name}</h2>
        {secondary && <p className="mt-0.5 text-[12.5px] text-muted">{secondary}</p>}

        {!expanded && previewItems.length > 0 && (
          <ul className="mt-3 space-y-1">
            {previewItems.map((node, index) => (
              <li key={index} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-inksoft">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                <span>{node.text}</span>
              </li>
            ))}
          </ul>
        )}

        {expanded && (
          <div className="mt-3 space-y-3.5 border-t border-borderwarm/60 pt-3">
            {item.sections.map((section, index) => (
              <div key={`${section.title}-${index}`}>
                {section.title && <h3 className="mb-1.5 text-[13px] font-bold text-ink">{section.title}</h3>}
                {section.items.length > 0 && <DetailNodes nodes={section.items} />}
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

export function EquipmentPage() {
  const { t, lang } = useI18n();
  const location = useLocation();
  const [query, setQuery] = useState('');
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
      equipmentOrdered.filter((item) =>
        matchesSearch(
          [
            item.name,
            item.nameEn,
            item.slug,
            item.status,
            ...item.sections.map((section) => section.title),
            sectionsToSearchText(item.sections),
          ],
          deferredQuery,
        ),
      ),
    [deferredQuery],
  );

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
        {lang === 'en' && (
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
            <IconInfo size={13} />
            {t.common.sourceLanguageNote}
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconShield size={24} />}
          title={t.equipment.empty}
          hint={t.equipment.emptyHint}
          action={
            <button type="button" onClick={() => setQuery('')} className="btn btn-ink">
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
