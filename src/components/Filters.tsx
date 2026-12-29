import type { ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  heroInitialStarOptions,
  heroPositionOptions,
} from '../lib/data';
import type { AttributeKey, EquipmentCategory, HeroPosition } from '../lib/types';
import { cx } from '../lib/utils';
import { IconAsterisk, IconBow, IconCrystal, IconCrown, IconDagger, IconGem, IconShield, IconStar, IconSword, IconSwords, IconX } from './Icons';
import { SearchInput } from './ui';

type FilterTint = 'neutral' | 'strength' | 'agility' | 'intelligence' | 'unique' | 'common';

const TINT_CLASS: Record<FilterTint, { idle: string; active: string }> = {
  neutral: {
    idle: 'border-borderwarm bg-paper/85 text-inksoft hover:border-[#B99F6B] hover:bg-cream',
    active: 'border-amber bg-amberwash text-ink ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
  strength: {
    idle: 'border-[#D9A08C] bg-[#FBECE4] text-[#A15038] hover:border-[#C97B63] hover:bg-[#F7E0D4]',
    active: 'border-amber bg-amberwash text-[#8A3F2A] ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
  agility: {
    idle: 'border-[#B7C99A] bg-[#EFF4E4] text-[#5F7A3C] hover:border-[#95AE70] hover:bg-[#E7EFD8]',
    active: 'border-amber bg-amberwash text-[#4F6A30] ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
  intelligence: {
    idle: 'border-teal/45 bg-tealwash/75 text-tealdeep hover:border-teal hover:bg-tealwash',
    active: 'border-amber bg-amberwash text-tealdeep ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
  unique: {
    idle: 'border-amber/50 bg-amberwash/75 text-[#8a5214] hover:border-amber hover:bg-amberwash',
    active: 'border-amber bg-amberwash text-[#8a5214] ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
  common: {
    idle: 'border-teal/45 bg-tealwash/75 text-tealdeep hover:border-teal hover:bg-tealwash',
    active: 'border-amber bg-amberwash text-tealdeep ring-2 ring-amber/30 shadow-[inset_0_0_0_1px_rgba(212,134,34,0.55)]',
  },
};

function IconFilterButton({
  active,
  onClick,
  label,
  tint = 'neutral',
  dataFilter,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tint?: FilterTint;
  dataFilter?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      data-filter={dataFilter}
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
        active ? TINT_CLASS[tint].active : TINT_CLASS[tint].idle,
      )}
    >
      {children}
    </button>
  );
}

function FilterGroup({
  group,
  label,
  children,
}: {
  group: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-filter-group={group}
      className="inline-flex items-center gap-1 rounded-xl border border-borderwarm/70 bg-cream/45 p-1"
    >
      {children}
    </div>
  );
}

export function FilterResetButton({
  onClick,
  disabled,
  testId = 'filter-reset',
}: {
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={t.common.reset}
      aria-label={t.common.reset}
      data-testid={testId}
      className="btn h-9 px-2.5 text-[12px] text-[#3A2616]"
    >
      <IconX size={14} strokeWidth={2} className="shrink-0 text-[#3A2616]" />
      {t.common.reset}
    </button>
  );
}

export function HeroFilterBar({
  query,
  onQueryChange,
  attribute,
  onAttributeChange,
  position,
  onPositionChange,
  stars,
  onStarsChange,
  onReset,
  searchPlaceholder,
  testId = 'hero-filter-bar',
}: {
  query: string;
  onQueryChange: (value: string) => void;
  attribute: AttributeKey | 'all';
  onAttributeChange: (value: AttributeKey | 'all') => void;
  position: HeroPosition | 'all';
  onPositionChange: (value: HeroPosition | 'all') => void;
  stars: 1 | 2 | 3 | 'all';
  onStarsChange: (value: 1 | 2 | 3 | 'all') => void;
  onReset: () => void;
  searchPlaceholder: string;
  testId?: string;
}) {
  const { t, lang } = useI18n();
  const hasActiveFilters =
    Boolean(query.trim()) ||
    attribute !== 'all' ||
    (heroPositionOptions.length > 0 && position !== 'all') ||
    (heroInitialStarOptions.length > 0 && stars !== 'all');

  const attributeIcons: Record<string, ReactNode> = {
    strength: <IconSword size={16} />,
    agility: <IconDagger size={16} />,
    intelligence: <IconCrystal size={16} />,
  };
  const attributeTints: Record<string, FilterTint> = {
    strength: 'strength',
    agility: 'agility',
    intelligence: 'intelligence',
  };

  const positionMeta: Record<HeroPosition, { icon: ReactNode; label: string }> = {
    front: { icon: <IconShield size={16} />, label: t.heroes.positionFront },
    mid: { icon: <IconSwords size={16} />, label: t.heroes.positionMid },
    back: { icon: <IconBow size={16} />, label: t.heroes.positionBack },
  };

  return (
    <div className={cx('flex flex-wrap items-center gap-2')} data-testid={testId}>
      <SearchInput
        value={query}
        onChange={onQueryChange}
        placeholder={searchPlaceholder}
        ariaLabel={searchPlaceholder}
        className="w-full sm:w-60 lg:w-72"
      />

      <FilterGroup group="attribute" label={t.heroes.attributeFilterLabel}>
        <IconFilterButton
          active={attribute === 'all'}
          onClick={() => onAttributeChange('all')}
          label={t.heroes.allAttributes}
          dataFilter="all"
        >
          <IconAsterisk size={16} />
        </IconFilterButton>
        {ATTRIBUTE_KEYS.map((key) => (
          <IconFilterButton
            key={key}
            active={attribute === key}
            onClick={() => onAttributeChange(attribute === key ? 'all' : key)}
            label={ATTRIBUTE_META[key].filterLabel[lang]}
            tint={attributeTints[key]}
            dataFilter={key}
          >
            {attributeIcons[key]}
          </IconFilterButton>
        ))}
      </FilterGroup>

      {heroPositionOptions.length > 0 && (
        <FilterGroup group="position" label={t.heroes.positionFilterLabel}>
          <IconFilterButton
            active={position === 'all'}
            onClick={() => onPositionChange('all')}
            label={t.heroes.allPositions}
            dataFilter="all"
          >
            <IconAsterisk size={16} />
          </IconFilterButton>
          {heroPositionOptions.map((key) => (
            <IconFilterButton
              key={key}
              active={position === key}
              onClick={() => onPositionChange(position === key ? 'all' : key)}
              label={positionMeta[key].label}
              dataFilter={key}
            >
              {positionMeta[key].icon}
            </IconFilterButton>
          ))}
        </FilterGroup>
      )}

      {heroInitialStarOptions.length > 0 && (
        <FilterGroup group="stars" label={t.heroes.starsFilterLabel}>
          <IconFilterButton
            active={stars === 'all'}
            onClick={() => onStarsChange('all')}
            label={t.heroes.allStars}
            dataFilter="all"
          >
            <IconAsterisk size={16} />
          </IconFilterButton>
          {heroInitialStarOptions.map((star) => (
            <IconFilterButton
              key={star}
              active={stars === star}
              onClick={() => onStarsChange(stars === star ? 'all' : star)}
              label={`${t.heroes.starsFilterLabel}: ${star}★`}
              dataFilter={String(star)}
            >
              <span className="inline-flex items-center gap-0.5 text-[12px] font-extrabold leading-none tracking-tight">
                {star}
                <IconStar size={10} />
              </span>
            </IconFilterButton>
          ))}
        </FilterGroup>
      )}

      <FilterResetButton onClick={onReset} disabled={!hasActiveFilters} />
    </div>
  );
}

export function GearFilterBar({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onReset,
  testId = 'gear-filter-bar',
}: {
  query: string;
  onQueryChange: (value: string) => void;
  category: EquipmentCategory | 'all';
  onCategoryChange: (value: EquipmentCategory | 'all') => void;
  onReset: () => void;
  testId?: string;
}) {
  const { t } = useI18n();
  const hasActiveFilters = Boolean(query.trim()) || category !== 'all';

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid={testId}>
      <SearchInput
        value={query}
        onChange={onQueryChange}
        placeholder={t.equipment.searchPlaceholder}
        ariaLabel={t.equipment.searchPlaceholder}
        className="w-full sm:w-60 lg:w-72"
      />

      <FilterGroup group="gear-category" label={t.equipment.categoryFilterLabel}>
        <button
          type="button"
          onClick={() => onCategoryChange(category === 'unique' ? 'all' : 'unique')}
          aria-pressed={category === 'unique'}
          aria-label={t.equipment.categoryUnique}
          title={t.equipment.categoryUnique}
          data-filter="unique"
          className={cx(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold transition-colors',
            category === 'unique'
              ? 'border-[#D48622] bg-[#D48622] text-[#2b1a0e] ring-2 ring-amber/30 shadow-[inset_0_1px_0_rgba(245,216,150,0.6)]'
              : 'border-[#D4BE8E] bg-[#F5D896]/45 text-[#8a5214] hover:border-[#D48622] hover:bg-[#F5D896]/75',
          )}
        >
          <IconCrown size={15} />
          {t.equipment.categoryUniquePill}
        </button>
        <button
          type="button"
          onClick={() => onCategoryChange(category === 'common' ? 'all' : 'common')}
          aria-pressed={category === 'common'}
          aria-label={t.equipment.categoryCommon}
          title={t.equipment.categoryCommon}
          data-filter="common"
          className={cx(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold transition-colors',
            category === 'common'
              ? 'border-[#D4BE8E] bg-[#FFFFFF] text-[#3A2616] ring-2 ring-[#D4BE8E]/50 shadow-[0_2px_8px_-4px_rgba(58,38,22,0.4)]'
              : 'border-[#D4BE8E]/70 bg-transparent text-[#755E45] hover:border-[#D4BE8E] hover:bg-[#FFFDF7]',
          )}
        >
          <IconGem size={15} />
          {t.equipment.categoryCommonPill}
        </button>
      </FilterGroup>

      <FilterResetButton onClick={onReset} disabled={!hasActiveFilters} />
    </div>
  );
}
