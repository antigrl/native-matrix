import { test, expect, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
async function openPlanner(page: Page) {
  // Tests do not depend on the availability of third-party images.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto('/native-matrix/');
  await expect(page.getByRole('heading', { name: 'Your garden' })).toBeVisible();
  // Astro removes the ssr marker after the interactive island hydrates.
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}
async function scan(page: Page, testInfo: TestInfo, selector?: string) {
  const builder = new AxeBuilder({ page }).withTags(tags);
  if (selector) builder.include(selector);
  const results = await builder.analyze();
  await testInfo.attach('axe-results', {body: JSON.stringify(results, null, 2), contentType:'application/json'});
  expect(results.violations.map(v => ({id:v.id, impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))).toEqual([]);
}

test.beforeEach(async ({ page }) => { await openPlanner(page); });

test('regional, local, search and ecological filters are independent', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Match my site', exact:false }).uncheck();
  await expect(page.locator('.result-count')).toHaveText('129 of 129 species');
  await page.getByLabel('St. Louis area occurrence').selectOption('st-louis');
  await expect(page.locator('.result-count')).toHaveText('2 of 129 species');
  await expect(page.locator('.plant-card')).toHaveCount(2);
  await page.getByLabel('Search plants or wildlife').fill('Amsonia illustris');
  await expect(page.locator('.plant-card')).toHaveCount(1);
  await page.getByLabel('Regional evidence').selectOption('listed-native');
  await expect(page.locator('.plant-card')).toHaveCount(0);
  await page.getByLabel('Regional evidence').selectOption('all');
  await page.getByLabel('St. Louis area occurrence').selectOption('all');
  await page.getByLabel('Search plants or wildlife').clear();
  await page.getByLabel('Wildlife relationships').selectOption('host');
  const count = await page.locator('.plant-card').count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(129);
  await page.getByLabel('Wildlife relationships').selectOption('all');
  await page.getByLabel('Seasonal characteristics').selectOption('evergreen');
  expect(await page.locator('.plant-card').count()).toBeGreaterThan(0);
  expect(await page.locator('.plant-card').count()).toBeLessThan(129);
});

test('generate, shuffle, group, persist, clear and export a planting mix', async ({ page }) => {
  await page.getByLabel('Garden name').fill('Browser test garden');
  await page.getByLabel('Width (ft)').fill('10');
  await page.getByLabel('Length (ft)').fill('8');
  await page.getByRole('button', { name:'Generate planting mix' }).click();
  await expect(page.locator('.mix-total')).toContainText('80 / 80 planting spots allocated');
  const qty = () => page.locator('input.qty').evaluateAll(els => els.reduce((sum, el) => sum + Number((el as HTMLInputElement).value), 0));
  expect(await qty()).toBe(80);
  await page.getByRole('button', {name:'Shuffle layout'}).click();
  await page.getByRole('checkbox', {name:'Group plants by estimated sociability'}).check();
  expect(await qty()).toBe(80);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download CSV'}).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('browser-test-garden-planting-plan.csv');
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv).toContain('Browser test garden');
  expect(csv).toContain('Scientific name');
  expect(csv).toContain('Occurrence sources');
  await page.reload();
  await expect(page.getByLabel('Garden name')).toHaveValue('Browser test garden');
  await expect(page.getByRole('checkbox', {name:'Group plants by estimated sociability'})).toBeChecked();
  expect(await qty()).toBe(80);
  await page.getByRole('button', {name:'Clear',exact:true}).click();
  await expect(page.getByRole('button', {name:'Download CSV'})).toBeDisabled();
});

test('keyboard opens and closes plant details and preserves focus', async ({ page }, testInfo) => {
  await page.getByRole('checkbox', {name:'Match my site',exact:false}).uncheck();
  await page.getByLabel('Search plants or wildlife').fill('Amsonia illustris');
  const trigger = page.locator('.plant-card').getByRole('button',{name:'Shining Blue Star'});
  await trigger.focus();
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name:'Shining Blue Star' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('St. Louis County evidence', {exact:false})).toBeVisible();
  await expect(dialog.getByRole('img', {name:'Shining blue star at Dresden Botanical Garden'})).toBeAttached();
  await scan(page,testInfo,'dialog[open]');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await page.getByRole('button',{name:'Expand planting layout'}).click();
  await expect(page.getByRole('dialog',{name:'Illustrative planting layout'})).toBeVisible();
  await page.getByRole('button',{name:'Close layout'}).click();
  await expect(page.getByRole('dialog',{name:'Illustrative planting layout'})).not.toBeVisible();
});

test('initial page has no axe violations and fits viewport', async ({ page }, testInfo) => {
  const dimensions = await page.evaluate(() => ({width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth}));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1);
  await scan(page,testInfo);
  await page.getByRole('checkbox',{name:'Colorblind-friendly colors'}).check();
  await expect(page.locator('html')).toHaveClass(/color-accessible/);
  await scan(page,testInfo);
});
