import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  KNOWN_TAGS,
  TAG_META,
  attributeLabel,
  heroes,
  heroMatchesQuery,
} from '../lib/data';
import type { AttributeKey } from '../lib/types';
import { cx } from '../lib/utils';
import { PageHero, SearchInput } from '../components/ui';
import { HeroCard } from '../components/HeroCard';
import { IconFilter, IconSort, IconSwords, IconX } from '../components/Icons';

type SortKey = 'default' | 'name' | 'skills';

const VALID_ATTRIBUTES = new Set<string>(ATTRIBUTE_KEYS);

export function HeroesPage() {
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sort, setSort] = useState<SortKey>('default');

  const query = searchParams.get('q') ?? '';
  const attributeParam = searchParams.get('attribute') ?? '';
  const tagParam = searchParams.get('tag') ?? '';
  const attributeFilter: AttributeKey | 'all' = VALID_ATTRIBUTES.has(attributeParam)
    ? (attributeParam as AttributeKey)
    : 'all';
  const tagFilter = KNOWN_TAGS.includes(tagParam) ? tagParam : 'all';

  const deferredQuery = useDeferredValue(query);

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

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const hero of heroes) {
      for (const tag of hero.tags) counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return counts;
  }, []);

  const availableTags = useMemo(() => KNOWN_TAGS.filter((tag) => (tagCounts[tag] ?? 0) > 0), [tagCounts]);

  const filtered = useMemo(() => {
    const list = heroes.filter((hero) => {
      if (attributeFilter !== 'all' && hero.attribute !== attributeFilter) return false;
      if (tagFilter !== 'all' && !hero.tags.includes(tagFilter)) return false;
      if (deferredQuery.trim() && !heroMatchesQuery(hero, deferredQuery)) return false;
      return true;
    });
    if (sort === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === 'skills') {
      return [...list].sort((a, b) => b.skills.length - a.skills.length || a.name.localeCompare(b.name));
    }
    return list;
  }, [attributeFilter, tagFilter, deferredQuery, sort]);

  const hasActiveFilters = Boolean(query.trim()) || attributeFilter !== 'all' || tagFilter !== 'all';

  const resetFilters = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('attribute');
        next.delete('tag');
        return next;
      },
      { replace: true },
    );
  };

  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const key of ATTRIBUTE_KEYS) counts[key] = heroes.filter((h) => h.attribute === key).length;
    return counts;
  }, []);

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={t.common.o2Long}
        title={t.heroes.title}
        subtitle={t.heroes.subtitle}
        icon={<IconSwords size={15} />}
      />

      <section className="panel p-4 sm:p-5">
        <SearchInput
          value={query}
          onChange={(value) => updateParam('q', value)}
          placeholder={t.heroes.searchPlaceholder}
          ariaLabel={t.heroes.searchPlaceholder}
        />

        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <span className="label-caps flex h-8 shrink-0 items-center gap-1.5 sm:w-28">
              <IconFilter size={13} />
              {t.heroes.attributeFilter}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateParam('attribute', 'all')}
                className={cx('chip', attributeFilter === 'all' && 'chip-active')}
                aria-pressed={attributeFilter === 'all'}
              >
                {t.attributes.all}
                <span className="text-[10px] text-slate-500">{heroes.length}</span>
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
                    <span className="text-[10px] text-slate-500">{filterCounts[key]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <span className="label-caps flex h-8 shrink-0 items-center sm:w-28">{t.heroes.tagFilter}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateParam('tag', 'all')}
                  className={cx('chip', tagFilter === 'all' && 'chip-active')}
                  aria-pressed={tagFilter === 'all'}
                >
                  {t.tags.all}
                </button>
                {availableTags.map((tag) => {
                  const meta = TAG_META[tag];
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => updateParam('tag', tagFilter === tag ? 'all' : tag)}
                      className={cx('chip', tagFilter === tag && 'chip-active')}
                      aria-pressed={tagFilter === tag}
                    >
                      <span aria-hidden="true">{meta.symbol}</span>
                      {meta.label[lang]}
                      <span className="text-[10px] text-slate-500">{tagCounts[tag]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <p className="text-sm text-slate-300" aria-live="polite">
            {interpolate(t.heroes.results, { count: filtered.length, total: heroes.length })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <IconSort size={14} />
                {t.heroes.sortLabel}
              </span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="input w-auto py-1.5 pr-8 pl-3 text-xs"
              >
                <option value="default">{t.heroes.sortDefault}</option>
                <option value="name">{t.heroes.sortName}</option>
                <option value="skills">{t.heroes.sortSkill}</option>
              </select>
            </label>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="btn px-3 py-1.5 text-xs">
                <IconX size={14} />
                {t.heroes.reset}
              </button>
            )}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
            <IconSwords size={26} />
          </div>
          <h2 className="text-lg font-bold text-white">{t.heroes.empty}</h2>
          <p className="mt-1.5 text-sm text-slate-400">{t.heroes.emptyHint}</p>
          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="btn-primary btn mt-5">
              {t.heroes.reset}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((hero, index) => (
            <HeroCard key={hero.id} hero={hero} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
