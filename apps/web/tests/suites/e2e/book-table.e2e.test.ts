import AxeBuilder from '@axe-core/playwright';

import { RESERVATION_CONFIRMED, RESTAURANT_CLOSED, SATURDAY, TABLE_FREE } from '../../data/reservations.data';
import { expect, test } from '../../fixtures/e2e';

test.describe('Book a table page', () => {
  test.describe('given a free table', () => {
    test.describe('when the customer books', () => {
      test('should show the table', async ({ bookTablePage, network }) => {
        network.use(TABLE_FREE, RESERVATION_CONFIRMED);
        await bookTablePage.pickDate(SATURDAY);

        await bookTablePage.book();

        await expect(bookTablePage.status).toHaveText('Booked: table T3 on June 15, 2030 at 21:00');
      });
    });
  });

  test.describe('given the restaurant is closed then', () => {
    test.describe('when the customer picks the date', () => {
      test('should say why and not let them book', async ({ bookTablePage, network }) => {
        network.use(RESTAURANT_CLOSED);

        await bookTablePage.pickDate(SATURDAY);

        await expect(bookTablePage.status).toHaveText('The restaurant is closed at that time.');
        await expect(bookTablePage.bookButton).toBeDisabled();
      });
    });
  });

  test.describe('given the page is open', () => {
    test.describe('when it is scanned for accessibility', () => {
      test('should have no violations', async ({ page, bookTablePage, network }) => {
        network.use(TABLE_FREE);
        await bookTablePage.pickDate(SATURDAY);
        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
