import type { Locator, Page } from '@playwright/test';

/** The home page: its title and the form to book a table, under the cover. */
export class HomePage {
  public readonly title: Locator;
  public readonly status: Locator;
  private readonly date: Locator;
  private readonly bookButton: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    this.status = page.getByRole('status');
    this.date = page.getByLabel('Date', { exact: true });
    this.bookButton = page.getByRole('main').getByRole('button', { name: 'Book', exact: true });
  }

  public async book(date: string): Promise<void> {
    await this.date.fill(date);
    await this.bookButton.click();
  }
}
