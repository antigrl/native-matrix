import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.hostname==='127.0.0.1')return route.continue();
   if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAIBRAA7','base64')});
   return route.abort();
 });
 await page.goto('/native-matrix/');
 await expect(page.getByRole('heading',{name:'Your garden'})).toBeVisible();
 await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
});
test('original planner generates a simple rectangular mix and saves it',async({page})=>{
 await expect(page.getByRole('heading',{name:'My gardens'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Measured plant placement'})).toHaveCount(0);
 await expect(page.getByText('Existing features & obstacles')).toHaveCount(0);
 await page.getByLabel('Garden name').fill('Simple border');
 await page.getByLabel('Width (ft)',{exact:true}).fill('10');
 await page.getByLabel('Length (ft)',{exact:true}).fill('5');
 await page.getByLabel('Length (ft)',{exact:true}).press('Tab');
 await page.getByRole('button',{name:'Generate planting mix'}).click();
 await expect(page.locator('.mix-total')).toContainText('50 / 50');
 await expect(page.locator('.plan-panel .garden-grid')).toBeVisible();
 await page.reload();
 await expect(page.getByLabel('Garden name')).toHaveValue('Simple border');
 await expect(page.locator('.mix-total')).toContainText('50 / 50');
});
test('expanded catalog, photos and plant details remain accessible',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await expect(page.locator('.result-count')).toHaveText('303 of 303 species');
 await page.getByLabel('Search plants').fill('Lobelia cardinalis');
 await expect(page.locator('.plant-card')).toHaveCount(1);
 await expect(page.locator('.plant-card .simple-photo')).toBeVisible();
 await expect(page.locator('.plant-card .simple-photo img, .plant-card .simple-photo .photo-empty')).toHaveCount(1);
 await expect(page.locator('.plant-card figcaption a').first()).toHaveAttribute('href',"https://commons.wikimedia.org/wiki/File:Lobelia_cardinalis_001.JPG");
 await expect(page.locator('.plant-card figcaption')).toContainText('Photo:');
 await page.locator('.plant-card').getByRole('button',{name:'View sources & details'}).click();
 const dialog=page.getByRole('dialog',{name:'Cardinal Flower'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByText('Mature height (ft)')).toBeVisible();
 await expect(dialog.getByText('Additional plant research')).toBeVisible();
 await dialog.getByRole('button',{name:'Close details'}).click();
});
test('mobile layout stays within viewport and browser scan checks main controls',async({page},info)=>{
 await page.setViewportSize({width:375,height:812});
 await page.getByLabel('Search plants').fill('Lobelia cardinalis');
 const overflow=await page.evaluate(()=>({width:document.documentElement.scrollWidth-window.innerWidth,items:[...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.right>window.innerWidth+1&&!el.closest('.layout-scroll,.table-scroll,.bloom-calendar')}).slice(0,15).map(el=>({tag:el.tagName,cls:el.getAttribute('class'),right:Math.round(el.getBoundingClientRect().right)}))}));
 expect(overflow.width,JSON.stringify(overflow)).toBeLessThanOrEqual(1);
 const result=await new AxeBuilder({page}).include('#planner').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
 await info.attach('axe-results',{body:JSON.stringify(result,null,2),contentType:'application/json'});
 expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
});

test('dialogs dismiss from backdrop and Escape but not clicks inside',async({page})=>{
 const expand=page.getByRole('button',{name:'Expand planting layout'});
 await expand.click();
 const layout=page.getByRole('dialog',{name:'Illustrative planting layout'});
 await expect(layout).toBeVisible();
 await layout.getByRole('heading').click();
 await expect(layout).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(layout).not.toBeVisible();
 await expect(expand).toBeFocused();
 await expand.click();
 await page.mouse.click(2,2);
 await expect(layout).not.toBeVisible();
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Compass plant');
 const open=page.locator('.plant-card').getByRole('button',{name:'View sources & details'});
 await open.click();
 const details=page.getByRole('dialog',{name:/Compass plant/i});
 await expect(details).toBeVisible();
 await details.getByRole('heading',{name:/Compass plant/i}).click();
 await expect(details).toBeVisible();
 await page.mouse.click(2,2);
 await expect(details).not.toBeVisible();
 await expect(open).toBeFocused();
 await open.click();
 await expect(details).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(details).not.toBeVisible();
});

test('search submission moves focus and scrolls to filtered results',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 const input=page.getByLabel('Search plants');
 const result=page.locator('.search-results-start');
 await input.fill('Compass plant');
 await input.press('Enter');
 await expect(result).toHaveText('1 of 303 species');
 await expect(result).toBeFocused();
 await expect(input).not.toBeFocused();
 await expect(result).toBeInViewport();
 await expect(page.locator('.plant-card')).toHaveCount(1);
 await input.fill('no matching plant xx');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(result).toHaveText('0 of 303 species');
 await expect(result).toBeFocused();
 await expect(result).toBeInViewport();
 await expect(page.getByText('No plants match these filters.')).toBeVisible();
});

test('prairie theme uses supplied colors and retains readable labels',async({page})=>{
 const colors=await page.evaluate(()=>{const style=getComputedStyle(document.documentElement);return Object.fromEntries(['primary','secondary','accent','background','surface','border','text-primary','text-secondary','text-muted','success','warning','error','info'].map(key=>[key,style.getPropertyValue('--'+key).trim().toLowerCase()]));});
 expect(colors).toEqual({'primary':'#e07b39','secondary':'#00a474','accent':'#c5d53d','background':'#f9fbef','surface':'#fff5e6','border':'#cad2ba','text-primary':'#3a2f1f','text-secondary':'#4e5332','text-muted':'#828367','success':'#00ba8d','warning':'#29da5d','error':'#de5200','info':'#4a90e2'});
 await expect(page.getByRole('button',{name:'Generate planting mix'})).toHaveCSS('background-color','rgb(224, 123, 57)');
 await expect(page.locator('.settings')).toHaveCSS('background-color','rgb(255, 245, 230)');
 const result=await new AxeBuilder({page}).withRules(['color-contrast']).analyze();
 expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))).toEqual([]);
});

