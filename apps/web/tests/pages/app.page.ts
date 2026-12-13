import type { Locator, Page } from '@playwright/test';

/** What every page shares: the header, with the navigation. */
export class AppPage {
  private readonly nav: Locator;

  constructor(private readonly page: Page) {
    this.nav = page.getByRole('banner').getByRole('navigation');
  }

  public async open(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  public async goHome(): Promise<void> {
    await this.nav.getByRole('link', { name: 'Home' }).click();
  }

  /** Makes the API see a token it refuses, whatever the web holds. */
  public async sendRejectedToken(): Promise<void> {
    await this.page.route('**/api/**', (route) =>
      route.continue({ headers: { ...route.request().headers(), authorization: 'Bearer rejected' } }),
    );
  }
}
