import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { getAttributeMeta } from '../lib/data';
import type { Hero } from '../lib/types';
import { assetUrl } from '../lib/utils';

export function HeroCard({ hero, eager = false }: { hero: Hero; eager?: boolean }) {
  const { t } = useI18n();
  const meta = getAttributeMeta(hero.attribute);

  return (
    <Link
      to={`/heroes/${hero.slug}`}
      data-hero={hero.slug}
      data-badge-kind="o2"
      className="portrait-card aspect-[328/526]"
      aria-label={`${hero.name} — ${t.card.o2}`}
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
      <span className="portrait-badge portrait-badge--o2">{t.card.o2}</span>
      <span className="portrait-name">{hero.name}</span>
    </Link>
  );
}
