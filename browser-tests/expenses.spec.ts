import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { button, ENTRIES, fill, kept, open, row, test, total } from './helpers.ts';

test('add an expense, and it is still there after closing the site', async ({ page }) => {
  await open(page);
  await expect(total(page)).toHaveText('$0.00');
  await expect(page.getByText('Nothing here yet.')).toBeVisible();

  await button(page, 'Add an expense').click();
  await expect(page.getByLabel('Amount')).toBeFocused();
  await expect(page.getByLabel('Day')).toHaveValue('2026-06-18');
  await page.keyboard.type('12.5');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('What was it for?')).toBeFocused();
  await page.keyboard.type('Lunch');
  await page.keyboard.press('Enter');

  await expect(total(page)).toHaveText('$12.50');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(row(page, 'Lunch')).toContainText('$12.50');

  await page.goto('about:blank');
  await page.goto('./');
  await expect(total(page)).toHaveText('$12.50');
  await expect(row(page, 'Lunch')).toBeVisible();
});

test('the last 7 days and all, each with its total', async ({ page }) => {
  await open(page, ENTRIES);
  await expect(total(page)).toHaveText('$166.72');
  await expect(page.locator('.row')).toHaveCount(6);
  await expect(page.locator('.list h2 > :first-child')).toHaveText(['Today', 'Yesterday', 'Mon, Jun 15', 'Sat, Jun 13']);

  await button(page, 'All').click();
  await expect(total(page)).toHaveText('$474.59');
  await expect(page.getByText('Spent since Apr 27')).toBeVisible();
  await expect(page.locator('.list h2')).toHaveText(['June 2026$282.99', 'May 2026$190.35', 'April 2026$1.25']);

  // The choice is remembered.
  await page.reload();
  await expect(total(page)).toHaveText('$474.59');
});

test('change an expense', async ({ page }) => {
  await open(page, ENTRIES);
  await row(page, 'Groceries').click();
  await expect(page.getByLabel('Amount')).toHaveValue('63.18');
  await expect(page.getByLabel('What was it for?')).toHaveValue('Groceries');
  await fill(page, { amount: '60', what: 'Groceries for the week', date: '2026-06-17' });
  await button(page, 'Save changes').click();
  await expect(row(page, 'Groceries for the week')).toContainText('$60.00');
  await expect(total(page)).toHaveText('$163.54');
  expect(await kept(page)).toHaveLength(ENTRIES.length);

  await row(page, 'Lunch').click();
  await fill(page, { amount: '999' });
  await button(page, 'Cancel').click();
  await expect(row(page, 'Lunch')).toContainText('$12.60');
});

test('delete an expense, and undo it', async ({ page }) => {
  await open(page, ENTRIES);
  await row(page, 'Bus pass').click();
  await button(page, 'Delete this expense').click();
  await expect(total(page)).toHaveText('$144.72');
  await expect(row(page, 'Bus pass')).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(row(page, 'Bus pass')).toBeVisible();
  await expect(total(page)).toHaveText('$166.72');

  await row(page, 'Bus pass').click();
  await button(page, 'Delete this expense').click();
  await expect(row(page, 'Bus pass')).toHaveCount(0);
  await page.reload();
  await expect(total(page)).toHaveText('$144.72');
  // Still on the site, one step back from nowhere.
  expect(page.url()).toContain('/expense-tracker/');
});

test('an older expense shows under All right away', async ({ page }) => {
  await open(page, ENTRIES);
  await button(page, 'Add an expense').click();
  await fill(page, { amount: '$1,200', what: 'New tires', date: '2026-03-02' });
  await button(page, 'Add it').click();
  await expect(row(page, 'New tires')).toBeInViewport();
  await expect(row(page, 'New tires')).toContainText('Mon, Mar 2');
  await expect(total(page)).toHaveText('$1,674.59');
});

test('says what is missing, next to where it goes', async ({ page }) => {
  await open(page, [], '#/add');
  await button(page, 'Add it').click();
  await expect(page.getByText('Type an amount, like 12.50.')).toBeVisible();
  await expect(page.getByText('Say what it was for.')).toBeVisible();
  await expect(page.getByLabel('Amount')).toBeFocused();
  await fill(page, { amount: 'ten', what: 'Lunch', date: '' });
  await button(page, 'Add it').click();
  await expect(page.getByText('Type an amount, like 12.50.')).toBeVisible();
  await expect(page.getByText('Say what it was for.')).toHaveCount(0);
  await expect(page.getByText('Pick the day.')).toBeVisible();
  await fill(page, { amount: '10', date: '2026-06-18' });
  await button(page, 'Add it').click();
  await expect(total(page)).toHaveText('$10.00');
  expect(await kept(page)).toHaveLength(1);
});

