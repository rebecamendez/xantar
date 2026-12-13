import type { Locator, Page } from '@playwright/test';

export class NotFoundPage {
  public readonly title: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
  }
}
