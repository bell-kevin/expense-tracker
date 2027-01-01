import { expect, type Page } from '@playwright/test';
import { button, ENTRIES, open, row, test } from './helpers.ts';

// The offline copy would hand out the stylesheet before the tests can enlarge it.
test.use({ serviceWorkers: 'block' });

/** Enlarges the letters and nothing else, as many phones do for people who set a larger text size. */
async function enlarge(page: Page, times: number): Promise<void> {
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch();
    const css = (await response.text())
      .replace(/font-size:([^;}]+)/g, (_, size: string) => `font-size:calc(${times} * (${size}))`)
      .replace(/(font:\d+ )([\d.]+)rem/g, (_, weight: string, size: string) => `${weight}${Number(size) * times}rem`);
    await route.fulfill({ response, body: css });
  });
}

/** Everything that runs off the side, is cut off by its own box, or is too small to tap. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const wide = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > wide) out.push(`page is ${document.documentElement.scrollWidth} wide in ${wide}`);
    for (const e of document.querySelectorAll<HTMLElement>('#root *')) {
      const box = e.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const name = `${e.tagName.toLowerCase()}.${e.className} "${(e.textContent ?? '').slice(0, 30)}"`;
      if (box.left < -0.5 || box.right > wide + 0.5) out.push(`off the side: ${name} ${Math.round(box.left)}..${Math.round(box.right)}`);
      const inline = getComputedStyle(e).display === 'inline';
      if (!inline && e.tagName !== 'INPUT' && e.scrollWidth > e.clientWidth + 1) out.push(`cut off sideways: ${name} ${e.scrollWidth} in ${e.clientWidth}`);
      if (!inline && !e.matches('input, h1, .total, .paper') && e.scrollHeight > e.clientHeight + 2) out.push(`cut off below: ${name} ${e.scrollHeight} in ${e.clientHeight}`);
      if (e.matches('input:not([type=file])') && box.height < parseFloat(getComputedStyle(e).fontSize) * 1.3) out.push(`field too low: ${name}`);
      if (e.matches('button:not(.small button), .other-button') && box.height < 43.5) out.push(`small to tap: ${name} ${Math.round(box.height)}`);
    }
    // Words in a row may touch nobody else's.
    for (const r of document.querySelectorAll('.row, .list h2:has(.cost)')) {
      const [a, b] = [r.querySelector('.what') ?? r.firstElementChild!, r.querySelector('.cost')!].map((x) => x.getBoundingClientRect());
      if (a!.right > b!.left + 0.5 && a!.bottom > b!.top + 2 && b!.bottom > a!.top + 2) out.push(`overlap in "${r.textContent}"`);
    }
    return out;
  });

const HARD = [
  ...ENTRIES,
  { date: '2026-06-16', what: 'Deposit on a boat with a very long description that needs several lines of its own', cents: 9_999_999_999 },
  { date: '2026-06-16', what: 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft', cents: 1234567 },
];

for (const times of [1, 1.56, 2]) {
  test(`every screen fits with letters ${times} times as large`, async ({ page }, info) => {
    if (times > 1) await enlarge(page, times);
    const check = async (name: string) => {
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const letters = await page.locator('.link').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(letters).toBeCloseTo(17 * times, 1);
      await page.screenshot({ path: `test-results/shots/${info.project.name}-${times}-${name}.png`, fullPage: true });
      expect(await faults(page), name).toEqual([]);
    };
    await open(page);
    await check('empty');
    await open(page, ENTRIES);
    await check('recent');
    await button(page, 'All').click();
    await check('all');
    await button(page, 'Add an expense').click();
    await button(page, 'Add it').click();
    await check('add-wrong');
    await button(page, 'Cancel').click();
    await button(page, 'Backup').click();
    await check('backup');
    await open(page, HARD);
    await check('hard');
    await row(page, 'Deposit on a boat').click();
    await check('change');
    await button(page, 'Delete this expense').click();
    await expect(button(page, 'Undo')).toBeVisible();
    await check('undo');
  });
}

test('light and dark follow the phone', async ({ page }) => {
  await open(page, ENTRIES);
  const paper = () => page.locator('.paper').evaluate((e) => getComputedStyle(e).backgroundColor);
  await page.emulateMedia({ colorScheme: 'light' });
  expect(await paper()).toBe('rgb(255, 255, 255)');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await paper()).toBe('rgb(38, 23, 82)');
});
