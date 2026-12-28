import { Link } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import { getAttributeMeta } from '../lib/data';
import type { Hero } from '../lib/types';
import { cx } from '../lib/utils';
import { AttributeBadge, TagBadge } from './ui';
import { IconArrowRight } from './Icons';

export function HeroCard({ hero, index = 0 }: { hero: Hero; index?: number }) {
  const { t, lang } = useI18n();
  const attr = getAttributeMeta(hero.attribute);
  const initial = hero.name.trim().charAt(0).toUpperCase() || '?';
  const tags = hero.tags.slice(0, 3);

  return (
    <Link
      to={`/heroes/${hero.slug}`}
      style={{ animationDelay: `${Math.min(index, 16) * 18}ms` }}
      className={cx(
        'group panel panel-accent animate-fade-up relative flex flex-col overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 focus-visible:-translate-y-0.5',
        attr.cardGlowClass,
      )}
    >
      <div
        className={cx(
          'pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-80 transition group-hover:opacity-100',
          attr.gradientClass,
        )}
        aria-hidden="true"
      />
      <div className="flex items-start gap-3">
        <div
          className={cx(
            'relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-br text-xl font-extrabold text-white shadow-inner',
            attr.borderClass,
            attr.gradientClass,
          )}
        >
          <span className="absolute inset-[2px] rounded-[13px] bg-slate-950/70" aria-hidden="true" />
          <span className={cx('relative', attr.textClass)}>{initial}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold leading-snug text-white transition group-hover:text-cyan-100">
            {hero.name}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <AttributeBadge attribute={hero.attribute} />
            {tags.map((tag) => (
              <TagBadge key={tag} tag={tag} />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-400">
        <span>{interpolate(t.heroes.skillCount, { count: hero.skills.length })}</span>
        <span className={cx('inline-flex items-center gap-1 font-semibold', attr.textClass)}>
          {t.heroes.viewDetail}
          <IconArrowRight size={14} className="transition group-hover:translate-x-0.5" />
        </span>
      </div>
      <span className="sr-only">{lang === 'en' ? `Open ${hero.name}` : `Mở ${hero.name}`}</span>
    </Link>
  );
}
