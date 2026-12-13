import AxeBuilder from '@axe-core/playwright';

import { RESERVATION_CONFIRMED, SATURDAY } from '../../data/reservations.data';
import { expect, test } from '../../fixtures/e2e';

test.beforeEach(async ({ bookTablePage }) => {
  await bookTablePage.pickDate(SATURDAY);
});

test.describe('Book a table page', () => {
  test.describe('given a free table', () => {
    test.describe('when the customer books', () => {
      test('should show the table', async ({ bookTablePage, network }) => {
        network.use(RESERVATION_CONFIRMED);

        await bookTablePage.book();

        await expect(bookTablePage.status).toHaveText('Booked: table T3 on June 15, 2030 at 21:00');
      });
    });
  });

  test.describe('given the page is open', () => {
    test.describe('when it is scanned for accessibility', () => {
      test('should have no violations', async ({ page }) => {
        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
