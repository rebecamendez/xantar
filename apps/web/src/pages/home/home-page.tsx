import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { BookTableForm } from '@/features/book-table/ui/book-table-form';
import { readClaims } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/atoms/button';
import { HearthScene } from '@/shared/ui/atoms/hearth-scene';
import { Picadillo } from '@/shared/ui/atoms/picadillo';
import { Pottery } from '@/shared/ui/atoms/pottery';
import { TypedTitle } from '@/shared/ui/atoms/typed-title';

const STEPS = [
  { piece: 'pot', key: 'day' },
  { piece: 'jug', key: 'time' },
  { piece: 'bowl', key: 'confirmed' },
] as const;

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const token = useToken();
  const claims = token ? readClaims(token) : null;
  return (
    <>
      <section className="grid md:grid-cols-2">
        <div className="flex flex-col items-start justify-center gap-5 px-6 pt-10 pb-24 md:px-12">
          <p className="text-sm font-semibold tracking-eyebrow text-primary uppercase">{t('home.eyebrow')}</p>
          <TypedTitle
            lines={[t('home.title.1'), t('home.title.2'), t('home.title.3')]}
            className="text-6xl leading-headline lg:text-7xl"
          />
          <p className="max-w-md text-lg text-muted-foreground">{t('home.intro')}</p>
          {!claims && (
            <Button nativeButton={false} render={<Link to={`/restaurants/${env.defaultRestaurantId}/book`} />}>
              {t('home.cta')}
            </Button>
          )}
        </div>
        <HearthScene className="min-h-80" />
      </section>
      {claims && (
        <div className="relative -mt-16 px-6 md:px-12">
          <BookTableForm
            restaurantId={env.defaultRestaurantId}
            customerId={claims.customerId}
            className="max-w-none flex-row flex-wrap items-end rounded-control bg-card p-6 shadow-raised"
          />
        </div>
      )}
      <section aria-label={t('home.steps')} className="grid gap-6 px-6 py-16 md:grid-cols-3 md:px-12 md:py-24">
        {STEPS.map(({ piece, key }) => (
          <div key={key} className="flex flex-col gap-2.5 rounded-control bg-muted p-8">
            <Pottery piece={piece} />
            <h2 className="mt-2 font-display text-3xl italic">{t(`home.step.${key}.title`)}</h2>
            <p className="text-muted-foreground">{t(`home.step.${key}.text`)}</p>
          </div>
        ))}
      </section>
      <section aria-label={t('home.motto.label')} className="relative bg-primary text-primary-foreground">
        <p className="max-w-4xl px-6 pt-16 pb-32 font-display text-5xl leading-none md:px-12 lg:text-7xl">
          {t('home.motto.1')}
          <br />
          <em>{t('home.motto.2')}</em>
        </p>
        <Picadillo className="absolute inset-x-0 bottom-0" />
      </section>
    </>
  );
}
