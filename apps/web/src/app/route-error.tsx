import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';

import { errorMessage } from '@/shared/i18n/error-message';

export function RouteError(): React.JSX.Element {
  const { t } = useTranslation();
  return <p role="alert">{errorMessage(useRouteError(), t)}</p>;
}
