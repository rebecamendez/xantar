import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { isManagerOf, readClaims, staffRestaurantId } from '@/shared/auth/claims';
import { useToken } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/atoms/button';
import { Logo } from '@/shared/ui/atoms/logo';

import { LanguageSwitch } from './language-switch';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader(): React.JSX.Element {
  const { t } = useTranslation();
  const token = useToken();
  const claims = token ? readClaims(token) : null;
  const signedIn = claims !== null;
  const staffId = claims ? staffRestaurantId(claims, env.defaultRestaurantId) : null;
  const isStaff = staffId !== null;
  const isManager = claims !== null && staffId !== null && isManagerOf(claims, staffId);
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
      <Link
        to="/"
        className="rounded-control no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Logo name={t('app.title')} className="text-3xl" />
      </Link>
      <nav aria-label={t('nav.label')} className="flex flex-wrap items-center gap-2">
        {signedIn && (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/my-reservations" />}>
            {t('nav.reservations')}
          </Button>
        )}
        {isStaff && (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/staff/reservations" />}>
            {t('nav.staff')}
          </Button>
        )}
        {isManager && (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/staff/setup" />}>
            {t('nav.setup')}
          </Button>
        )}
        <LanguageSwitch />
        <ThemeToggle />
        <Button size="sm" nativeButton={false} render={<Link to={`/restaurants/${env.defaultRestaurantId}/book`} />}>
          {t('nav.book')}
        </Button>
      </nav>
    </header>
  );
}
