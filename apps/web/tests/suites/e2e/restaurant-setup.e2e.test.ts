import AxeBuilder from '@axe-core/playwright';

import {
  RESTAURANT_SETUP,
  RESTAURANT_WITHOUT_SHIFTS,
  SHIFT_ADDED,
  TABLE_ADDED,
  TABLE_HAS_RESERVATIONS,
} from '../../data/restaurant-setup.data';
import { RESTAURANT_SETUP_PATH } from '../../data/routes';
import { expect, test } from '../../fixtures/e2e';

test.describe('Shifts and tables page', () => {
  test.describe('given a restaurant with shifts and tables', () => {
    test.describe('when the page opens', () => {
      test('should show the week and the tables', async ({ appPage, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP);

        await appPage.open(RESTAURANT_SETUP_PATH);

        await expect(restaurantSetupPage.title).toHaveText('Shifts and tables');
        await expect(restaurantSetupPage.shift('13:00 – 16:00', 'Tuesday')).toBeVisible();
        await expect(restaurantSetupPage.table('T4')).toBeVisible();
      });
    });

    test.describe('when a manager adds a shift', () => {
      test('should close the form', async ({ appPage, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP, SHIFT_ADDED);
        await appPage.open(RESTAURANT_SETUP_PATH);

        await restaurantSetupPage.addShift('Monday', '16:00');

        await expect(restaurantSetupPage.form).toBeHidden();
      });
    });

    test.describe('when a manager adds a shift that closes before it opens', () => {
      test('should say so in the field', async ({ appPage, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP);
        await appPage.open(RESTAURANT_SETUP_PATH);

        await restaurantSetupPage.addShift('Monday', '12:30');

        await expect(restaurantSetupPage.alert).toHaveText('It must close after it opens.');
      });
    });

    test.describe('when a manager adds a table', () => {
      test('should close the form', async ({ appPage, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP, TABLE_ADDED);
        await appPage.open(RESTAURANT_SETUP_PATH);

        await restaurantSetupPage.addTable('T9');

        await expect(restaurantSetupPage.form).toBeHidden();
      });
    });

    test.describe('when a manager removes a table that has reservations to come', () => {
      test('should tell them', async ({ appPage, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP, TABLE_HAS_RESERVATIONS);
        await appPage.open(RESTAURANT_SETUP_PATH);

        await restaurantSetupPage.removeTable('T4');

        await expect(restaurantSetupPage.alert).toHaveText('It has reservations to come: move or cancel them first.');
      });
    });
  });

  test.describe('given a restaurant with no shifts', () => {
    test.describe('when the page opens', () => {
      test('should say that nobody can book', async ({ appPage, network, page }) => {
        network.use(RESTAURANT_WITHOUT_SHIFTS);

        await appPage.open(RESTAURANT_SETUP_PATH);

        await expect(page.getByText('There are no shifts yet')).toBeVisible();
      });
    });
  });

  test.describe('given the page is open', () => {
    test.describe('when it is scanned for accessibility', () => {
      test('should have no violations', async ({ appPage, page, restaurantSetupPage, network }) => {
        network.use(RESTAURANT_SETUP);
        await appPage.open(RESTAURANT_SETUP_PATH);
        await expect(restaurantSetupPage.table('T4')).toBeVisible();

        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
