import { useTranslation } from 'react-i18next';

import { RestaurantSetup } from '@/features/restaurant-setup/ui/restaurant-setup';
import { readClaims, staffRestaurantId } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { ErrorText } from '@/shared/ui/atoms/error-text';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const token = useToken();
  const claims = token ? readClaims(token) : null;
  const restaurantId = claims ? staffRestaurantId(claims, env.defaultRestaurantId) : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 pb-22">
      <h1>{t('setup.title')}</h1>
      {!claims && <ErrorText>{t('error.status.401')}</ErrorText>}
      {claims && !restaurantId && <ErrorText>{t('staff.noRestaurant')}</ErrorText>}
      {restaurantId && (
        <>
          <p className="text-muted-foreground">{t('setup.intro')}</p>
          <RestaurantSetup restaurantId={restaurantId} />
        </>
      )}
    </div>
  );
}
