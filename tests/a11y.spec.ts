import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ShiftPage } from './shiftPage';

test('no axe violations on the empty page and after an error', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.open();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await app.add({ employee: 'Olena' });
  await expect(app.error).not.toBeEmpty();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('the form works by keyboard alone', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.open();
  // Date and time inputs have segments that Tab also visits, so tab until the next field has focus.
  const tabTo = async (id: string) => {
    for (let i = 0; i < 6 && (await page.evaluate(() => document.activeElement?.id)) !== id; i++) {
      await page.keyboard.press('Tab');
    }
    expect(await page.evaluate(() => document.activeElement?.id)).toBe(id);
  };
  await page.getByLabel('Employee').focus();
  await page.keyboard.type('Olena');
  await tabTo('date');
  await page.keyboard.type('12212026');
  await tabTo('start');
  await page.keyboard.type('0900AM');
  await tabTo('end');
  await page.keyboard.type('0500PM');
  await page.keyboard.press('Enter');
  await expect(app.hoursOf('Olena')).toHaveText('8');
});

test('touch targets are at least 44px high', async ({ page }) => {
  await new ShiftPage(page).open();
  for (const el of await page.locator('input, button').all()) {
    const box = await el.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});
