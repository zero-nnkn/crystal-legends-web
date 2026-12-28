import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  attributeLabel,
  matchesSearch,
  scheduleEntries,
  scheduleFile,
  scheduleStatusLabel,
} from '../lib/data';
import type { AttributeKey, ScheduleEntry } from '../lib/types';
import { cx, formatDate } from '../lib/utils';
import { AttributeBadge, PageHero, Pill, SearchInput } from '../components/ui';
import { IconCalendar, IconInfo, IconSort, IconX } from '../components/Icons';

type SortKey = 'name' | 'attribute' | 'limitedStart' | 'days' | 'status' | 'predicted';
type SortDir = 'asc' | 'desc';

const STATUS_ORDER: Record<string, number> = { upcoming: 0, in: 1, unknown: 2 };
const ATTRIBUTE_ORDER: Record<string, number> = { strength: 0, agility: 1, intelligence: 2, unknown: 3 };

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

const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: 'asc',
  attribute: 'asc',
  limitedStart: 'desc',
  days: 'desc',
  status: 'asc',
  predicted: 'asc',
};

function SortIndicator({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <IconSort size={13} className="text-slate-600" />;
  return <span className="text-[10px] text-cyan-300">{dir === 'asc' ? '▲' : '▼'}</span>;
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

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(DEFAULT_DIR[key]);
    }
  };

  const rows = useMemo(() => {
    const filtered = scheduleEntries.filter((entry) => {
      if (attributeFilter !== 'all' && entry.attribute !== attributeFilter) return false;
      if (!deferredQuery.trim()) return true;
      return matchesSearch(
        [
          entry.name,
          entry.slug,
          entry.attribute,
          attributeLabel(entry.attribute, 'vi'),
          attributeLabel(entry.attribute, 'en'),
          entry.soulChest3Status,
          entry.note,
          entry.soulChest3PredictedDate,
          entry.icon,
        ],
        deferredQuery,
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      // Empty predicted dates always sink to the bottom.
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
    return sorted;
  }, [attributeFilter, deferredQuery, sortKey, sortDir]);

  const hasFilters = Boolean(query.trim()) || attributeFilter !== 'all';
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

  const columns: Array<{ key: SortKey | null; label: string; className?: string }> = [
    { key: 'name', label: t.schedule.colHero, className: 'min-w-[190px]' },
    { key: 'attribute', label: t.schedule.colAttribute },
    { key: 'limitedStart', label: t.schedule.colWindow, className: 'min-w-[170px]' },
    { key: 'days', label: t.schedule.colDays, className: 'text-center' },
    { key: 'status', label: t.schedule.colStatus },
    { key: 'predicted', label: t.schedule.colPredicted, className: 'min-w-[130px]' },
    { key: null, label: t.schedule.colNote, className: 'min-w-[200px]' },
  ];

  const ariaSortFor = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={`${scheduleFile.meta.count} ${t.nav.schedule} · ${t.common.o2Long}`}
        title={t.schedule.title}
        subtitle={t.schedule.subtitle}
        icon={<IconCalendar size={15} />}
      />

      <section className="panel p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
          <SearchInput
            value={query}
            onChange={(value) => updateParam('q', value)}
            placeholder={t.schedule.searchPlaceholder}
            ariaLabel={t.schedule.searchPlaceholder}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateParam('attribute', 'all')}
              className={cx('chip', attributeFilter === 'all' && 'chip-active')}
              aria-pressed={attributeFilter === 'all'}
            >
              {t.attributes.all}
            </button>
            {ATTRIBUTE_KEYS.map((key) => {
              const meta = ATTRIBUTE_META[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateParam('attribute', attributeFilter === key ? 'all' : key)}
                  className={cx('chip', attributeFilter === key && 'chip-active')}
                  aria-pressed={attributeFilter === key}
                >
                  <span aria-hidden="true">{meta.emoji}</span>
                  {attributeLabel(key, lang)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-sm">
          <p className="text-slate-300" aria-live="polite">
            {interpolate(t.schedule.results, { count: rows.length, total: scheduleFile.meta.count })}
            <span className="ml-2 text-xs text-slate-500">· {t.schedule.sortHint}</span>
          </p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn px-3 py-1.5 text-xs">
              <IconX size={14} />
              {t.heroes.reset}
            </button>
          )}
        </div>
      </section>

      <section className="panel overflow-hidden">
        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
              <IconCalendar size={26} />
            </div>
            <h2 className="text-lg font-bold text-white">{t.schedule.empty}</h2>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="btn-primary btn mt-5">
                {t.heroes.reset}
              </button>
            )}
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  {columns.map((col, index) => {
                    if (col.key === null) {
                      return (
                        <th
                          key={`static-${index}`}
                          scope="col"
                          className={cx('px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400', col.className)}
                        >
                          {col.label}
                        </th>
                      );
                    }
                    const active = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={ariaSortFor(col.key)}
                        className={cx('px-4 py-2.5', col.className)}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(col.key as SortKey)}
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-bold uppercase tracking-wider transition',
                            active ? 'text-cyan-200' : 'text-slate-400 hover:text-white',
                            col.className?.includes('text-center') && 'justify-center',
                          )}
                          title={t.schedule.sortHint}
                        >
                          {col.label}
                          <SortIndicator active={active} dir={sortDir} />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.055]">
                {rows.map((entry) => (
                  <tr key={entry.id} className="group transition hover:bg-white/[0.035]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cx(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold',
                            ATTRIBUTE_META[entry.attribute].badgeClass,
                          )}
                          aria-hidden="true"
                        >
                          {entry.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          {entry.heroSlug ? (
                            <Link
                              to={`/heroes/${entry.heroSlug}`}
                              className="font-bold text-white transition group-hover:text-cyan-200"
                              title={t.schedule.openHero}
                            >
                              {entry.name}
                            </Link>
                          ) : (
                            <span className="font-bold text-white">{entry.name}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <AttributeBadge attribute={entry.attribute} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-200">
                        {formatDate(entry.limitedStart)} → {formatDate(entry.limitedEnd)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-bold tabular-nums text-slate-200">
                      {entry.days ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cx(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                          entry.soulChest3StatusKey === 'upcoming'
                            ? 'border-amber-400/35 bg-amber-400/10 text-amber-200'
                            : entry.soulChest3StatusKey === 'in'
                              ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200'
                              : 'border-slate-400/30 bg-slate-500/10 text-slate-300',
                        )}
                      >
                        <span
                          className={cx(
                            'h-1.5 w-1.5 rounded-full',
                            entry.soulChest3StatusKey === 'upcoming'
                              ? 'bg-amber-300'
                              : entry.soulChest3StatusKey === 'in'
                                ? 'bg-emerald-300'
                                : 'bg-slate-400',
                          )}
                          aria-hidden="true"
                        />
                        {scheduleStatusLabel(entry, lang)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {entry.soulChest3PredictedDate ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2 py-1 text-xs font-bold text-indigo-100">
                          <IconCalendar size={13} />
                          {formatDate(entry.soulChest3PredictedDate)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs leading-relaxed text-slate-400">
                      {entry.note || <span className="text-slate-600">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-500">
          <span className="inline-flex items-start gap-1.5">
            <IconInfo size={13} className="mt-0.5 shrink-0" />
            {t.schedule.notePrediction}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Pill className="border-emerald-400/25 text-emerald-200">{t.schedule.statusIn}: {scheduleFile.meta.inChest}</Pill>
            <Pill className="border-amber-400/25 text-amber-200">{t.schedule.statusUpcoming}: {scheduleFile.meta.upcoming}</Pill>
          </div>
        </div>
      </section>
    </div>
  );
}
