import { expect, test } from '../../fixtures/e2e';

// The base language, English, is tested in every other file. Each other language is proven here once, and nothing else.
// Adding a language means adding a row.
const LANGUAGES = [
  {
    name: 'Spanish',
    code: 'ES' as const,
    locale: 'es-ES',
    title: 'Reservar mesa',
    bookButton: 'Reservar',
    homeTitle: 'A pota xa está no lume.',
  },
];

test.describe('Translations', () => {
  for (const { name, code, locale, title, bookButton, homeTitle } of LANGUAGES) {
    test.describe(`given the browser is in ${name}`, () => {
      test.use({ locale });

      test.describe('when the book a table page opens', () => {
        test('should show its texts in that language', async ({ bookTablePage }) => {
          await expect(bookTablePage.title).toHaveText(title);
          await expect(bookTablePage.bookButton).toHaveText(bookButton);
        });
      });

      test.describe('when the home page opens', () => {
        test('should show its texts in that language', async ({ appPage, homePage }) => {
          await appPage.open();

          await expect(homePage.title).toHaveAccessibleName(homeTitle);
        });
      });

      test.describe('when the page starts in English and they switch to the language', () => {
        test.use({ locale: 'en-US' });

        test('should show the home page in that language', async ({ appPage, homePage }) => {
          await appPage.open();
          await appPage.chooseLanguage(code);

          await expect(homePage.title).toHaveAccessibleName(homeTitle);
        });
      });
    });
  }
});
