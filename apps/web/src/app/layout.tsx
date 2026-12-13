import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';

import { env } from '@/shared/config/env';
import { Logo } from '@/shared/ui/atoms/logo';

import { ThemeToggle } from './theme-toggle';

export function Layout(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 p-6">
      <header className="flex items-end justify-between gap-4">
        <div className="flex items-baseline gap-4">
          <Logo name={t('app.title')} className="text-3xl" />
          <nav aria-label={t('nav.label')} className="flex gap-4 text-sm">
            <NavLink to="/" end className="underline">
              {t('nav.home')}
            </NavLink>
            <NavLink to={`/restaurants/${env.defaultRestaurantId}/book`} className="underline">
              {t('nav.book')}
            </NavLink>
          </nav>
        </div>
        <ThemeToggle />
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
