import { expect, type Locator, type Page } from '@playwright/test';

/** The my reservations page, written for the base language, English. */
export class MyReservationsPage {
  public readonly title: Locator;
  public readonly upcoming: Locator;
  public readonly past: Locator;
  public readonly alert: Locator;
  public readonly empty: Locator;
  public readonly loadMoreError: Locator;
  private readonly main: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole('main');
    this.title = page.getByRole('heading', { level: 1 });
    this.upcoming = this.main.getByRole('region', { name: 'Upcoming' });
    this.past = this.main.getByRole('region', { name: 'Past' });
    this.alert = page.getByRole('alert');
    this.empty = this.main.getByText(/You have no (upcoming|past) reservations/);
    this.loadMoreError = this.main.getByRole('alert');
  }

  public async cancel(): Promise<void> {
    await this.main.getByRole('button', { name: 'Cancel' }).click();
  }

  /** The card of the reservation on a day, written as the page shows it, such as "January 2, 2032". */
  public reservationOn(day: string): Locator {
    return this.main.getByRole('article').filter({ hasText: day }).first();
  }

  /** On a database that keeps growing, a reservation may be several pages down: go to the end until it shows. */
  public async reservationOnLoaded(day: string): Promise<Locator> {
    const card = this.reservationOn(day);
    await expect
      .poll(async () => {
        await this.scrollToTheEnd();
        return card.isVisible();
      })
      .toBe(true);
    return card;
  }

  public async cancelOn(day: string): Promise<void> {
    await this.reservationOn(day).getByRole('button', { name: 'Cancel' }).click();
  }

  public async change(partySize: string, time: string): Promise<void> {
    await this.main.getByRole('button', { name: 'Change', exact: true }).click();
    await this.main.getByRole('button', { name: time }).click();
    await this.main.getByRole('combobox', { name: 'Party size' }).click();
    await this.page.getByRole('option', { name: partySize, exact: true }).click();
    await this.main.getByRole('button', { name: 'Save changes' }).click();
  }

  public async showPast(): Promise<void> {
    await this.main.getByRole('button', { name: 'Show past reservations' }).click();
  }

  /** The end of the page is what asks for the next one, so go there. */
  public async scrollToTheEnd(): Promise<void> {
    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
  }

  public async retry(): Promise<void> {
    await this.main.getByRole('button', { name: 'Try again' }).click();
  }

  public async goThroughTheHeader(): Promise<void> {
    await this.page.getByRole('banner').getByRole('button', { name: 'My reservations' }).click();
  }
}
