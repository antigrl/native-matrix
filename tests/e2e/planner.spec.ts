import { test, expect, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
async function openPlanner(page: Page) {
  // Tests do not depend on the availability of third-party images.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (route.request().resourceType()==='image') return route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')});
    return route.abort();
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

test('simplified library exposes only MVP filters and photo browsing', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Match my site', exact:false }).uncheck();
  await expect(page.locator('.result-count')).toHaveText('303 of 303 species');
  for (const label of ['St. Louis area occurrence','Wildlife relationships','Spreading behavior','Root / underground structure','Seasonal characteristics','Maximum spreading behavior']) {
    await expect(page.getByLabel(label,{exact:true})).toHaveCount(0);
  }
  await page.getByRole('checkbox',{name:'With photographs'}).check();
  await expect(page.locator('.result-count')).toHaveText('303 of 303 species');
  await page.getByLabel('Search plants').fill('Amsonia illustris');
  await expect(page.locator('.plant-card')).toHaveCount(1);
  await page.getByLabel('Regional evidence').selectOption('listed-native');
  await expect(page.locator('.plant-card')).toHaveCount(0);
  await page.getByRole('button',{name:'Reset filters'}).click();
  await expect(page.getByLabel('Search plants')).toHaveValue('');
  await expect(page.getByRole('checkbox',{name:'With photographs'})).not.toBeChecked();
  await expect(page.getByRole('checkbox',{name:/Match my site/})).toBeChecked();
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
  expect(csv).toContain('Mature width');
  expect(csv).not.toContain('Wildlife hosts');
  expect(csv).not.toContain('Spreading estimate');
  await page.reload();
  await expect(page.getByLabel('Garden name')).toHaveValue('Browser test garden');
  await expect(page.getByRole('checkbox', {name:'Group plants by estimated sociability'})).toBeChecked();
  expect(await qty()).toBe(80);
  await page.getByRole('button', {name:'Clear',exact:true}).click();
  await expect(page.getByRole('button', {name:'Download CSV'})).toBeDisabled();
});

test('keyboard opens and closes plant details and preserves focus', async ({ page }, testInfo) => {
  await page.getByRole('checkbox', {name:'Match my site',exact:false}).uncheck();
  await page.getByLabel('Search plants').fill('Amsonia illustris');
  const trigger = page.locator('.plant-card').getByRole('button',{name:'Shining Blue Star',exact:true});
  await trigger.focus();
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name:'Shining Blue Star' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Mature height',{exact:true})).toBeVisible();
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
  await page.getByLabel('Search plants').fill('zzzz-no-such-plant');
  await expect(page.locator('.result-count')).toHaveText('0 of 303 species');
  await expect(page.getByText('No plants match these filters.')).toBeVisible();
  await scan(page,testInfo);
  await page.getByLabel('Search plants').clear();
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

test('photo cards and concise plant details remain accessible', async ({ page }, testInfo) => {
  await page.getByRole('checkbox',{name:'Match my site',exact:false}).uncheck();
  await page.getByLabel('Search plants').fill('Lobelia cardinalis');
  const card=page.locator('.plant-card').first();
  await expect(card).toContainText('Height');
  await expect(card.getByRole('img',{name:"Cardinal Flower (Lobelia cardinalis)"})).toBeVisible();
  await expect(card.getByRole('link',{name:"CC BY-SA 3.0"})).toBeVisible();
  await scan(page,testInfo,'.library');
  await card.getByRole('button',{name:'View sources & details'}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toContainText('Mature height');
  await expect(dialog).toContainText('Plant references');
  await expect(dialog.getByText('Wildlife relationships',{exact:true})).toHaveCount(0);
  await scan(page,testInfo,'dialog[open]');
});

test('manual addition preserves edited mix and missing photo has an honest fallback',async ({page})=>{
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await page.getByRole('checkbox',{name:'Match my site',exact:false}).uncheck();
  await page.route("https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Bicknell%27s_Sedge_or_Copper-Shouldered_Oval_Sedge_%28Carex_bicknellii%29_at_Morton_Arboretum_in_Schulenberg_Prairie_-_Flickr_-_Jay_Sturner_%281%29.jpg/330px-Bicknell%27s_Sedge_or_Copper-Shouldered_Oval_Sedge_%28Carex_bicknellii%29_at_Morton_Arboretum_in_Schulenberg_Prairie_-_Flickr_-_Jay_Sturner_%281%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",route=>route.abort());
  await page.getByLabel('Search plants').fill("Carex bicknellii");
  await expect(page.locator('.plant-card')).toContainText('Photo unavailable');
  await page.locator('.plant-card').getByRole('button',{name:/Add plant:/}).click();
  const qty=page.getByRole('spinbutton',{name:/Quantity of /}).first();
  await qty.fill('6');await qty.press('Tab');
  await page.getByLabel('Search plants').fill('Lobelia cardinalis');
  await page.locator('.plant-card').getByRole('button',{name:/Add plant:/}).click();
  await expect(qty).toHaveValue('6');
  await expect(page.getByRole('spinbutton',{name:/Quantity of /}).last()).toHaveValue('1');
  await expect(page.locator('.mix-total')).toContainText('7 / ');
});

test('documented spacing estimate and mobile diagram dimensions',async ({page},testInfo)=>{
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 const estimate=page.getByRole('region',{name:'Plant spacing estimate'});
 await expect(estimate).toContainText('Add plants');
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Lobelia cardinalis');
 const card=page.locator('.plant-card');
 await expect(card).toContainText('Indicative spacing');
 await expect(card).toContainText('1–2 ft');
 await card.getByRole('button',{name:/Add plant:/}).click();
 const qty=page.getByRole('spinbutton',{name:'Quantity of Cardinal Flower'});
 await qty.fill('4');await qty.press('Tab');
 await expect(estimate).toContainText('4–16 sq ft');
 await page.getByLabel('Search plants').fill('Carex blanda');
 await page.locator('.plant-card').getByRole('button',{name:/Add plant:/}).click();
 await expect(estimate).toContainText('5 plants with documented spacing');
 await expect(page.locator('.layout-dimensions').first()).toContainText('Bed width: 12 ft');
 await expect(page.locator('.grid-legend').first()).toContainText('× 4');
 await scan(page,testInfo,'.mix-panel');
});

test('narrow viewport, photo delivery failure, and recovery',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:800});
 await page.route("https://inaturalist-open-data.s3.amazonaws.com/photos/275599319/medium.jpeg",route=>route.abort());
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Zizia aurea');
 const card=page.locator('.plant-card');
 await card.scrollIntoViewIfNeeded();
 await expect(card).toContainText('Photo unavailable');
 await expect(card.getByRole('link',{name:"CC0"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await scan(page,testInfo,'.library');
 await page.getByRole('button',{name:'Reset filters'}).click();
 await expect(page.getByLabel('Search plants')).toHaveValue('');
});

test('Species spacing suggestion previews changes, applies only on request and persists',async({page},testInfo)=>{
 const qty=()=>page.locator('input.qty').evaluateAll(els=>els.reduce((sum,el)=>sum+Number((el as HTMLInputElement).value),0));
 const before=await qty();
 await page.getByRole('button',{name:'Suggest quantities for this bed'}).click();
 await expect(page.getByRole('button',{name:'Apply suggested quantities'})).toBeVisible();
 expect(await qty()).toBe(before);
 await scan(page,testInfo,'.mix-panel');
 await page.getByRole('button',{name:'Apply suggested quantities'}).click();
 await expect(page.getByRole('button',{name:'Suggest quantities for this bed'})).toBeFocused();
 const after=await qty();expect(after).toBeLessThan(before);expect(after).toBeGreaterThan(0);
 await expect(page.locator('.mix-total')).toContainText('species spacing plan');
 await expect(page.locator('.grid-label')).toContainText('one selected plant');
 await page.reload();await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
 await expect(page.locator('.mix-total')).toContainText('species spacing plan');
 expect(await qty()).toBe(after);
 await page.getByRole('button',{name:'Rebalance',exact:true}).click();
 await expect(page.locator('.mix-total')).toContainText('planting spots allocated');
});
test('320px quantity editing and removal do not require horizontal table scrolling',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:800});
 const first=page.getByRole('spinbutton',{name:/Quantity of /}).first();
 await first.scrollIntoViewIfNeeded();
 const table=page.locator('.table-scroll');expect(await table.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 const rect=await first.boundingBox();expect(rect?.x).toBeGreaterThanOrEqual(0);expect(rect!.x+rect!.width).toBeLessThanOrEqual(320);
 await first.fill('3');await first.press('Tab');await expect(first).toHaveValue('3');
 await scan(page,testInfo,'.mix-panel');
 const count=await page.locator('input.qty').count();
 await page.getByRole('button',{name:/Remove /}).first().click();
 await expect(page.locator('input.qty')).toHaveCount(count-1);
});

test('spacing choice previews and printable plan reflect applied quantities',async({page},testInfo)=>{
 const qty=()=>page.locator('input.qty').evaluateAll(els=>els.reduce((sum,el)=>sum+Number((el as HTMLInputElement).value),0));
 const before=await qty();
 await page.getByRole('button',{name:'Suggest quantities for this bed'}).click();
 const choice=page.getByLabel('Spacing assumption');
 await choice.selectOption('wide');
 await expect(page.locator('#fit-preview')).toContainText('wider spacing (upper range)');
 expect(await qty()).toBe(before);
 await scan(page,testInfo,'.mix-panel');
 await page.getByRole('button',{name:'Apply suggested quantities'}).click();
 const after=await qty();expect(after).toBeLessThan(before);
 await expect(page.locator('.mix-total')).toContainText('wider spacing (upper range)');
 await page.reload();await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
 await expect(page.locator('.mix-total')).toContainText('wider spacing (upper range)');
 await page.getByRole('button',{name:'Suggest quantities for this bed'}).click();
 await choice.selectOption('close');
 expect(await qty()).toBe(after);
 await expect(page.locator('.mix-total')).toContainText('wider spacing (upper range)');
 await page.evaluate(()=>{window.print=()=>{document.body.dataset.printCalled='yes'}});
 await expect(page.locator('.print-plan')).toBeHidden();
 await page.getByRole('button',{name:'Print plan'}).click();
 await expect(page.locator('body')).toHaveAttribute('data-print-called','yes');
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.print-plan')).toBeVisible();
 await expect(page.locator('#planner')).toBeHidden();
 await expect(page.locator('#library')).toBeHidden();
 await expect(page.locator('.print-plan')).toContainText(after+' plants');
 await expect(page.locator('.print-plan')).toContainText('wider spacing (upper range)');
 await expect(page.locator('.print-plan tbody tr').first()).toBeVisible();
 await page.emulateMedia({media:'screen'});
});

test('progressive plant library renders 12 at a time, moves focus and resets on filtering',async({page},testInfo)=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await expect(page.locator('.result-count')).toHaveText('303 of 303 species');
 const cards=page.locator('.plant-card');
 await expect(cards).toHaveCount(12);
 await page.getByRole('button',{name:'Show more plants'}).click();
 await expect(cards).toHaveCount(24);
 await expect(cards.nth(12).getByRole('heading').getByRole('button')).toBeFocused();
 await expect(page.locator('.library-more')).toContainText('Showing 24 of 303 matching plants');
 await scan(page,testInfo,'.library');
 await page.getByRole('checkbox',{name:'With photographs'}).check();
 await expect(cards).toHaveCount(12);
 await expect(page.locator('.result-count')).toHaveText('303 of 303 species');
 await page.getByLabel('Search plants').fill('Symphyotrichum oblongifolium');
 await expect(cards).toHaveCount(1);
 await expect(cards.first()).toContainText("aarongunnar");
});

test('height-band arrangement preserves quantities, persists, and carries to the printable plan',async({page},testInfo)=>{
 const before=await page.locator('input.qty').evaluateAll(els=>els.map(el=>(el as HTMLInputElement).value));
 await page.getByRole('checkbox',{name:'Group plants by estimated sociability'}).check();
 const height=page.getByRole('checkbox',{name:'Taller plants at the back'});
 for(const control of [height,page.getByRole('checkbox',{name:'Group plants by estimated sociability'})]){
   const box=await control.boundingBox();expect(box?.width).toBeGreaterThanOrEqual(24);expect(box?.height).toBeGreaterThanOrEqual(24);
 }
 await height.check();
 await expect(page.getByRole('checkbox',{name:'Group plants by estimated sociability'})).not.toBeChecked();
 await expect(page.getByRole('button',{name:'Shuffle layout'})).toBeDisabled();
 await expect(page.locator('#planner .layout-edge').first()).toContainText('Back edge');
 expect(await page.locator('input.qty').evaluateAll(els=>els.map(el=>(el as HTMLInputElement).value))).toEqual(before);
 await scan(page,testInfo,'.plan-panel');
 await page.reload();await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
 await expect(height).toBeChecked();
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.print-plan')).toContainText('Height bands');
 await expect(page.locator('.print-plan')).toContainText('Mature height / width');
 await page.emulateMedia({media:'screen'});
 await page.getByRole('checkbox',{name:'Group plants by estimated sociability'}).check();
 await expect(height).not.toBeChecked();
 await expect(page.getByRole('button',{name:'Shuffle layout'})).toBeEnabled();
});

test('long narrow bed diagram rewraps for print without losing tiles',async({page})=>{
 await page.getByLabel('Width (ft)').fill('1');
 await page.getByLabel('Width (ft)').press('Tab');
 await page.getByLabel('Length (ft)').fill('500');
 await page.getByLabel('Length (ft)').press('Tab');
 await page.getByRole('button',{name:'Generate planting mix'}).click();
 const screenCount=await page.locator('#planner .garden-grid .tile').count();
 await page.emulateMedia({media:'print'});
 const printGrid=page.locator('.print-plan .garden-grid');
 await expect(printGrid.locator('.tile')).toHaveCount(screenCount);
 await expect(page.locator('.print-plan')).toContainText('Diagram rows rewrapped for paper');
 const rows=await printGrid.evaluate(el=>new Set(Array.from(el.children).map(child=>Math.round(child.getBoundingClientRect().top))).size);
 expect(rows).toBeLessThanOrEqual(24);
});

test('custom placement swaps tiles without changing quantities, supports keyboard and persists',async({page},testInfo)=>{
 const grid=page.locator('#planner .garden-grid');
 const initial=await grid.locator('.tile').evaluateAll(els=>els.map(el=>el.getAttribute('title')));
 const other=initial.findIndex(x=>x!==initial[0]);expect(other).toBeGreaterThan(0);
 const quantities=await page.locator('input.qty').evaluateAll(els=>els.map(el=>(el as HTMLInputElement).value));
 await page.getByRole('button',{name:'Customize placement'}).click();
 const tiles=grid.locator('button.placement-tile');
 await expect(tiles).toHaveCount(initial.length);
 expect(await tiles.evaluateAll(els=>els.every(el=>(el.getAttribute('aria-label')??'').startsWith(el.textContent?.trim()??'')))).toBe(true);
 const size=await tiles.first().boundingBox();expect(size?.width).toBeGreaterThanOrEqual(44);expect(size?.height).toBeGreaterThanOrEqual(44);
 await tiles.first().focus();await tiles.first().press('ArrowRight');await expect(tiles.nth(1)).toBeFocused();
 await tiles.first().focus();await tiles.first().press('Space');await expect(tiles.first()).toHaveAttribute('aria-pressed','true');
 await scan(page,testInfo,'.plan-panel');
 await tiles.nth(other).click();
 await expect(tiles.first()).toHaveAttribute('aria-pressed','false');
 await expect(page.getByRole('button',{name:'Reset custom placement'})).toBeVisible();
 await page.getByRole('button',{name:'Done editing placement'}).click();
 const expected=[...initial];[expected[0],expected[other]]=[expected[other],expected[0]];
 expect(await grid.locator('.tile').evaluateAll(els=>els.map(el=>el.getAttribute('title')))).toEqual(expected);
 expect(await page.locator('input.qty').evaluateAll(els=>els.map(el=>(el as HTMLInputElement).value))).toEqual(quantities);
 await page.reload();await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Reset custom placement'})).toBeVisible();
 expect(await grid.locator('.tile').evaluateAll(els=>els.map(el=>el.getAttribute('title')))).toEqual(expected);
 await page.getByRole('button',{name:'Reset custom placement'}).click();
 expect(await grid.locator('.tile').evaluateAll(els=>els.map(el=>el.getAttribute('title')))).toEqual(initial);
 await page.getByRole('button',{name:'Customize placement'}).click();
 await tiles.first().click();await tiles.nth(other).click();
 await page.getByRole('button',{name:'Shuffle layout'}).click();
 await expect(page.getByRole('button',{name:'Reset custom placement'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Customize placement'})).toBeVisible();
});

test('maximum mature height filter uses upper documented range and resets with library',async({page},testInfo)=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Andropogon gerardii');
 await expect(page.locator('.plant-card')).toHaveCount(1);
 await page.getByLabel('Maximum mature height').selectOption('6');
 await expect(page.locator('.plant-card')).toHaveCount(0);
 await page.getByLabel('Maximum mature height').selectOption('10');
 await expect(page.locator('.plant-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Reset filters'}).click();
 await expect(page.getByLabel('Maximum mature height')).toHaveValue('0');
 await scan(page,testInfo,'.library');
});

test('scaled layout cannot be edited as individual plant placements',async({page})=>{
 await page.getByLabel('Width (ft)').fill('30');
 await page.getByLabel('Length (ft)').fill('30');
 await page.getByRole('button',{name:'Generate planting mix'}).click();
 await expect(page.getByRole('button',{name:'Customize placement'})).toBeDisabled();
 await expect(page.locator('.plan-panel')).toContainText('Placement editing is available only for unscaled plans');
});

test('Round 3 example site preserves current mix until generation, fits mobile and passes axe',async({page},testInfo)=>{
 await expect(page.getByRole('link',{name:'Start designing'})).toHaveAttribute('href','#garden-settings');
 const oldQty=await page.locator('.mix-table .qty').evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value));
 await page.getByLabel('Example site conditions').selectOption('woodland-edge');
 await page.getByRole('button',{name:'Apply example settings'}).click();
 await expect(page.getByLabel('Width (ft)')).toHaveValue('12');
 await expect(page.getByLabel('Length (ft)')).toHaveValue('6');
 await expect(page.getByLabel('Sun exposure')).toHaveValue('p');
 expect(await page.locator('.mix-table .qty').evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value))).toEqual(oldQty);
 await page.getByRole('button',{name:'Generate planting mix'}).click();
 await expect(page.locator('.mix-total')).toContainText('46 / 46 planting spots allocated');
 await expect(page.getByRole('link',{name:'Review quantities & spacing'})).toHaveAttribute('href','#plant-mix');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await scan(page,testInfo);
});

