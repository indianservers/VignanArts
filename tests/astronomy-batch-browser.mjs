import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const ids='6 10 13 18 19 20 25 27 30 32 33 34 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 54 55 56 57 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 78'
 .split(' ').map(n=>'6.'+n);
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const entries=ids.map(id=>catalogue.find(entry=>entry.id===id));
assert.equal(entries.length,50);
assert.ok(entries.every(entry=>entry?.status==='Beta'&&entry.parameters.length>1&&entry.exports.includes('CSV')));
assert.equal(new Set(entries.map(entry=>entry.model)).size,50);
const screenshots='artifacts/astronomy-batch';
await mkdir(screenshots,{recursive:true});
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
await context.addInitScript(()=>{
 const create=URL.createObjectURL.bind(URL);
 const csvBlobs=new Map();
 URL.createObjectURL=blob=>{
  const url=create(blob);
  if(blob.type==='text/csv')csvBlobs.set(url,blob);
  return url;
 };
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){
  const csv=csvBlobs.get(this.href);
  if(csv&&this.download.endsWith('.csv')){
   csvBlobs.delete(this.href);
   window.astronomyCsv=csv.text();
   if(window.astronomyCaptureOnly)return;
  }
  click.call(this);
 };
});
const page=await context.newPage(), errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.setDefaultTimeout(10000);
const root='http://127.0.0.1:'+server.address().port+'/studios/cosmic-studio/';
const route=entry=>root+'#/experiment/'+entry.slug;
const canvas=page.locator('.experiment-canvas canvas');
const metrics=page.locator('.inspector dl').first();
const visiblePicture=()=>canvas.evaluate(el=>new Promise(resolve=>
 requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(el.toDataURL())))
));
try{
 for(const entry of entries){
  await page.goto(route(entry));
  await page.getByRole('heading',{name:entry.name,level:1,exact:true}).waitFor();
  await metrics.locator('dd').first().waitFor();
  await canvas.waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),entry.name+' overflows');
  const controls=page.locator('details.parameters');
  if(await controls.getAttribute('open')===null)await controls.locator('summary').click();
  const first=controls.locator('.parameter').first();
  if(entry.parameters[0].choices)await first.locator('select').selectOption(String(entry.parameters[0].max));
  else await first.locator('input[type=range]').press('End');
  const high=await metrics.innerText();
  const highPicture=await visiblePicture();
  const firstDownload=entry===entries[0];
  await page.evaluate(captureOnly=>{window.astronomyCsv=undefined;window.astronomyCaptureOnly=captureOnly;},!firstDownload);
  const csvButton=page.getByRole('button',{name:'CSV',exact:true});
  if(firstDownload){
   const [csv]=await Promise.all([page.waitForEvent('download'),csvButton.press('Enter')]);
   assert.match(await readFile(await csv.path(),'utf8'),/^series,x,y\n/);
  }else await csvButton.press('Enter');
  const values=await page.evaluate(()=>window.astronomyCsv);
  assert.match(values,/^series,x,y\n/);
  if(entry.parameters[0].choices)await first.locator('select').selectOption('0');
  else await first.locator('input[type=range]').press('Home');
  const low=await metrics.innerText();
  const lowPicture=await visiblePicture();
  assert.ok(!/NaN|Infinity/.test(high+low+values),entry.name);
  assert.ok(high!==low||highPicture!==lowPicture,entry.name+' first control did not change its output');
  await page.getByRole('button',{name:'Single step',exact:true}).press('Enter');
  console.log('Interaction and CSV',entry.id,entry.name);
 }
 await page.setViewportSize({width:1280,height:850});
 for(const id of ['6.6','6.37','6.49','6.50','6.71','6.75','6.78']){
  const entry=entries.find(item=>item.id===id);
  await page.goto(route(entry));
  await page.getByRole('heading',{name:entry.name,level:1,exact:true}).waitFor();
  await canvas.screenshot({path:screenshots+'/'+entry.slug+'.png'});
  if(entry.renderer.includes('WebGL2')){
   await page.getByRole('button',{name:'View in 3D'}).click();
   const spatial=page.getByRole('img',{name:'Interactive three-dimensional scientific model'});
   await spatial.waitFor();
   await spatial.screenshot({path:screenshots+'/'+entry.slug+'-3d.png'});
   if(id==='6.78'){
    const before=await spatial.screenshot();
    const box=await spatial.boundingBox();
    await page.mouse.move(box.x+box.width*.54,box.y+box.height*.55);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.68,box.y+box.height*.37,{steps:6});
    await page.mouse.up();
    assert.ok(!before.equals(await spatial.screenshot()),'Orbit drag did not rotate the 3D view');
   }
  }
 }
 const jeans=entries.find(entry=>entry.id==='6.69');
 await page.goto(route(jeans));
 await page.getByRole('heading',{name:jeans.name,level:1,exact:true}).waitFor();
 const elapsed=page.locator('input[aria-label="Elapsed time / gravitational time numeric value"]');
 const beforeDrag=await elapsed.inputValue();
 const scene=await canvas.boundingBox();
 const x=scene.x+scene.width*(.5+(-.82+1.64*Number(beforeDrag)/3.5)*.43);
 const y=scene.y+scene.height*(.5+.73*.43);
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.move(x-38,y,{steps:5});
 await page.mouse.up();
 assert.notEqual(await elapsed.inputValue(),beforeDrag,'Dragging the elapsed-time marker did not scrub time');
 await page.goto(root+'#/settings');
 await page.getByText('Offline assets cached for this application.').waitFor();
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 await context.setOffline(true);
 for(const entry of entries){
  await page.goto(route(entry));
  await page.reload();
  await metrics.locator('dd').first().waitFor();
 }
 assert.deepEqual(errors,[]);
 console.log('Verified all 50 Astronomy routes with mobile controls, CSV and offline reopening.');
}finally{
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
