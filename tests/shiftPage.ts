import { expect, type Locator, type Page } from '@playwright/test';

export type Shift = { employee: string; date: string; start: string; end: string };

// Page object: the tests talk about shifts, not about selectors.
export class ShiftPage {
  readonly error: Locator;
  readonly shifts: Locator;
  readonly report: Locator;

  constructor(readonly page: Page) {
    this.error = page.getByRole('alert');
    this.shifts = page.getByRole('list', { name: 'Shifts' }).getByRole('listitem');
    this.report = page.getByRole('table');
  }

  async open() {
    await this.page.goto('/');
    await expect(this.page.getByRole('heading', { name: 'Shift log' })).toBeVisible();
  }

  async add(s: Partial<Shift>) {
    if (s.employee !== undefined) await this.page.getByLabel('Employee').fill(s.employee);
    if (s.date !== undefined) await this.page.getByLabel('Date').fill(s.date);
    if (s.start !== undefined) await this.page.getByLabel('Start').fill(s.start);
    if (s.end !== undefined) await this.page.getByLabel('End').fill(s.end);
    await this.page.getByRole('button', { name: 'Add shift' }).click();
  }

  hoursOf(employee: string): Locator {
    return this.report.getByRole('row', { name: new RegExp(`^${employee}\\b`) }).getByRole('cell').nth(1);
  }
}
