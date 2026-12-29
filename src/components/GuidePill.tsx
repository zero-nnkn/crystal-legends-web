import { useI18n, type Lang } from '../lib/i18n';
import { guideCategories } from '../lib/data';
import type { GuideCategoryId } from '../lib/types';
import { cx } from '../lib/utils';

const CATEGORY_TONES: Record<GuideCategoryId, string> = {
  newbie: 'border-amber/55 bg-amberwash/75 text-[#8a5214]',
  modes: 'border-teal/45 bg-tealwash text-tealdeep',
  achievements: 'border-borderwarm bg-cream/85 text-inksoft',
  progression: 'border-amber/55 bg-tealwash/65 text-tealdeep',
};

export function guideCategoryLabel(category: GuideCategoryId, lang: Lang): string {
  return guideCategories.find((item) => item.id === category)?.label[lang] ?? category;
}

export function GuideCategoryPill({
  category,
  className,
}: {
  category: GuideCategoryId;
  className?: string;
}) {
  const { lang } = useI18n();
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold leading-tight',
        CATEGORY_TONES[category],
        className,
      )}
    >
      {guideCategoryLabel(category, lang)}
    </span>
  );
}
