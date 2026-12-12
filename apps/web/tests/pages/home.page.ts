import type { Locator, Page } from '@playwright/test';

export class HomePage {
  public readonly title: Locator;
  public readonly bookTableLink: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    this.bookTableLink = page.getByRole('main').getByRole('link', { name: 'Book a table' });
  }

  public async bookATable(): Promise<void> {
    await this.bookTableLink.click();
  }
}
