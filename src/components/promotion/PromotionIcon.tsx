import { useId } from 'react';
import type { PromotionItem } from '../../data/promotionGear';
import { getPromotionGlyph, RARITY_THEME } from './promotionIconPaths';

export function PromotionIcon({
  item,
  size = 56,
  className,
}: {
  item: PromotionItem;
  size?: number;
  className?: string;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const iconKey = item.iconKey ?? 'orb';
  const glyph = getPromotionGlyph(iconKey);
  const theme = RARITY_THEME[item.rarity] ?? RARITY_THEME.orange;
  const bgId = `promo-bg-${uid}`;
  const glyphId = `promo-glyph-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
      data-testid="promotion-item-icon"
      data-rarity={item.rarity}
      data-icon-key={iconKey}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.bgFrom} />
          <stop offset="100%" stopColor={theme.bgTo} />
        </linearGradient>
        <linearGradient id={glyphId} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor={theme.glyphFrom} />
          <stop offset="100%" stopColor={theme.glyphTo} />
        </linearGradient>
      </defs>
      <rect
        x="1.2"
        y="1.2"
        width="37.6"
        height="37.6"
        rx="9"
        fill={`url(#${bgId})`}
        stroke={theme.border}
        strokeWidth="2.2"
      />
      <circle cx="20" cy="20" r="14.5" fill={theme.accent} opacity="0.1" />
      <g transform="translate(8 8)">
        {(glyph.fill ?? []).map((d, index) => (
          <path
            key={`fill-${index}`}
            d={d}
            fill={`url(#${glyphId})`}
            fillRule={glyph.fillRule ?? 'nonzero'}
          />
        ))}
        {(glyph.holes ?? []).map((d, index) => (
          <path key={`hole-${index}`} d={d} fill={theme.bgTo} />
        ))}
        {(glyph.solid ?? []).map((d, index) => (
          <path
            key={`solid-${index}`}
            d={d}
            fill="none"
            stroke={`url(#${glyphId})`}
            strokeWidth={glyph.solidWidth ?? 2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {(glyph.detail ?? []).map((d, index) => (
          <path
            key={`detail-${index}`}
            d={d}
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}
