import { test as base } from '@playwright/test';

import { AppPage } from '../pages/app.page';
import { BookTablePage } from '../pages/book-table.page';
import { HomePage } from '../pages/home.page';
import { MyReservationsPage } from '../pages/my-reservations.page';
import { NotFoundPage } from '../pages/not-found.page';

interface Pages {
  readonly appPage: AppPage;
  readonly bookTablePage: BookTablePage;
  readonly homePage: HomePage;
  readonly myReservationsPage: MyReservationsPage;
  readonly notFoundPage: NotFoundPage;
}

/** Every test gets its page objects as fixtures, so a test never writes a locator. */
export const test = base.extend<Pages>({
  appPage: async ({ page }, use) => {
    await use(new AppPage(page));
  },
  bookTablePage: async ({ page }, use) => {
    await use(new BookTablePage(page));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  myReservationsPage: async ({ page }, use) => {
    await use(new MyReservationsPage(page));
  },
  notFoundPage: async ({ page }, use) => {
    await use(new NotFoundPage(page));
  },
});

export { expect } from '@playwright/test';