test('new regional plant profiles appear without changing planner controls',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Solidago drummondii');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 await expect(page.locator('.plant-card')).toContainText('Cliff goldenrod');
 await expect(page.locator('.plant-card figcaption')).toContainText("Nathan Aaron");
 await page.locator('.plant-card').getByRole('button',{name:'View sources & details'}).click();
 await expect(page.getByRole('dialog',{name:'Cliff goldenrod'})).toBeVisible();
 await expect(page.getByText('Additional plant research')).toBeVisible();
});

test('white turtlehead has searchable regional profile and photo attribution',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Chelone glabra');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 await expect(page.locator('.plant-card')).toContainText('White turtlehead');
 await expect(page.locator('.plant-card figcaption')).toContainText("Michael J. Papay");
 await page.locator('.plant-card').getByRole('button',{name:'View sources & details'}).click();
 await expect(page.getByRole('dialog',{name:'White turtlehead'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('yellow giant hyssop appears with credited local photograph and details',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Agastache nepetoides');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 await expect(page.locator('.plant-card')).toContainText('Yellow giant hyssop');
 await expect(page.locator('.plant-card figcaption')).toContainText("Bob Schwartz");
 await page.locator('.plant-card').getByRole('button',{name:'View sources & details'}).click();
 await expect(page.getByRole('dialog',{name:'Yellow giant hyssop'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('wild hyacinth profile displays credited photograph and closes by Escape',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Camassia scilloides');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 await expect(page.locator('.plant-card')).toContainText('Wild hyacinth');
 await expect(page.locator('.plant-card figcaption')).toContainText("Eric Knight");
 await page.locator('.plant-card').getByRole('button',{name:'View sources & details'}).click();
 await expect(page.getByRole('dialog',{name:'Wild hyacinth'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('Babler batch fire pink is searchable with photo credit and accessible details',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Silene virginica');
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 const card=page.locator('.plant-card');
 await expect(card.getByRole('heading',{name:'Fire pink'})).toBeVisible();
 await expect(card.locator('figcaption')).toContainText("Brandon McCracken");
 await card.getByRole('button',{name:'View sources & details'}).click();
 const details=page.getByRole('dialog',{name:'Fire pink'});
 await expect(details).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(details).not.toBeVisible();
});

test('Purple milkweed search displays attributed photograph and details',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 await page.getByLabel('Search plants').fill('Asclepias purpurascens');
 await expect(page.locator('.result-count')).toHaveText('1 of 303 species');
 const card=page.locator('.plant-card');
 await expect(card.getByRole('heading',{name:'Purple milkweed'})).toBeVisible();
 await expect(card.locator('figcaption')).toContainText("Matt Pelikan");
 await card.getByRole('button',{name:'View sources & details'}).click();
 const details=page.getByRole('dialog',{name:'Purple milkweed'});
 await expect(details).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(details).not.toBeVisible();
});

test('Tree, Shrub and Vine filters use distinct categories and exclude woody layers from mix',async({page})=>{
 await page.getByRole('checkbox',{name:/Match my site/}).uncheck();
 const filter=page.getByLabel('Planting role');
 await expect(filter.locator('option')).toHaveText(['All roles','Matrix','Structure','Seasonal','Tree','Shrub','Vine']);
 for(const [role,count] of [['Tree',36],['Shrub',54],['Vine',23]] as const){
  await filter.selectOption(role);
  await expect(page.locator('.result-count')).toHaveText(count+' of 303 species');
  while (await page.locator('.library-more').isVisible()) await page.locator('.library-more').click();
  await expect(page.locator('.plant-card')).toHaveCount(count);
  await expect(page.locator('.plant-card .card-role').first()).toHaveText(role);
  await expect(page.locator('.plant-card').first().getByRole('button',{name:/plan separately/i})).toBeDisabled();
 }
});

test('height colors preserve every planting tile and save arrangement choices',async({page})=>{
 const panel=page.locator('.plan-panel');
 const combo=page.getByLabel('Height arrangement');
 const toggle=page.getByRole('checkbox',{name:'Color-code matrix by height'});
 const grid=panel.locator('.garden-grid .tile');
 const ids=()=>grid.evaluateAll(els=>els.map(el=>el.getAttribute('data-plant-id')));
 const original=await ids(), before=await page.locator('.mix-total span').innerText();
 await expect(toggle).not.toBeChecked();
 await expect(panel.locator('.height-key')).toHaveCount(0);
 await expect(combo.locator('option')).toHaveText(['Random','Graduated','Island','Rolling waves','Emergent']);
 const oldTiles=await grid.evaluateAll(els=>els.map(el=>({id:el.getAttribute('data-plant-id'),label:el.textContent,color:getComputedStyle(el).backgroundColor})));
 const oldWidth=(await panel.locator('.garden-grid').boundingBox())!.width;
 await toggle.check();
 await expect(panel.getByRole('heading',{name:'Mature height (upper estimate)'})).toBeVisible();
 await expect(panel.locator('.height-bands span')).toHaveCount(6);
 const newTiles=await grid.evaluateAll(els=>els.map(el=>({id:el.getAttribute('data-plant-id'),label:el.textContent,color:getComputedStyle(el).backgroundColor})));
 expect(newTiles.map(({id,label})=>({id,label}))).toEqual(oldTiles.map(({id,label})=>({id,label})));
 expect(newTiles.some((x,i)=>x.color!==oldTiles[i].color)).toBeTruthy();
 expect((await panel.locator('.garden-grid').boundingBox())!.width).toBe(oldWidth);
 await expect(panel.locator('.garden-grid .tile[data-height-band]')).toHaveCount(original.filter(Boolean).length);
 await expect(panel.locator('.grid-legend .legend-height')).toHaveCount(new Set(original.filter(Boolean)).size);
 expect(await ids()).toEqual(original);
 for(const arrangement of ['graduated','island','waves','emergent','random']){
   await combo.selectOption(arrangement);
   expect((await ids()).sort()).toEqual([...original].sort());
   await expect(page.locator('.mix-total span')).toHaveText(before);
 }
 await combo.selectOption('waves');
 await panel.getByRole('button',{name:'Shuffle layout'}).click();
 expect((await ids()).sort()).toEqual([...original].sort());
 const arranged=await ids();
 await page.reload();
 await expect(combo).toHaveValue('waves');
 await expect(toggle).toBeChecked();
 expect(await ids()).toEqual(arranged);
 await page.getByRole('button',{name:'Expand planting layout'}).click();
 const expanded=page.getByRole('dialog',{name:'Illustrative planting layout'});
 await expect(expanded.getByRole('heading',{name:'Mature height (upper estimate)'})).toBeVisible();
 await expect(expanded.locator('.garden-grid .tile')).toHaveCount(original.length);
 await page.keyboard.press('Escape');
 await toggle.uncheck();
 await expect(panel.locator('.height-key')).toHaveCount(0);
 await expect(panel.locator('.garden-grid .tile[data-height-band]')).toHaveCount(0);
 expect(await ids()).toEqual(arranged);
});

test('height colors remain within viewport and is accessible on small screens',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.getByRole('checkbox',{name:'Color-code matrix by height'}).check();
 await page.getByLabel('Height arrangement').selectOption('island');
 const panel=page.locator('.plan-panel');
 await expect(panel.locator('.garden-grid.height-colored')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 const result=await new AxeBuilder({page}).include('.plan-panel').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
 expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
});

test('measured plan opens all 580 positions, changes height colors, and persists separately',async({page})=>{
 const panel=page.locator('.plan-panel'),original=await panel.locator('.garden-grid .tile').evaluateAll(els=>els.map(el=>el.getAttribute('data-plant-id')));
 const plan={version:1,name:'Example measured bed',width:30,length:20,netArea:500,points:Array.from({length:580},(_,i)=>({id:'p'+i,code:i%2?'WG':'PD',plantId:i%2?'geranium-maculatum':'sporobolus-heterolepis',x:i%30+.25,y:Math.floor(i/30)+.25,status:i<41?'deferred':'new'})),features:[{id:'f',code:'T',label:'Tree',x:0,y:0,radius:2,status:'existing'}],areas:[],notes:['Example note.']};
 await page.getByRole('button',{name:'Open measured plan'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByLabel('Measured plan file').setInputFiles({name:'example.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(plan))});
 await expect(dialog.getByRole('heading',{name:'Example measured bed'})).toBeVisible();
 await expect(dialog.locator('g[data-plant-id]')).toHaveCount(580);
 await expect(dialog.locator('g[data-status="deferred"]')).toHaveCount(41);
 await expect(dialog.locator('g[data-site-feature]')).toHaveCount(1);
 // Regression: SVG attributes must use SVG spelling, not React-style names.
 // Default 16px text and 1px outlines in this tiny coordinate system obscure the entire map.
 const sizes=await dialog.locator('g[data-plant-id]').first().evaluate(g=>{
   const label=g.querySelector('text')!,circle=g.querySelector('circle')!;
   const l=label.getBoundingClientRect(),c=circle.getBoundingClientRect();
   return {font:parseFloat(getComputedStyle(label).fontSize),stroke:parseFloat(getComputedStyle(circle).strokeWidth),textWidth:l.width,circleWidth:c.width,textHeight:l.height,circleHeight:c.height};
 });
 expect(sizes.font).toBeLessThan(.3);
 expect(sizes.stroke).toBeLessThan(.1);
 expect(sizes.textWidth).toBeLessThan(sizes.circleWidth);
 expect(sizes.textHeight).toBeLessThan(sizes.circleHeight);
 const feature=await dialog.locator('g[data-site-feature] circle').first().evaluate(el=>parseFloat(getComputedStyle(el).strokeWidth));
 expect(feature).toBeLessThan(.1);

 const first=dialog.locator('g[data-plant-id] circle').first(),fill=await first.getAttribute('fill');
 await dialog.getByRole('checkbox',{name:'Color-code measured plan by height'}).uncheck();
 expect(await first.getAttribute('fill')).not.toEqual(fill);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 await page.keyboard.press('Escape');
 expect(await panel.locator('.garden-grid .tile').evaluateAll(els=>els.map(el=>el.getAttribute('data-plant-id')))).toEqual(original);
 await page.reload();
 await page.getByRole('button',{name:'Open measured plan'}).click();
 await expect(page.getByRole('dialog').locator('g[data-plant-id]')).toHaveCount(580);
});
