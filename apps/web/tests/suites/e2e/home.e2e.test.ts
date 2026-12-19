import AxeBuilder from '@axe-core/playwright';

import { RESERVATION_CONFIRMED, SATURDAY, TABLE_FREE } from '../../data/reservations.data';
import { expect, test } from '../../fixtures/e2e';

test.describe('Home page', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.open();
  });

  test.describe('given the customer goes home', () => {
    test.describe('when the page opens', () => {
      test('should welcome them', async ({ homePage }) => {
        await expect(homePage.title).toHaveAccessibleName('The pot is already on the fire.');
      });

      test('should book a free table from the form under the cover', async ({ homePage, network }) => {
        network.use(TABLE_FREE, RESERVATION_CONFIRMED);

        await homePage.book(SATURDAY);

        await expect(homePage.status).toHaveText('Booked: table T3 on June 15, 2030 at 21:00');
      });

      test('should have no accessibility violations', async ({ homePage, page }) => {
        await expect(homePage.title).toBeVisible();
        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
