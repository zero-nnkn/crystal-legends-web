import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { getAttributeMeta, heroBadgeKind, isPortalHero } from '../lib/data';
import type { Hero } from '../lib/types';
import { assetUrl, cx } from '../lib/utils';

export function HeroCard({ hero, eager = false }: { hero: Hero; eager?: boolean }) {
  const { t } = useI18n();
  const meta = getAttributeMeta(hero.attribute);
  const badge = heroBadgeKind(hero);
  const portal = isPortalHero(hero);
  const badgeLabel =
    badge === 'latest'
      ? t.card.latest
      : badge === 'next-week'
        ? t.card.nextWeek
        : badge === 'next-patch-awakening'
          ? t.card.nextAwakening
          : t.card.o2;

  return (
    <Link
      to={`/heroes/${hero.slug}`}
      data-hero={hero.slug}
      data-badge-kind={badge}
      className={cx('portrait-card aspect-[328/526]', portal && 'portrait-card--portal')}
      aria-label={`${hero.name} — ${badgeLabel}`}
    >
      <img
        src={assetUrl(hero.image)}
        alt={hero.name}
        width={328}
        height={526}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
      <span className="portrait-vignette" aria-hidden="true" />
      <span className="portrait-attr">{t.attributes.short[meta.key]}</span>
      <span className={cx('portrait-badge', portal ? 'portrait-badge--portal' : 'portrait-badge--o2')}>
        {badgeLabel}
      </span>
      <span className="portrait-name">{hero.name}</span>
    </Link>
  );
}
