import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const catalogue = JSON.parse(await readFile('catalogue/experiments.json', 'utf8'));
const entries = catalogue.filter(e => e.studioId === 7 && e.status !== 'Upcoming');
const screenshots = process.env.EARTH_STUDIO_SCREENSHOTS;
if (screenshots) await mkdir(screenshots, {recursive: true});
const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
const server = serve(0);
await new Promise(resolve => server.once('listening', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/studios/earth-studio/';
try {
  const context = await browser.newContext({viewport: {width: 1672, height: 941}, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const canvas = page.locator('.experiment-canvas canvas').first();
  const picture = () => canvas.evaluate(el => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(el.toDataURL())))));
  const metrics = page.locator('.inspector dl').first();
  const capture = (name, target = canvas) => screenshots && target.screenshot({path: join(screenshots, name + '.png')});

  await page.goto(base);
  await canvas.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await capture('dashboard', page.locator('body'));
  assert.equal(await page.locator('.domain-card .earth-category-art').count(), 9);
  const boundary = page.getByLabel('Plate boundary', {exact: true});
  const convergent = await picture();
  const bounds = await canvas.boundingBox();
  await canvas.click({position:{x:bounds.width*.84,y:bounds.height*.86}});
  await page.locator('.earth-region').getByText('Asthenosphere',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Clear selection'}).click();
  const pngButton = page.getByRole('button',{name:'PNG',exact:true});
  const [png] = await Promise.all([page.waitForEvent('download'),pngButton.click()]);
  assert.equal(png.suggestedFilename(), 'dynamic-earth-simulator.png');
  await page.getByRole('spinbutton', {name: 'Plate speed numeric value'}).fill('6');
  await page.getByRole('spinbutton', {name: 'Elapsed time offset numeric value'}).fill('3');
  assert.match(await metrics.innerText(), /180 km/);
  await page.getByRole('spinbutton', {name: 'Subduction dip numeric value'}).fill('45');
  assert.match(await metrics.innerText(), /Idealized depth at 100 km\s+100 km/);
  assert.notEqual(await picture(), convergent);
  await boundary.selectOption('1');
  const divergent = await picture();
  assert.notEqual(divergent, convergent);
  await capture('dynamic-earth-divergent');
  await boundary.selectOption('2');
  assert.notEqual(await picture(), divergent);
  await capture('dynamic-earth-transform');
  await boundary.selectOption('3');
  const islandArc = await picture();
  assert.notEqual(islandArc, convergent);
  assert.match(await metrics.innerText(), /Idealized depth/);
  await capture('dynamic-earth-island-arc');
  await boundary.selectOption('4');
  assert.notEqual(await picture(), islandArc);
  assert.doesNotMatch(await metrics.innerText(), /Idealized depth/);
  await capture('dynamic-earth-collision');
  await boundary.selectOption('0');
  await page.getByRole('button', {name: 'View in 3D'}).click();
  await page.getByRole('img', {name: 'Interactive three-dimensional scientific model'}).waitFor();
  await capture('dynamic-earth-terrain');
  const mapResponse=page.waitForResponse(response=>response.url().includes('earth-blue-marble-') && response.ok());
  await page.getByLabel('3D Earth view').selectOption('Globe');
  await (await mapResponse).finished();
  await page.getByRole('img', {name: 'Interactive three-dimensional scientific model'}).waitFor();
  await capture('dynamic-earth-globe');
  await page.getByRole('button', {name: 'Return to 2D'}).click();
  await page.getByLabel('Visualization mode').selectOption('Scientific');
  await boundary.selectOption('0');
  await capture('dynamic-earth-scientific');

  await page.goto(base+'#/experiments');
  await page.getByLabel('Earth science category').selectOption('Earth Interior');
  assert.equal(await page.locator('.earth-library-card').count(),3);
  const favorite=page.getByRole('button',{name:"Favorite: Earth's Internal Structure",exact:true});
  await favorite.click();
  await page.getByRole('button',{name:"Remove favorite: Earth's Internal Structure",exact:true}).waitFor();
  await page.goto(base+'#/favorites');
  await page.getByRole('link',{name:/Earth's Internal Structure/}).waitFor();
  const defaultFrames = new Set();
  for (const entry of entries) {
    await page.goto(base + '#/experiment/' + entry.slug);
    await page.getByRole('heading', {name: entry.name, exact: true, level: 1}).waitFor();
    await metrics.locator('dd').first().waitFor();
    const original = await picture();
    defaultFrames.add(original);
    await capture(entry.id.replace('.', '-') + '-' + entry.slug);
    if (['7.9','7.25'].includes(entry.id)) {
      await page.getByRole('button',{name:'View in 3D'}).click();
      const spatial=page.getByRole('img',{name:'Interactive three-dimensional scientific model'});
      await spatial.waitFor();
      const before=await spatial.screenshot();
      const box=await spatial.boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width/2+60,box.y+box.height/2+20,{steps:8});
      await page.mouse.up();
      assert(!before.equals(await spatial.screenshot()),entry.name+' responds to rotation');
      await capture(entry.slug+'-3d',spatial);
      await page.getByRole('button',{name:'Return to 2D'}).click();
    }
    const originalMetrics = await metrics.innerText();
    const inputs = page.locator('.parameters .parameter');
    let responds = false;
    for (const [i, parameter] of entry.parameters.entries()) {
      const control = inputs.nth(i);
      if (parameter.choices) await control.locator('select').selectOption(String(parameter.value === parameter.max ? parameter.min : parameter.max));
      else {
        const slider = control.locator('input[type=range]');
        await slider.press(parameter.value === parameter.min ? 'End' : 'Home');
      }
      const measurement = await metrics.innerText();
      assert(!/NaN|Infinity/.test(measurement), entry.name + ' has nonfinite measurements');
      if (measurement !== originalMetrics || await picture() !== original) { responds = true; break; }
    }
    assert(responds, entry.name + ' did not update');
  }
  assert.equal(defaultFrames.size, entries.length);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await metrics.locator('dd').first().waitFor();
  await page.goto(base);
  await canvas.waitFor();
  await page.setViewportSize({width: 390, height: 844});
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
  await capture('dashboard-mobile', page.locator('body'));
  assert.deepEqual(errors, []);
  console.log('Verified ' + entries.length + ' distinct experiment canvases, builder controls, mobile layout and offline reload.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}





