import { expect, test } from '@playwright/test';
import { ShiftPage } from './shiftPage';

test.beforeEach(async ({ page }) => {
  await new ShiftPage(page).open();
});

test('adds a shift and counts its hours', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00', end: '17:30' });

  await expect(app.error).toBeEmpty();
  await expect(app.shifts).toHaveCount(1);
  await expect(app.shifts.first()).toContainText('Olena · 2026-12-21 · 09:00–17:30 · 8.50 h');
  await expect(app.hoursOf('Olena')).toHaveText('8.50');
  await expect(page.getByLabel('Employee')).toBeFocused();
});

test('refuses a shift with missing fields and keeps the input', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00' });

  await expect(app.error).toHaveText('Fill in employee, date, start and end.');
  await expect(app.shifts).toHaveCount(0);
  await expect(page.getByLabel('Employee')).toHaveValue('Olena');
});

test('refuses a shift that starts and ends at the same time', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00', end: '09:00' });
  await expect(app.error).toHaveText('Start and end cannot be the same time.');
  await expect(app.shifts).toHaveCount(0);
});

test('an overnight shift counts the hours after midnight', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Taras', date: '2026-12-21', start: '22:00', end: '06:00' });

  await expect(app.shifts.first()).toContainText('22:00–06:00 · 8 h');
  await expect(app.hoursOf('Taras')).toHaveText('8');
});

test('refuses a shift that overlaps one the same person already has', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00', end: '17:00' });
  await app.add({ employee: 'olena', date: '2026-12-21', start: '16:00', end: '20:00' });

  await expect(app.error).toHaveText('olena already has a shift 09:00–17:00 on 2026-12-21.');
  await expect(app.shifts).toHaveCount(1);
});

test('an overnight shift blocks an early shift on the next day', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Taras', date: '2026-12-21', start: '22:00', end: '06:00' });
  await app.add({ employee: 'Taras', date: '2026-12-22', start: '05:00', end: '09:00' });

  await expect(app.error).toContainText('already has a shift 22:00–06:00');
  await expect(app.shifts).toHaveCount(1);
});

test('back-to-back shifts and other people are allowed', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '06:00', end: '14:00' });
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '14:00', end: '18:00' });
  await app.add({ employee: 'Taras', date: '2026-12-21', start: '08:00', end: '12:00' });

  await expect(app.error).toBeEmpty();
  await expect(app.shifts).toHaveCount(3);
  await expect(app.hoursOf('Olena')).toHaveText('12');
  await expect(app.hoursOf('Taras')).toHaveText('4');
});

test('shifts survive a reload', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00', end: '13:00' });
  await page.reload();

  await expect(app.shifts).toHaveCount(1);
  await expect(app.hoursOf('Olena')).toHaveText('4');
});

test('deleting a shift updates the totals', async ({ page }) => {
  const app = new ShiftPage(page);
  await app.add({ employee: 'Olena', date: '2026-12-21', start: '09:00', end: '13:00' });
  await app.add({ employee: 'Olena', date: '2026-12-22', start: '09:00', end: '11:00' });
  await expect(app.hoursOf('Olena')).toHaveText('6');

  await page.getByRole('button', { name: 'Delete shift of Olena on 2026-12-21 09:00' }).click();
  await expect(app.shifts).toHaveCount(1);
  await expect(app.hoursOf('Olena')).toHaveText('2');
});

test('a corrupted saved state does not break the page', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('shift-log.v1', '{not json'));
  await page.reload();
  await expect(page.getByText('No shifts yet.')).toBeVisible();
});
