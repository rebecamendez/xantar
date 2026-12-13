import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-display text-3xl">{t('notFound.title')}</h1>
      <Link className="text-primary underline" to="/">
        {t('notFound.back')}
      </Link>
    </section>
  );
}
