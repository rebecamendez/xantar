import type { Locator, Page } from '@playwright/test';

/** The book a table page, written for the base language, English. The other languages have their own test. */
export class BookTablePage {
  public readonly title: Locator;
  public readonly bookButton: Locator;
  public readonly alert: Locator;
  public readonly status: Locator;
  private readonly date: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    this.bookButton = page.getByRole('main').getByRole('button');
    this.alert = page.getByRole('alert');
    this.status = page.getByRole('status');
    this.date = page.getByLabel('Date', { exact: true });
  }

  public async pickDate(date: string): Promise<void> {
    await this.date.fill(date);
  }

  public async book(): Promise<void> {
    await this.bookButton.click();
  }
}