test('Round 3 clear and undo restore quantities and layout',async({page},testInfo)=>{
 const rows=page.locator('.mix-table .qty');
 const oldQty=await rows.evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value));
 const grid=page.locator('.plan-panel .garden-grid .tile');
 const oldTiles=await grid.allTextContents();
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 await expect(rows).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Undo clear'})).toBeFocused();
 await scan(page,testInfo);
 await page.getByRole('button',{name:'Undo clear'}).click();
 expect(await rows.evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value))).toEqual(oldQty);
 expect(await grid.allTextContents()).toEqual(oldTiles);
 await expect(page.getByRole('button',{name:'Undo clear'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Clear',exact:true})).toBeFocused();
});

test('Round 3 touch quantity stepper supports direct edits and bounds at 320px',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:800});
 const row=page.locator('.mix-table tbody tr').first();
 const input=row.locator('input.qty'), decrease=row.getByRole('button',{name:/Decrease quantity/}),increase=row.getByRole('button',{name:/Increase quantity/});
 const before=Number(await input.inputValue());
 await increase.click();await expect(input).toHaveValue(String(before+1));
 await expect(page.locator('.notice')).toContainText('over capacity');
 await decrease.click();await expect(input).toHaveValue(String(before));
 await input.fill('0');await input.press('Tab');await expect(decrease).toHaveAttribute('aria-disabled','true');
 await increase.click();await expect(input).toHaveValue('1');
 for(const control of [decrease,increase,input]){const b=await control.boundingBox();expect(b!.height).toBeGreaterThanOrEqual(44);expect(b!.x+b!.width).toBeLessThanOrEqual(320)}
 expect(await page.locator('.table-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await scan(page,testInfo,'.mix-panel');
});

