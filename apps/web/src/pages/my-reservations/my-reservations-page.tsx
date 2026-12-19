import { useTranslation } from 'react-i18next';

import { MyReservations } from '@/features/my-reservations/ui/my-reservations';
import { readClaims } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { ErrorText } from '@/shared/ui/atoms/error-text';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const token = useToken();
  const claims = token ? readClaims(token) : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 pb-22">
      <h1>{t('reservations.title')}</h1>
      {claims ? (
        <>
          <p className="text-muted-foreground">{t('reservations.intro')}</p>
          <MyReservations />
        </>
      ) : (
        <ErrorText>{t('error.status.401')}</ErrorText>
      )}
    </div>
  );
}
