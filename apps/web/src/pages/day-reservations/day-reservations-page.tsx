import { useTranslation } from 'react-i18next';

import { DayReservations } from '@/features/day-reservations/ui/day-reservations';
import { readClaims, staffRestaurantId } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { ErrorText } from '@/shared/ui/atoms/error-text';

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${String(now.getFullYear())}-${month}-${String(now.getDate()).padStart(2, '0')}`;
}

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const token = useToken();
  const claims = token ? readClaims(token) : null;
  const restaurantId = claims ? staffRestaurantId(claims, env.defaultRestaurantId) : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 pb-22">
      <h1>{t('staff.title')}</h1>
      {!claims && <ErrorText>{t('error.status.401')}</ErrorText>}
      {claims && !restaurantId && <ErrorText>{t('staff.noRestaurant')}</ErrorText>}
      {restaurantId && (
        <>
          <p className="text-muted-foreground">{t('staff.intro')}</p>
          <DayReservations restaurantId={restaurantId} initialDate={today()} />
        </>
      )}
    </div>
  );
}
