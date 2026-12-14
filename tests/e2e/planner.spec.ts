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
  await expect(page.locator('.result-count')).toHaveText('73 of 129 species');
  await expect(page.locator('.plant-card')).toHaveCount(73);
  await expect(page.locator('.plant-card').first()).toContainText('St. Louis County evidence');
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

test('empty mix and no-result library remain accessible and recoverable', async ({ page }, testInfo) => {
  await page.getByRole('button', {name:'Clear',exact:true}).click();
  await expect(page.getByText('No plants selected. Generate a mix or add candidates from the library.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await page.getByLabel('Search plants or wildlife').fill('zzzz-no-such-plant');
  await expect(page.locator('.result-count')).toHaveText('0 of 129 species');
  await expect(page.getByText('No plants match these filters.')).toBeVisible();
  await scan(page,testInfo);
  await page.getByLabel('Search plants or wildlife').clear();
  await page.getByRole('button',{name:'Generate planting mix'}).click();
  await expect(page.getByRole('status').filter({hasText:'Planting mix generated'})).toHaveText('Planting mix generated');
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeEnabled();
});

test('expanded diagram traps keyboard focus and exposes a text alternative', async ({ page }, testInfo) => {
  const trigger=page.getByRole('button',{name:'Expand planting layout'});
  await trigger.focus();
  await trigger.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Illustrative planting layout'});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img',{name:/Illustrative grid:/})).toBeVisible();
  await scan(page,testInfo,'dialog[open]');
  for (const key of ['Tab','Tab','Tab','Shift+Tab','Shift+Tab']) {
    await page.keyboard.press(key);
    expect(await page.evaluate(()=>!!document.activeElement?.closest('dialog[open]') || document.activeElement===document.body)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('keyboard skip navigation, labelled quantity controls and live count', async ({ page }, testInfo) => {
  await page.keyboard.press('Tab');
  const skip=page.getByRole('link',{name:'Skip to planner'});
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator('main')).toBeFocused();
  const quantity=page.getByRole('spinbutton',{name:/Quantity of /}).first();
  await expect(quantity).toBeVisible();
  const before=await quantity.inputValue();
  await quantity.fill(String(Number(before)+1));
  await quantity.press('Tab');
  await expect(page.locator('.notice')).toContainText('over capacity');
  await scan(page,testInfo,'.mix-panel');
});

test('local evidence is visible in filtered results and detail sources are accessible', async ({ page }, testInfo) => {
  await page.getByRole('checkbox',{name:'Match my site',exact:false}).uncheck();
  await page.getByLabel('Search plants or wildlife').fill('Carex rosea');
  const card=page.locator('.plant-card').first();
  await expect(card).toContainText('St. Louis County evidence');
  await scan(page,testInfo,'.library');
  await card.getByRole('button',{name:'View sources & details'}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toContainText('Babler State Park');
  await expect(dialog).toContainText('not an individually verified voucher');
  await expect(dialog.getByRole('link',{name:'monativeplants.org occurrence reference'})).toHaveCount(2);
  await scan(page,testInfo,'dialog[open]');
});
