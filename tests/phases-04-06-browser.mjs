import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { serve } from '../scripts/serve.mjs';

const json=async name=>JSON.parse(await readFile('catalogue/'+name+'.json','utf8'));
const [studios,experiments,builders]=await Promise.all(['studios','experiments','builders'].map(json));
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port+'/studios/';
const folder='artifacts/phases-04-06';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,reducedMotion:'reduce'});
const page=await context.newPage();
page.setDefaultTimeout(12000);
const results=[],errors=[];
page.on('pageerror',error=>errors.push(error.message));

async function verify(root,entry){
 await page.goto(root+'#/experiment/'+entry.slug);
 await page.getByRole('heading',{name:entry.name,exact:true}).waitFor();
 if(entry.status==='Upcoming')await page.getByRole('heading',{name:'Planned for Phase '+entry.phase}).waitFor();
 else await page.locator('.inspector dl dd').first().waitFor();
}
try{
 for(const id of [3,16,19,4,18,9,6,7,8]){
  const studio=studios.find(s=>s.id===id),root=base+studio.slug+'/';
  const all=experiments.filter(e=>e.studioId===id&&e.phase!==9),working=all.filter(e=>e.status!=='Upcoming');
  const labs=builders.filter(e=>e.studioId===id&&e.phase>=4&&e.phase<=6);
  const flagship=labs[0];
  await page.goto(root);
  await page.locator('.dashboard-lab').scrollIntoViewIfNeeded();
  await page.locator('.dashboard-lab canvas').first().waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:folder+'/'+studio.slug+'-dashboard.png'});
  for(const entry of [...working,...labs,...all.filter(e=>e.status==='Upcoming').slice(0,1)])await verify(root,entry);
  await verify(root,flagship);
  const control=page.locator('.parameters input[type=range]').first();
  const before=await page.locator('.inspector dl').first().innerText();
  await control.focus();await control.press('Home');await control.press('ArrowRight');
  await page.waitForFunction(before=>document.querySelector('.inspector dl')?.textContent!==before,before);
  for(const format of ['JSON','CSV','PNG','SVG',...(id===19?['OBJ']:[])]){
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:format,exact:true}).click()]);
   const bytes=await readFile(await download.path());
   assert.ok(bytes.length>32,studio.slug+' '+format);
   if(format==='JSON')assert.equal(JSON.parse(bytes).experiment,flagship.id);
   if(format==='OBJ')assert.match(bytes.toString(),/^f \d+ \d+ \d+/m);
  }
  if([19,18,7].includes(id)){
   await page.getByRole('button',{name:'View in 3D'}).click();
   await page.getByRole('img',{name:'Interactive three-dimensional scientific model'}).waitFor();
   await page.getByRole('button',{name:'3D view',exact:true}).click();
  }
  if(id===6){
   const view=page.getByLabel('View',{exact:true});
   assert.equal(await view.locator('option').count(),20);
   for(let i=0;i<20;i++){
    await view.selectOption(String(i));
    const measurements=await page.locator('.inspector dl').first().innerText();
    assert.ok(measurements.length>0&&!measurements.includes('NaN'),i);
   }
  }
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await page.locator('.inspector dl dd').first().waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),studio.slug+' mobile overflow');
  await page.screenshot({path:folder+'/'+studio.slug+'-mobile.png',fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(root+'#/settings');
  await page.getByText('Offline assets cached for this application.').waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  for(const entry of [...working,...labs])await verify(root,entry);
  await context.setOffline(false);
  results.push({studio:studio.slug,target:all.length,working:working.length,upcoming:all.length-working.length,builders:labs.length,offlineRoutes:working.length+labs.length});
  console.log(studio.slug+': '+working.length+' working / '+all.length+', '+labs.length+' builders verified.');
  await writeFile(folder+'/browser-results.json',JSON.stringify({results,errors},null,2)+'\n');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
