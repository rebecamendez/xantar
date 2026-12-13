import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';

import { errorMessage } from '@/shared/i18n/error-message';
import { ErrorText } from '@/shared/ui/atoms/error-text';

export function RouteError(): React.JSX.Element {
  const { t } = useTranslation();
  return <ErrorText>{errorMessage(useRouteError(), t)}</ErrorText>;
}
