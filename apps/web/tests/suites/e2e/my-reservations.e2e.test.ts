import AxeBuilder from '@axe-core/playwright';

import {
  CANCEL_TOO_LATE,
  MY_RESERVATIONS,
  NO_RESERVATIONS,
  reservationsThatCancel,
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

        await expect(myReservationsPage.upcoming).toHaveCount(0);
        await expect(myReservationsPage.past.getByText('Cancelled')).toHaveCount(2);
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

        await expect(myReservationsPage.empty).toHaveText('You have no reservations yet.');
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
