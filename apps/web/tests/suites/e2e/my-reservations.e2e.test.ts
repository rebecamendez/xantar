import AxeBuilder from '@axe-core/playwright';

import {
  CANCEL_TOO_LATE,
  MANY_RESERVATIONS,
  MY_RESERVATIONS,
  NO_RESERVATIONS,
  reservationsThatCancel,
  reservationsThatChange,
  SECOND_PAGE_FAILS_ONCE,
} from '../../data/reservations.data';
import { MY_RESERVATIONS_PATH } from '../../data/routes';
import { expect, test } from '../../fixtures/e2e';

test.describe('My reservations page', () => {
  test.describe('given an upcoming reservation', () => {
    test.describe('when the customer cancels it', () => {
      test('should show it cancelled', async ({ appPage, myReservationsPage, network }) => {
        network.use(...reservationsThatCancel());
        await appPage.open(MY_RESERVATIONS_PATH);

        await myReservationsPage.cancel();

        await expect(myReservationsPage.upcoming.getByText('Cancelled')).toBeVisible();
      });
    });
  });

  test.describe('given an upcoming reservation that can be changed', () => {
    test.describe('when the customer picks another time and party size', () => {
      test('should show it changed', async ({ appPage, myReservationsPage, network }) => {
        network.use(...reservationsThatChange());
        await appPage.open(MY_RESERVATIONS_PATH);

        await myReservationsPage.change('4', '21:30');

        await expect(myReservationsPage.upcoming.getByText('Done: your reservation has changed.')).toBeVisible();
        await expect(myReservationsPage.upcoming.getByText('Party of 4 · Dining room · Table T6')).toBeVisible();
      });
    });
  });

  test.describe('given the reservation starts too soon to cancel', () => {
    test.describe('when the customer cancels it', () => {
      test('should tell them it is too late', async ({ appPage, myReservationsPage, network }) => {
        network.use(MY_RESERVATIONS, CANCEL_TOO_LATE);
        await appPage.open(MY_RESERVATIONS_PATH);

        await myReservationsPage.cancel();

        await expect(myReservationsPage.alert).toHaveText('It is too late to cancel: please call the restaurant.');
      });
    });
  });

  test.describe('given no reservations', () => {
    test.describe('when the page opens', () => {
      test('should say so', async ({ appPage, myReservationsPage, network }) => {
        network.use(NO_RESERVATIONS);

        await appPage.open(MY_RESERVATIONS_PATH);

        await expect(myReservationsPage.empty).toHaveText('You have no upcoming reservations.');
      });
    });
  });

  test.describe('given more upcoming reservations than one page', () => {
    test.describe('when the end of the list comes into view', () => {
      test('should load the next page', async ({ appPage, myReservationsPage, network }) => {
        network.use(MANY_RESERVATIONS);

        await appPage.open(MY_RESERVATIONS_PATH);

        await expect(myReservationsPage.upcoming.getByRole('article')).toHaveCount(4);
      });
    });

    test.describe('when the customer asks for the past ones', () => {
      test('should load them as well, page by page', async ({ appPage, myReservationsPage, network }) => {
        network.use(MANY_RESERVATIONS);
        await appPage.open(MY_RESERVATIONS_PATH);

        await myReservationsPage.showPast();
        await expect(myReservationsPage.past.getByRole('article')).not.toHaveCount(0);
        await myReservationsPage.scrollToTheEnd();

        await expect(myReservationsPage.past.getByRole('article')).toHaveCount(3);
      });
    });
  });

  test.describe('given a page that fails to load', () => {
    test.describe('when the customer tries again', () => {
      test('should keep what was shown and then load it', async ({ appPage, myReservationsPage, network }) => {
        network.use(SECOND_PAGE_FAILS_ONCE);
        await appPage.open(MY_RESERVATIONS_PATH);
        await expect(myReservationsPage.loadMoreError).toContainText('We could not load more reservations');
        await expect(myReservationsPage.upcoming.getByRole('article')).toHaveCount(2);

        await myReservationsPage.retry();

        await expect(myReservationsPage.upcoming.getByRole('article')).toHaveCount(4);
        await expect(myReservationsPage.loadMoreError).toHaveCount(0);
      });
    });
  });

  test.describe('given the header', () => {
    test.describe('when the customer follows My reservations', () => {
      test('should open the page', async ({ myReservationsPage, network }) => {
        network.use(MY_RESERVATIONS);

        await myReservationsPage.goThroughTheHeader();

        await expect(myReservationsPage.title).toHaveText('My reservations');
      });
    });
  });

  test.describe('given the page is open', () => {
    test.describe('when it is scanned for accessibility', () => {
      test('should have no violations', async ({ appPage, page, myReservationsPage, network }) => {
        network.use(MY_RESERVATIONS);
        await appPage.open(MY_RESERVATIONS_PATH);
        await expect(myReservationsPage.upcoming).toBeVisible();

        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
