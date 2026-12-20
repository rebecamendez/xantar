import type { Locator, Page } from '@playwright/test';

/** The shifts and tables page of a manager, written for the base language, English. */
export class RestaurantSetupPage {
  public readonly title: Locator;
  public readonly alert: Locator;
  private readonly main: Locator;

  constructor(page: Page) {
    this.main = page.getByRole('main');
    this.title = page.getByRole('heading', { level: 1 });
    this.alert = page.getByRole('alert');
  }

  public shift(range: string, day: string): Locator {
    return this.main.getByRole('button', { name: `Remove the ${range} shift on ${day}` });
  }

  public async addShift(day: string, closesAt: string): Promise<void> {
    await this.main.getByRole('button', { name: `Add shift on ${day}` }).click();
    await this.main.getByLabel('Closes').fill(closesAt);
    await this.main.getByRole('button', { name: 'Save shift' }).click();
  }

  public async addTable(code: string): Promise<void> {
    await this.main.getByRole('button', { name: 'Add table' }).click();
    await this.main.getByLabel('Code').fill(code);
    await this.main.getByRole('button', { name: 'Save table' }).click();
  }

  public async removeTable(code: string): Promise<void> {
    await this.main.getByRole('button', { name: `Remove table ${code}` }).click();
    await this.main.getByRole('button', { name: 'Yes, remove the table' }).click();
  }

  public table(code: string): Locator {
    return this.main.getByRole('button', { name: `Edit table ${code}` });
  }

  public get form(): Locator {
    return this.main.getByRole('form');
  }
}
