import { useDeferredValue, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import { ATTRIBUTE_KEYS, ATTRIBUTE_META, heroesOrdered, heroMatchesQuery } from '../lib/data';
import type { AttributeKey } from '../lib/types';
import { cx } from '../lib/utils';
import { Breadcrumbs, EmptyState, PageHeader, SearchInput } from '../components/ui';
import { HeroCard } from '../components/HeroCard';
import { IconSwords } from '../components/Icons';

const VALID_ATTRIBUTES = new Set<string>(ATTRIBUTE_KEYS);

export function HeroesPage() {
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const attributeParam = searchParams.get('attribute') ?? '';
  const attributeFilter: AttributeKey | 'all' = VALID_ATTRIBUTES.has(attributeParam)
    ? (attributeParam as AttributeKey)
    : 'all';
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

  const filtered = useMemo(
    () =>
      heroesOrdered.filter((hero) => {
        if (attributeFilter !== 'all' && hero.attribute !== attributeFilter) return false;
        if (deferredQuery.trim() && !heroMatchesQuery(hero, deferredQuery)) return false;
        return true;
      }),
    [attributeFilter, deferredQuery],
  );

  const hasActiveFilters = Boolean(query.trim()) || attributeFilter !== 'all';

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.heroes.breadcrumb }]}
      />

      <PageHeader
        title={t.heroes.title}
        meta={interpolate(t.heroes.count, { count: filtered.length })}
      />

      <div className="space-y-3 pb-1">
        <SearchInput
          value={query}
          onChange={(value) => updateParam('q', value)}
          placeholder={t.heroes.searchPlaceholder}
          ariaLabel={t.heroes.searchPlaceholder}
          className="max-w-md"
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.heroes.title}>
          <button
            type="button"
            onClick={() => updateParam('attribute', 'all')}
            className={cx('chip', attributeFilter === 'all' && 'chip-active')}
            aria-pressed={attributeFilter === 'all'}
          >
            {t.common.all}
          </button>
          {ATTRIBUTE_KEYS.map((key) => {
            const active = attributeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateParam('attribute', active ? 'all' : key)}
                className={cx('chip', active && 'chip-active')}
                aria-pressed={active}
              >
                {ATTRIBUTE_META[key].label[lang]}
              </button>
            );
          })}
          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="chip"
          >
            {t.heroes.reset}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconSwords size={24} />}
          title={t.heroes.empty}
          hint={t.heroes.emptyHint}
          action={
            <button type="button" onClick={resetFilters} className="btn btn-ink">
              {t.heroes.reset}
            </button>
          }
        />
      ) : (
        <div className="hero-grid" data-testid="hero-grid">
          {filtered.map((hero, index) => (
            <HeroCard key={hero.id} hero={hero} eager={index < 8} />
          ))}
        </div>
      )}
    </div>
  );
}
