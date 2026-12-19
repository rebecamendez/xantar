import type { Locator, Page } from '@playwright/test';

/** What every page shares: the header, with the logo, the languages and the navigation. */
export class AppPage {
  private readonly header: Locator;

  constructor(private readonly page: Page) {
    this.header = page.getByRole('banner');
  }

  public async open(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  public async goHome(): Promise<void> {
    await this.header.getByRole('link', { name: 'Xantar' }).click();
  }

  public async bookATable(): Promise<void> {
    await this.header.getByRole('button', { name: 'Book a table' }).click();
  }

  public async chooseLanguage(name: 'ES' | 'EN'): Promise<void> {
    await this.header.getByRole('button', { name, exact: true }).click();
  }

  /** Makes the API see a token it refuses, whatever the web holds. */
  public async sendRejectedToken(): Promise<void> {
    await this.page.route('**/api/**', (route) =>
      route.continue({ headers: { ...route.request().headers(), authorization: 'Bearer rejected' } }),
    );
  }
}
