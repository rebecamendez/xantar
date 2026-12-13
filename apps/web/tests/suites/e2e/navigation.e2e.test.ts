import { expect, test } from '../../fixtures/e2e';

test.describe('Navigation', () => {
  test.describe('given the customer is at home', () => {
    test.beforeEach(async ({ appPage }) => {
      await appPage.goHome();
    });

    test.describe('when they follow the link to book in the header', () => {
      test('should reach the book a table page', async ({ appPage, bookTablePage }) => {
        await appPage.bookATable();

        await expect(bookTablePage.title).toHaveText('Book a table');
      });
    });
  });

  test.describe('given a path that does not exist', () => {
    test.describe('when the customer opens it', () => {
      test('should say it could not find the page', async ({ appPage, notFoundPage }) => {
        await appPage.open('/nowhere');

        await expect(notFoundPage.title).toHaveText('We could not find that page');
      });
    });
  });
});
