import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { BookTableForm } from '@/features/book-table/ui/book-table-form';
import { readClaims } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';

export function Component(): React.JSX.Element {
  const { t } = useTranslation();
  const { restaurantId } = useParams();
  const token = useToken();
  const claims = token ? readClaims(token) : null;

  if (!restaurantId || !claims) return <p role="alert">{t('error.status.401')}</p>;
  return <BookTableForm restaurantId={restaurantId} customerId={claims.customerId} />;
}
