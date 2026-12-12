import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t('notFound.title')}</h1>
      <Link className="text-primary underline" to="/">
        {t('notFound.back')}
      </Link>
    </section>
  );
}
