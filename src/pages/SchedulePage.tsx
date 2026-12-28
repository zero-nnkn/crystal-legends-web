import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  attributeLabel,
  heroBadgeKind,
  heroesBySlug,
  matchesSearch,
  scheduleEntries,
  scheduleStatusLabel,
} from '../lib/data';
import type { AttributeKey, ScheduleEntry } from '../lib/types';
import { assetUrl, cx, formatDate } from '../lib/utils';
import { Breadcrumbs, EmptyState, PageHeader, Pill, SearchInput } from '../components/ui';
import { IconCalendar, IconInfo, IconSort, IconX } from '../components/Icons';

type SortKey = 'name' | 'attribute' | 'limitedStart' | 'days' | 'status' | 'predicted';
type SortDir = 'asc' | 'desc';

const STATUS_ORDER: Record<string, number> = { upcoming: 0, in: 1, unknown: 2 };
const ATTRIBUTE_ORDER: Record<string, number> = { strength: 0, agility: 1, intelligence: 2, unknown: 3 };

const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: 'asc',
  attribute: 'asc',
  limitedStart: 'desc',
  days: 'desc',
  status: 'asc',
  predicted: 'asc',
};

function compareEntries(a: ScheduleEntry, b: ScheduleEntry, key: SortKey): number {
  switch (key) {
    case 'name':
      return a.name.localeCompare(b.name);
    case 'attribute':
      return (ATTRIBUTE_ORDER[a.attribute] ?? 9) - (ATTRIBUTE_ORDER[b.attribute] ?? 9);
    case 'limitedStart':
      return (a.limitedStart || '').localeCompare(b.limitedStart || '');
    case 'days':
      return (a.days ?? -1) - (b.days ?? -1);
    case 'status':
      return (STATUS_ORDER[a.soulChest3StatusKey] ?? 9) - (STATUS_ORDER[b.soulChest3StatusKey] ?? 9);
    case 'predicted':
      return (a.soulChest3PredictedDate || '').localeCompare(b.soulChest3PredictedDate || '');
    default:
      return 0;
  }
}

