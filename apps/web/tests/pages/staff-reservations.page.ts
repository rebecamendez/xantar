import type { Locator, Page } from '@playwright/test';

/** The day reservations page of staff, written for the base language, English. */
export class StaffReservationsPage {
  public readonly title: Locator;
  public readonly alert: Locator;
  public readonly empty: Locator;
  private readonly main: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole('main');
    this.title = page.getByRole('heading', { level: 1 });
    this.alert = page.getByRole('alert');
    this.empty = page.getByRole('status');
  }

  /** The browser's clock, fixed before the page opens: the page reads which reservations have started from it. */
  public async setClock(time: Date): Promise<void> {
    await this.page.clock.setFixedTime(time);
  }

  public card(customer: string): Locator {
    return this.main.getByRole('article').filter({ hasText: customer });
  }

  public async markNoShow(customer: string): Promise<void> {
    await this.card(customer).getByRole('button', { name: 'Mark as no-show' }).click();
    await this.card(customer).getByRole('button', { name: 'Yes, mark as no-show' }).click();
  }

  public async goThroughTheHeader(): Promise<void> {
    await this.page.getByRole('banner').getByRole('button', { name: 'Day reservations' }).click();
  }
}
