import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { BookTableForm } from '@/features/book-table/ui/book-table-form';
import { readClaims } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { ErrorText } from '@/shared/ui/atoms/error-text';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const { restaurantId } = useParams();
  const token = useToken();
  const claims = token ? readClaims(token) : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6 pb-22">
      <h1 className="font-display text-3xl">{t('book.title')}</h1>
      {restaurantId && claims ? (
        <BookTableForm restaurantId={restaurantId} customerId={claims.customerId} />
      ) : (
        <ErrorText>{t('error.status.401')}</ErrorText>
      )}
    </div>
  );
}
