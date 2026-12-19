import AxeBuilder from '@axe-core/playwright';

import {
  DAY_RESERVATIONS,
  dayThatMarks,
  MARK_TOO_EARLY,
  NO_DAY_RESERVATIONS,
  STAFF_NOW,
} from '../../data/reservations.data';
import { STAFF_RESERVATIONS_PATH } from '../../data/routes';
import { expect, test } from '../../fixtures/e2e';

test.describe('Day reservations page', () => {
  test.describe('given a reservation that started 25 minutes ago', () => {
    test.describe('when staff mark it as a no-show', () => {
      test('should show it as a no-show', async ({ appPage, staffReservationsPage, network }) => {
        network.use(...dayThatMarks());
        await staffReservationsPage.setClock(STAFF_NOW);
        await appPage.open(STAFF_RESERVATIONS_PATH);

        await staffReservationsPage.markNoShow('Ana García');

        await expect(staffReservationsPage.card('Ana García')).toContainText('No-show');
        await expect(staffReservationsPage.card('Ana García')).toContainText('It already counts against the customer.');
      });
    });
  });

  test.describe('given the API says it is too early', () => {
    test.describe('when staff mark it', () => {
      test('should tell them', async ({ appPage, staffReservationsPage, network }) => {
        network.use(DAY_RESERVATIONS, MARK_TOO_EARLY);
        await staffReservationsPage.setClock(STAFF_NOW);
        await appPage.open(STAFF_RESERVATIONS_PATH);

        await staffReservationsPage.markNoShow('Ana García');

        await expect(staffReservationsPage.alert).toHaveText('It is too early: the reservation has not started yet.');
      });
    });
  });

  test.describe('given a day with no reservations', () => {
    test.describe('when the page opens', () => {
      test('should say so', async ({ appPage, staffReservationsPage, network }) => {
        network.use(NO_DAY_RESERVATIONS);
        await staffReservationsPage.setClock(STAFF_NOW);

        await appPage.open(STAFF_RESERVATIONS_PATH);

        await expect(staffReservationsPage.empty).toHaveText('There are no reservations on this day.');
      });
    });
  });

  test.describe('given the header', () => {
    test.describe('when staff follow Day reservations', () => {
      test('should open the page', async ({ staffReservationsPage, network }) => {
        network.use(DAY_RESERVATIONS);

        await staffReservationsPage.goThroughTheHeader();

        await expect(staffReservationsPage.title).toHaveText('Day reservations');
      });
    });
  });

  test.describe('given the page is open', () => {
    test.describe('when it is scanned for accessibility', () => {
      test('should have no violations', async ({ appPage, page, staffReservationsPage, network }) => {
        network.use(DAY_RESERVATIONS);
        await staffReservationsPage.setClock(STAFF_NOW);
        await appPage.open(STAFF_RESERVATIONS_PATH);
        await expect(staffReservationsPage.card('Xoán Pérez')).toBeVisible();

        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
