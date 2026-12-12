import AxeBuilder from '@axe-core/playwright';

import { expect, test } from '../../fixtures/e2e';

test.describe('Home page', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goHome();
  });

  test.describe('given the customer goes home', () => {
    test.describe('when the page opens', () => {
      test('should welcome them', async ({ homePage }) => {
        await expect(homePage.title).toHaveText('Welcome to Xantar');
      });

      test('should have no accessibility violations', async ({ page }) => {
        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });
    });
  });
});
