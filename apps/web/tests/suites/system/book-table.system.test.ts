import { CLOSED_DAY, RUN_DAY } from '../../data/days';
import { expect, test } from '../../fixtures/system';

test.describe('Book a table page against the real API', () => {
  test.describe('given an open day', () => {
    test.describe('when the customer books', () => {
      test('should get a table', async ({ bookTablePage }) => {
        await bookTablePage.pickDate(RUN_DAY);

        await bookTablePage.book();

        await expect(bookTablePage.status).toContainText(/Booked: table \w+ on .+ at 21:00/);
      });
    });
  });

  test.describe('given a day the restaurant is closed', () => {
    test.describe('when the customer picks it', () => {
      test('should explain it before reserving', async ({ bookTablePage }) => {
        await bookTablePage.pickDate(CLOSED_DAY);

        await expect(bookTablePage.status).toHaveText('The restaurant is closed at that time.');
        await expect(bookTablePage.bookButton).toBeDisabled();
      });
    });
  });

  test.describe('given a token the API rejects', () => {
    test.describe('when the customer books', () => {
      test('should ask them to sign in again', async ({ appPage, bookTablePage }) => {
        await appPage.sendRejectedToken();
        await bookTablePage.pickDate(RUN_DAY);

        await bookTablePage.book();

        await expect(bookTablePage.alert).toHaveText('Your session is not valid. Please sign in again.');
      });
    });
  });
});

test.describe('Design system', () => {
  test.describe('given the app is built', () => {
    test.describe('when /storybook/ is opened', () => {
      test('should be published next to the app', async ({ page }) => {
        await page.goto('/storybook/');

        await expect(page).toHaveTitle(/Storybook/);
      });
    });
  });
});
