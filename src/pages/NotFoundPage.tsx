import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { IconArrowLeft, IconSearch } from '../components/Icons';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <Breadcrumbs items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.common.notFoundTag }]} />
      <EmptyState
        icon={<IconSearch size={24} />}
        title={t.notFound.title}
        hint={t.notFound.desc}
        action={
          <Link to="/" className="btn btn-ink">
            <IconArrowLeft size={15} />
            {t.notFound.home}
          </Link>
        }
      />
    </div>
  );
}