test('Round 3 species highlighting and undo swap preserve the plan',async({page},testInfo)=>{
 const grid=page.locator('.plan-panel .garden-grid'), initial=await grid.locator('.tile').allTextContents();
 const select=page.getByLabel('Find a species in the layout');
 await select.selectOption({index:1});
 await expect(grid.locator('.tile-highlighted').first()).toBeVisible();
 await expect(page.locator('.layout-highlight')).toContainText('highlighted');
 const selectedCount=await grid.locator('.tile-highlighted').count();
 await page.getByRole('button',{name:'Customize placement'}).click();
 await expect(grid.locator('.tile-highlighted')).toHaveCount(selectedCount);
 const cells=grid.locator('button.placement-tile');
 const j=initial.findIndex(x=>x!==initial[0]);expect(j).toBeGreaterThan(0);
 await cells.first().click();await cells.first().press('Escape');await expect(cells.first()).toHaveAttribute('aria-pressed','false');
 await cells.first().click();await cells.nth(j).click();
 const undo=page.getByRole('button',{name:'Undo last swap'});
 await expect(undo).toHaveAttribute('aria-disabled','false');
 await undo.click();await expect(undo).toHaveAttribute('aria-disabled','true');
 expect(await grid.locator('.tile').allTextContents()).toEqual(initial);
 await expect(page.getByRole('button',{name:'Reset custom placement'})).toHaveCount(0);
 await select.selectOption('');await expect(grid.locator('.tile-highlighted')).toHaveCount(0);
 await scan(page,testInfo,'.plan-panel');
});

