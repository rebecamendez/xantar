import { useTranslation } from 'react-i18next';

import { errorMessage } from '@/shared/i18n/error-message';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import { useRestaurantSetup } from '../api/use-restaurant-setup';
import { WeekShifts } from './week-shifts';
import { ZoneTables } from './zone-tables';

interface Props {
  readonly restaurantId: string;
}

export function RestaurantSetup({ restaurantId }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { setup, error } = useRestaurantSetup(restaurantId);

  if (error) return <ErrorText>{errorMessage(error, t)}</ErrorText>;
  if (!setup) return <p role="status">{t('setup.loading')}</p>;

  return (
    <>
      <p className="font-display text-3xl italic">{setup.name}</p>
      <section aria-label={t('setup.shifts')} className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">{t('setup.shifts')}</h2>
        <WeekShifts restaurantId={restaurantId} shifts={setup.shifts} timeZone={setup.timeZone} />
      </section>
      <section aria-label={t('setup.tables')} className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">{t('setup.tables')}</h2>
        <ZoneTables restaurantId={restaurantId} tables={setup.tables} />
      </section>
    </>
  );
}
