import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6 pb-22">
      <h1 className="font-display text-3xl">{t('notFound.title')}</h1>
      <Link className="text-primary underline" to="/">
        {t('notFound.back')}
      </Link>
    </section>
  );
}
