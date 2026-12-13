import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { env } from '@/shared/config/env';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t('home.title')}</h1>
      <p>{t('home.intro')}</p>
      <Link className="text-primary underline" to={`/restaurants/${env.defaultRestaurantId}/book`}>
        {t('home.cta')}
      </Link>
    </section>
  );
}