test('Round 3 applied species-spacing plan warns when later edits exceed area',async({page},testInfo)=>{
 await page.getByRole('button',{name:'Suggest quantities for this bed'}).click();
 await page.getByRole('button',{name:'Apply suggested quantities'}).click();
 const input=page.locator('.mix-table input.qty').first();
 await input.fill('1000');await input.press('Tab');
 await expect(page.locator('.notice')).toContainText('exceeds the estimated plantable area');
 await expect(page.locator('.grid-label')).toContainText('Scaled preview');
 await scan(page,testInfo,'.plan-panel');
});

test('Round 4 measured placement, batch preview, history and persistence',async({page},testInfo)=>{
 const measured=page.locator('#measured-layout');
 await measured.getByLabel('X (ft)',{exact:true}).fill('1');
 await measured.getByLabel('Y (ft)',{exact:true}).fill('1');
 await measured.getByRole('button',{name:'Place plant',exact:true}).click();
 await expect(measured).toContainText('1 /');
 await measured.getByRole('button',{name:'Undo placement'}).click();
 await expect(measured).toContainText('0 /');
 await measured.getByRole('button',{name:'Redo placement'}).click();
 await expect(measured).toContainText('1 /');
 await measured.getByRole('button',{name:'Zoom in'}).click();
 await expect(measured.locator('svg.measured-map')).not.toHaveAttribute('viewBox','0 0 360 230');
 await measured.getByRole('button',{name:'Fit bed'}).click();
 await expect(measured.locator('svg.measured-map')).toHaveAttribute('viewBox','0 0 360 230');
 await measured.getByLabel('Batch placement').check();
 await expect(measured).toContainText('4 preview points');
 await expect(measured.getByRole('button',{name:'Place batch'})).toBeDisabled();
 await expect(page.locator('.save-status')).toHaveText('Saved in this browser');
 await page.reload();
 await expect(measured).toContainText('1 /');
 await scan(page,testInfo,'#measured-layout');
});
