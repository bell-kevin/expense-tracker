import { expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { button, ENTRIES, fill, open, test } from './helpers.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core');
test.describe('axe', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    test(`no accessibility faults in ${colorScheme}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'phone' && info.project.name !== 'desktop');
      await page.emulateMedia({ colorScheme });
      const check = async (name: string) => {
        // The page's own policy allows no script from elsewhere, so this one is run from outside.
        await page.evaluate((await import('node:fs')).readFileSync(axePath, 'utf8'));
        const bad = await page.evaluate(async () => (await (window as any).axe.run(document, { rules: { region: { enabled: false } } })).violations.map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target + ' ' + n.failureSummary).join(' | ').slice(0, 300)}`));
        expect(bad, name).toEqual([]);
      };
      await open(page); await check('empty');
      await open(page, ENTRIES); await check('recent');
      await button(page, 'All').click(); await check('all');
      await button(page, 'Add an expense').click(); await button(page, 'Add it').click(); await check('add');
      await button(page, 'Cancel').click(); await button(page, 'Backup').click(); await check('backup');
    });
});

test('pictures', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone' && info.project.name !== 'desktop');
  const shoot = async (name: string) => { await page.evaluate(() => document.fonts.ready.then(() => undefined)); await page.screenshot({ path: `test-results/shots/readme-${name}.png` }); };
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1200, height: 630 });
    await open(page, ENTRIES); await shoot('preview');
    return;
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, ENTRIES); await shoot('recent-light');
  await page.emulateMedia({ colorScheme: 'dark' }); await shoot('recent-dark');
  await button(page, 'All').click(); await shoot('all-dark');
  await page.emulateMedia({ colorScheme: 'light' }); await shoot('all-light');
  await button(page, 'Add an expense').click();
  await fill(page, { amount: '24.99', what: 'A plant for the kitchen' }); await shoot('add-light');
  await page.emulateMedia({ colorScheme: 'dark' }); await shoot('add-dark');
  await button(page, 'Cancel').click(); await button(page, 'Backup').click(); await shoot('backup-dark');
  await page.emulateMedia({ colorScheme: 'light' }); await shoot('backup-light');
});