test('the Back button closes a screen and keeps the place in the list', async ({ page }) => {
  const many = Array.from({ length: 60 }, (_, i) => ({ date: '2026-06-17', what: `Thing ${i}`, cents: 100 + i }));
  await open(page, many);
  await row(page, 'Thing 45').scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(200);
  await row(page, 'Thing 45').click();
  await expect(page.getByLabel('Amount')).toHaveValue('1.45');
  await page.goBack();
  await expect(row(page, 'Thing 45')).toBeInViewport();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(60);
});

test('save a backup, lose everything, and bring it back', async ({ page }, info) => {
  await open(page, ENTRIES);
  await button(page, 'Backup').click();
  const wait = page.waitForEvent('download');
  await button(page, 'Save a backup').click();
  const download = await wait;
  expect(download.suggestedFilename()).toBe('expenses-2026-06-18.csv');
  const file = info.outputPath('backup.csv');
  await download.saveAs(file);
  expect((await readFile(file, 'utf8')).split('\r\n')).toHaveLength(ENTRIES.length + 2);
  await expect(page.getByText('12 expenses went to your downloads')).toBeVisible();

  const choose = page.getByLabel('Choose a file');
  await choose.setInputFiles(file);
  await expect(page.getByText('Nothing new to add. 12 were here already.')).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  await page.goto('./#/backup');
  await expect(button(page, 'Save a backup')).toBeDisabled();
  await choose.setInputFiles(file);
  await expect(page.locator('.note')).toHaveText('12 expenses added.');
  await button(page, 'Back').click();
  await expect(total(page)).toHaveText('$166.72');
  expect((await kept(page)).map(({ date, what, cents }) => ({ date, what, cents })).sort((a, b) => a.cents - b.cents)).toEqual([...ENTRIES].sort((a, b) => a.cents - b.cents));
});

test('a file that is no backup changes nothing, and a bad line is named', async ({ page }) => {
  await open(page, ENTRIES, '#/backup');
  const choose = page.getByLabel('Choose a file');
  await choose.setInputFiles({ name: 'photo.csv', mimeType: 'text/csv', buffer: Buffer.from([0xff, 0xd8, 0xff, 0, 1, 2]) });
  await expect(page.getByText('That file isn’t a backup from here.')).toBeVisible();
  expect(await kept(page)).toHaveLength(ENTRIES.length);

  await choose.setInputFiles({ name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('Date,Description,Amount\n6/1/2026,Rent for a boat,"$1,050.00"\nsoon,Nothing,1\n') });
  await expect(page.locator('.note')).toHaveText('1 expense added. One line couldn’t be read: 3.');
  await button(page, 'Undo').click();
  expect(await kept(page)).toHaveLength(ENTRIES.length);
});

test('two tabs keep each other’s expenses', async ({ page, context }) => {
  await open(page, ENTRIES);
  const other = await context.newPage();
  await other.clock.install({ time: new Date('2026-06-18T16:00:00Z') });
  await other.goto('./');
  await button(other, 'Add an expense').click();
  await fill(other, { amount: '1', what: 'From the other tab' });
  await button(other, 'Add it').click();
  await expect(row(page, 'From the other tab')).toBeVisible();
  await button(page, 'Add an expense').click();
  await fill(page, { amount: '2', what: 'From this tab' });
  await button(page, 'Add it').click();
  await expect(row(other, 'From this tab')).toBeVisible();
  expect(await kept(page)).toHaveLength(ENTRIES.length + 2);
});

test('says so when the browser keeps nothing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError'); } });
  });
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('doesn’t let the site keep anything');
  await button(page, 'Add an expense').click();
  await fill(page, { amount: '3', what: 'Snack' });
  await button(page, 'Add it').click();
  await expect(total(page)).toHaveText('$3.00');
});

test('damaged data is set aside, never written over', async ({ page }) => {
  await open(page);
  await page.evaluate(() => localStorage.setItem('expense-tracker', '{"expenses":[{"id"'));
  await page.reload();
  await expect(total(page)).toHaveText('$0.00');
  expect(await page.evaluate(() => localStorage.getItem('expense-tracker-damaged'))).toBe('{"expenses":[{"id"');
});

test('opens with no signal after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chrome’s engine can be cut off from the network here');
  await open(page, ENTRIES);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(total(page)).toHaveText('$166.72');
  await expect.poll(() => page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible Next"'))).toBe(true);
});
