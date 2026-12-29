import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import { guideCategories, guides } from '../lib/data';
import type { Guide, GuideBlock, GuideCategoryId } from '../lib/types';
import { cx, normalizeText } from '../lib/utils';
import { Breadcrumbs, EmptyState, PageHeader, SearchInput } from '../components/ui';
import { GuideCategoryPill } from '../components/GuidePill';
import { IconArrowRight, IconBook, IconSearch } from '../components/Icons';

function localizedPair(vi: string, en: string): string {
  return `${vi} ${en}`;
}

function blockSearchText(block: GuideBlock): string {
  switch (block.kind) {
    case 'paragraph':
      return localizedPair(block.text.vi, block.text.en);
    case 'bullets':
    case 'numbered':
      return block.items.map((item) => localizedPair(item.vi, item.en)).join(' ');
    case 'table':
      return [
        ...block.headers.map((cell) => localizedPair(cell.vi, cell.en)),
        ...block.rows.flatMap((row) => row.map((cell) => localizedPair(cell.vi, cell.en))),
      ].join(' ');
    case 'callout':
      return [
        block.title ? localizedPair(block.title.vi, block.title.en) : '',
        localizedPair(block.text.vi, block.text.en),
      ].join(' ');
    case 'cards':
    case 'steps':
      return block.items
        .map((item) => `${localizedPair(item.title.vi, item.title.en)} ${localizedPair(item.text.vi, item.text.en)}`)
        .join(' ');
    case 'hero-chips':
      return [
        block.label ? localizedPair(block.label.vi, block.label.en) : '',
        block.items.map((item) => `${item.name} ${item.slug}`).join(' '),
      ].join(' ');
    case 'boss-roster':
      return 'eternal dream boss roster';
  }
}

function guideSearchText(guide: Guide): string {
  const fields = [
    guide.slug,
    guide.category,
    guide.title.vi,
    guide.title.en,
    guide.summary.vi,
    guide.summary.en,
    ...guide.sections.flatMap((section) => [
      section.heading.vi,
      section.heading.en,
      ...section.blocks.map(blockSearchText),
    ]),
  ];
  return normalizeText(fields.join(' '));
}

export function GuidesPage() {
  const { t, lang } = useI18n();
  const [category, setCategory] = useState<GuideCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');

  const searchIndex = useMemo(
    () => new Map(guides.map((guide) => [guide.slug, guideSearchText(guide)])),
    [],
  );

  const normalizedQuery = normalizeText(query);

  const filtered = useMemo(
    () =>
      guides.filter((guide) => {
        if (category !== 'all' && guide.category !== category) return false;
        if (normalizedQuery && !searchIndex.get(guide.slug)?.includes(normalizedQuery)) return false;
        return true;
      }),
    [category, normalizedQuery, searchIndex],
  );

  const shortLabels: Record<GuideCategoryId, string> = {
    newbie: t.guides.tabNewbie,
    modes: t.guides.tabModes,
    achievements: t.guides.tabAchievements,
    progression: t.guides.tabProgression,
  };
  const filterTabs: Array<{ id: GuideCategoryId | 'all'; label: string }> = [
    { id: 'all', label: t.guides.all },
    ...guideCategories.map((item) => ({ id: item.id, label: shortLabels[item.id] })),
  ];

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.guides.breadcrumb }]}
      />

      <PageHeader
        title={t.guides.title}
        meta={interpolate(t.guides.meta, {
          count: filtered.length,
          categories: guideCategories.length,
        })}
        description={t.guides.subtitle}
      />

      <div className="flex flex-col gap-3 pb-1 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label={t.guides.filterLabel}
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterTabs.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                aria-pressed={active}
                data-testid={`guide-filter-${tab.id}`}
                className={cx('chip', active && 'chip-active')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={t.guides.searchPlaceholder}
          ariaLabel={t.guides.searchLabel}
          testId="guides-search"
          className="w-full lg:w-72"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconSearch size={22} />}
          title={t.guides.empty}
          hint={t.guides.emptyHint}
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
              className="btn btn-ink"
            >
              {t.guides.all}
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2" data-testid="guides-grid">
          {filtered.map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              data-testid="guide-card"
              data-guide-slug={guide.slug}
              data-guide-category={guide.category}
              className="panel group flex min-w-0 flex-col gap-2.5 p-4 transition-colors hover:border-teal/55 hover:bg-paper"
            >
              <span className="flex items-center justify-between gap-2">
                <GuideCategoryPill category={guide.category} />
                <span className="shrink-0 rounded-md border border-borderwarm/80 bg-cream/55 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-muted">
                  {interpolate(t.guides.sectionCount, { count: guide.sections.length })}
                </span>
              </span>
              <span className="text-[16.5px] font-extrabold leading-snug tracking-tight text-ink group-hover:text-tealdeep">
                {guide.title[lang]}
              </span>
              <span className="line-clamp-2 text-[13px] leading-relaxed text-muted">
                {guide.summary[lang]}
              </span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-[12px] font-bold text-teal">
                {t.guides.openGuide}
                <IconArrowRight
                  size={13}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>
      )}

      <p className="flex items-center gap-1.5 pt-2 text-[11.5px] leading-relaxed text-muted">
        <IconBook size={13} className="shrink-0 text-amber" />
        {t.guides.sourceNote}
      </p>
    </div>
  );
}
