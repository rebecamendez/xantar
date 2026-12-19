import { CANCEL_DAY, CANCEL_DAY_LABEL } from '../../data/days';
import { expect, test } from '../../fixtures/system';

test.describe('My reservations page against the real API', () => {
  test.describe('given a table booked for an open day', () => {
    test.describe('when the customer cancels it from their reservations', () => {
      test('should show it cancelled', async ({ bookTablePage, myReservationsPage }) => {
        await bookTablePage.pickDate(CANCEL_DAY);
        await bookTablePage.book();
        await expect(bookTablePage.status).toContainText('Booked');

        await myReservationsPage.goThroughTheHeader();
        await expect(await myReservationsPage.reservationOnLoaded(CANCEL_DAY_LABEL)).toContainText('Confirmed');
        await myReservationsPage.cancelOn(CANCEL_DAY_LABEL);

        await expect(myReservationsPage.reservationOn(CANCEL_DAY_LABEL)).toContainText('Cancelled');
      });
    });
  });
});
