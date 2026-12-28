import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { CrystalMark } from '../components/Icons';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="panel mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
      <CrystalMark size={52} />
      <p className="label-caps mt-5 text-rose-300">404</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t.notFound.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{t.notFound.desc}</p>
      <Link to="/" className="btn btn-primary mt-6">
        {t.notFound.home}
      </Link>
    </div>
  );
}