export function SchedulePage() {
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const attrParam = searchParams.get('attribute') ?? '';
  const attributeFilter: AttributeKey | 'all' =
    attrParam === 'strength' || attrParam === 'agility' || attrParam === 'intelligence' ? attrParam : 'all';
  const deferredQuery = useDeferredValue(query);

  const [sortKey, setSortKey] = useState<SortKey>('limitedStart');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const updateParam = (key: string, value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!value || value === 'all') next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const resetFilters = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('attribute');
        return next;
      },
      { replace: true },
    );
  };

  const handleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(DEFAULT_DIR[key]);
    }
  };

  const rows = useMemo(() => {
    const filtered = scheduleEntries.filter((entry) => {
      if (attributeFilter !== 'all' && entry.attribute !== attributeFilter) return false;
      if (!deferredQuery.trim()) return true;
      const hero = entry.heroSlug ? heroesBySlug.get(entry.heroSlug) : undefined;
      return matchesSearch(
        [
          entry.name,
          entry.slug,
          hero?.name,
          entry.attribute,
          attributeLabel(entry.attribute, 'vi'),
          attributeLabel(entry.attribute, 'en'),
          entry.soulChest3Status,
          entry.note,
          entry.soulChest3PredictedDate,
        ],
        deferredQuery,
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === 'predicted') {
        const aEmpty = !a.soulChest3PredictedDate;
        const bEmpty = !b.soulChest3PredictedDate;
        if (aEmpty && bEmpty) return a.name.localeCompare(b.name);
        if (aEmpty) return 1;
        if (bEmpty) return -1;
      }
      const result = compareEntries(a, b, sortKey);
      return sortDir === 'asc' ? result : -result;
    });
  }, [attributeFilter, deferredQuery, sortKey, sortDir]);

  const hasFilters = Boolean(query.trim()) || attributeFilter !== 'all';
  const columns: Array<{ key: SortKey | null; label: string; className?: string }> = [
    { key: 'name', label: t.schedule.colHero, className: 'min-w-[210px]' },
    { key: 'attribute', label: t.schedule.colAttribute },
    { key: 'limitedStart', label: t.schedule.colWindow, className: 'min-w-[168px]' },
    { key: 'days', label: t.schedule.colDays, className: 'text-center' },
    { key: 'status', label: t.schedule.colStatus },
    { key: 'predicted', label: t.schedule.colPredicted, className: 'min-w-[132px]' },
    { key: null, label: t.schedule.colNote, className: 'min-w-[200px]' },
  ];

  const ariaSortFor = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.schedule.breadcrumb }]}
      />

      <PageHeader
        title={t.schedule.title}
        meta={interpolate(t.schedule.count, { count: rows.length })}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={query}
            onChange={(value) => updateParam('q', value)}
            placeholder={t.schedule.searchPlaceholder}
            ariaLabel={t.schedule.searchPlaceholder}
            className="w-full sm:w-80"
          />
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.schedule.colAttribute}>
            <button
              type="button"
              onClick={() => updateParam('attribute', 'all')}
              className={cx('chip', attributeFilter === 'all' && 'chip-active')}
              aria-pressed={attributeFilter === 'all'}
            >
              {t.common.all}
            </button>
            {ATTRIBUTE_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => updateParam('attribute', attributeFilter === key ? 'all' : key)}
                className={cx('chip', attributeFilter === key && 'chip-active')}
                aria-pressed={attributeFilter === key}
              >
                {ATTRIBUTE_META[key].label[lang]}
              </button>
            ))}
            <button type="button" onClick={resetFilters} disabled={!hasFilters} className="chip">
              <IconX size={13} />
              {t.common.reset}
            </button>
          </div>
        </div>
        <p className="text-[12px] text-muted">{t.schedule.sortHint}</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<IconCalendar size={24} />}
          title={t.schedule.empty}
          action={
            hasFilters ? (
              <button type="button" onClick={resetFilters} className="btn btn-ink">
                {t.common.reset}
              </button>
            ) : undefined
          }
        />
      ) : (
        <section className="panel overflow-hidden">
          <div className="scroll-slim overflow-x-auto">
            <table className="table-warm min-w-[940px]">
              <thead>
                <tr>
                  {columns.map((col, index) => {
                    if (col.key === null) {
                      return (
                        <th key={`static-${index}`} scope="col" className={col.className}>
                          {col.label}
                        </th>
                      );
                    }
                    const key = col.key;
                    const active = sortKey === key;
                    return (
                      <th key={key} scope="col" aria-sort={ariaSortFor(key)} className={col.className}>
                        <button
                          type="button"
                          onClick={() => handleSort(key)}
                          title={t.schedule.sortHint}
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors',
                            active ? 'text-teal' : 'text-inksoft hover:text-ink',
                            col.className?.includes('text-center') && 'justify-center',
                          )}
                        >
                          {col.label}
                          {active ? (
                            <span className="text-[9px] text-teal">{sortDir === 'asc' ? '▲' : '▼'}</span>
                          ) : (
                            <IconSort size={12} className="text-mutedsoft" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((entry) => {
                  const hero = entry.heroSlug ? heroesBySlug.get(entry.heroSlug) : undefined;
                  const badgeKind = hero ? heroBadgeKind(hero) : 'o2';
                  const badgeLabel =
                    badgeKind === 'latest'
                      ? t.card.latest
                      : badgeKind === 'next-week'
                        ? t.card.nextWeek
                        : badgeKind === 'next-patch-awakening'
                          ? t.card.nextAwakening
                          : null;
                  return (
                    <tr key={entry.id} data-schedule-hero={entry.heroSlug ?? entry.slug}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          {hero?.image ? (
                            <span className="h-[46px] w-[30px] shrink-0 overflow-hidden rounded border border-amber/70 bg-[#2a1a0e]">
                              <img
                                src={assetUrl(hero.image)}
                                alt={hero.name}
                                className="h-full w-full object-cover"
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                          ) : (
                            <span className="flex h-[46px] w-[30px] shrink-0 items-center justify-center rounded border border-borderwarm bg-cream text-[11px] font-extrabold text-inksoft">
                              {entry.name.charAt(0)}
                            </span>
                          )}
                          <div className="min-w-0">
                            {hero ? (
                              <Link
                                to={`/heroes/${hero.slug}`}
                                className="font-bold text-ink transition-colors hover:text-teal"
                                title={t.schedule.openHero}
                              >
                                {entry.name}
                              </Link>
                            ) : (
                              <span className="font-bold text-ink">{entry.name}</span>
                            )}
                            {badgeLabel && (
                              <span className="ml-1.5 inline-flex items-center rounded border border-teal/50 bg-tealwash px-1.5 py-0.5 align-middle text-[10px] font-bold text-tealdeep">
                                {badgeLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-borderwarm bg-cream/70 px-2 py-0.5 text-[11.5px] font-semibold text-inksoft">
                          <span className="text-[10px] font-extrabold text-[#8a5214]">
                            {ATTRIBUTE_META[entry.attribute].short}
                          </span>
                          {attributeLabel(entry.attribute, lang)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap font-semibold text-inksoft">
                        {formatDate(entry.limitedStart)} → {formatDate(entry.limitedEnd)}
                      </td>
                      <td className="text-center font-bold tabular-nums">{entry.days ?? '—'}</td>
                      <td>
                        <span
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold',
                            entry.soulChest3StatusKey === 'in'
                              ? 'border-teal/45 bg-tealwash text-tealdeep'
                              : entry.soulChest3StatusKey === 'upcoming'
                                ? 'border-amber/50 bg-amberwash text-[#8a5214]'
                                : 'border-borderwarm bg-cream/60 text-inksoft',
                          )}
                        >
                          <span
                            className={cx(
                              'h-1.5 w-1.5 rounded-full',
                              entry.soulChest3StatusKey === 'in'
                                ? 'bg-teal'
                                : entry.soulChest3StatusKey === 'upcoming'
                                  ? 'bg-amber'
                                  : 'bg-mutedsoft',
                            )}
                            aria-hidden="true"
                          />
                          {scheduleStatusLabel(entry, lang)}
                        </span>
                      </td>
                      <td>
                        {entry.soulChest3PredictedDate ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap text-[12.5px] font-semibold text-inksoft">
                            <IconCalendar size={13} className="text-amber" />
                            {formatDate(entry.soulChest3PredictedDate)}
                          </span>
                        ) : (
                          <span className="text-[12px] text-mutedsoft">—</span>
                        )}
                      </td>
                      <td className="max-w-[260px] text-[12px] leading-relaxed text-muted">
                        {entry.note || <span className="text-mutedsoft">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borderwarm/70 px-3.5 py-3 text-[11.5px] text-muted">
            <span className="inline-flex items-start gap-1.5">
              <IconInfo size={13} className="mt-0.5 shrink-0" />
              {t.schedule.notePrediction}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Pill className="border-teal/40 bg-tealwash text-tealdeep">
                {t.schedule.statusIn}: {scheduleEntries.filter((entry) => entry.soulChest3StatusKey === 'in').length}
              </Pill>
              <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">
                {t.schedule.statusUpcoming}:{' '}
                {scheduleEntries.filter((entry) => entry.soulChest3StatusKey === 'upcoming').length}
              </Pill>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
