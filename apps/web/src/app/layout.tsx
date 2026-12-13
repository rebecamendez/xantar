import { Outlet } from 'react-router';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { SiteNotice } from './site-notice';

export function Layout(): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNotice />
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 p-6">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
