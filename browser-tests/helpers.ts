import { expect, type Page, test as base } from '@playwright/test';

/** Noon on a Thursday, in the time zone of the tests. */
export const NOW = new Date('2026-06-18T16:00:00Z');

export interface Entry {
  date: string;
  what: string;
  cents: number;
}

/** Made-up expenses of a made-up person. */
export const ENTRIES: Entry[] = [
  { date: '2026-06-18', what: 'Coffee and a bagel', cents: 745 },
  { date: '2026-06-18', what: 'Groceries', cents: 6318 },
  { date: '2026-06-17', what: 'Bus pass', cents: 2200 },
  { date: '2026-06-15', what: 'Birthday present for Sam', cents: 3499 },
  { date: '2026-06-15', what: 'Lunch', cents: 1260 },
  { date: '2026-06-13', what: 'Movie tickets', cents: 2650 },
  { date: '2026-06-06', what: 'Groceries', cents: 8127 },
  { date: '2026-06-02', what: 'Phone bill', cents: 3500 },
  { date: '2026-05-29', what: 'Running shoes', cents: 8995 },
  { date: '2026-05-21', what: 'Haircut', cents: 2800 },
  { date: '2026-05-09', what: 'Groceries', cents: 7240 },
  { date: '2026-04-27', what: 'Library fine', cents: 125 },
];

/** Every test fails on an error in the page, and on a request to anywhere else. */
export const test = base.extend<{ watch: void }>({
  watch: [
    async ({ page, baseURL }, use) => {
      const faults: string[] = [];
      page.on('pageerror', (e) => faults.push(`error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && faults.push(`console: ${m.text()}`));
      page.on('request', (r) => !r.url().startsWith(baseURL!) && !/^(?:blob|data):/.test(r.url()) && faults.push(`request: ${r.url()}`));
      await use();
      expect(faults).toEqual([]);
    },
    { auto: true },
  ],
});

export async function open(page: Page, entries: Entry[] = [], hash = ''): Promise<void> {
  await page.clock.install({ time: NOW });
  await page.goto('./');
  if (entries.length) {
    const expenses = entries.map((e, i) => ({ ...e, id: `e${i}`, at: NOW.getTime() - i }));
    await page.evaluate((kept) => localStorage.setItem('expense-tracker', kept), JSON.stringify({ expenses, changes: entries.length, backedUpAt: null }));
  }
  if (entries.length || hash) {
    await page.goto('about:blank');
    await page.goto(`./${hash}`);
  }
  await expect(page.getByRole('main')).toBeVisible();
}

export const total = (page: Page) => page.locator('.total');
export const row = (page: Page, what: string) => page.locator('.row', { hasText: what });
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const kept = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('expense-tracker') ?? '{"expenses":[]}') as { expenses: Entry[] }).expenses);

export async function fill(page: Page, e: { amount?: string; what?: string; date?: string }): Promise<void> {
  if (e.amount !== undefined) await page.getByLabel('Amount').fill(e.amount);
  if (e.what !== undefined) await page.getByLabel('What was it for?').fill(e.what);
  if (e.date !== undefined) await page.getByLabel('Day').fill(e.date);
}
