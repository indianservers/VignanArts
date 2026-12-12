import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

export async function verifyConceptBatch({selected,drags=[],imageIds=[],capture,auditionStudio,checkExplanation=false,checkDistinct=false}){
 const catalogue = JSON.parse(await readFile('catalogue/experiments.json','utf8'));
 const entries = selected.map(id=>catalogue.find(e=>e.id===id));
 assert(entries.length>0);
 assert.equal(new Set(selected).size,selected.length);
 assert(entries.every(e=>e?.status==='Beta'&&e.parameters.length>=2&&e.exports.includes('CSV')));
 assert.equal(new Set(entries.map(e=>e.model)).size,entries.length);
 const studios = Object.fromEntries(JSON.parse(await readFile('catalogue/studios.json','utf8')).map(s=>[s.id,s.slug]));
 if(capture) await mkdir(capture,{recursive:true});
 const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 const server = serve(0);
 await new Promise(resolve=>server.once('listening',resolve));
 const base = 'http://127.0.0.1:'+server.address().port+'/studios/';
 const root = studio=>base+studios[studio]+'/';
 const route = entry=>root(entry.studioId)+'#/experiment/'+entry.slug;
 const images = new Set(imageIds);

 try {
  const context = await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
  if(auditionStudio) await context.addInitScript(()=>{
   const play=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer){
     let peak=0;
     for(let ch=0;ch<this.buffer.numberOfChannels;ch++){
      for(const sample of this.buffer.getChannelData(ch))peak=Math.max(peak,Math.abs(sample));
     }
     window.testAudition={peak,length:this.buffer.length,channels:this.buffer.numberOfChannels};
    }
    return play.apply(this,args);
   };
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(10000);
  const metrics = page.locator('.inspector dl').first();
  const canvas = page.locator('.experiment-canvas canvas');
  const drawer = page.locator('details.parameters');
  const defaultPictures = new Set();

  async function picture() {
   return canvas.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(el.toDataURL())))));
  }

  for(const entry of entries){
   await page.goto(route(entry));
   await page.getByRole('heading',{name:entry.name,level:1,exact:true}).waitFor();
   await metrics.locator('dd').first().waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),entry.name+' overflows');
   if(capture&&images.has(entry.id)) await page.locator('.experiment-view').screenshot({path:join(capture,entry.slug+'-mobile.png')});
   const originalPicture = await picture();
   if(checkDistinct)defaultPictures.add(originalPicture);
   const originalMetrics = await metrics.innerText();
   if(checkExplanation){
    await page.getByRole('button',{name:'Explanation',exact:true}).click();
    await page.locator('.inspector').getByText(entry.model,{exact:true}).waitFor();
    await page.getByRole('button',{name:'Measurements',exact:true}).click();
   }
   if(auditionStudio===entry.studioId){
    await page.evaluate(()=>{window.testAudition=undefined;});
    const play=page.getByRole('button',{name:'Hear audio preview',exact:true});
    await play.evaluate(el=>el.scrollIntoView({block:'center'}));
    await play.click();
    await page.waitForFunction(()=>Boolean(window.testAudition));
    const audio=await page.evaluate(()=>window.testAudition);
    assert(audio.length>=1000&&audio.peak>.001&&audio.peak<=1,entry.name+' audition buffer');
    await page.getByRole('progressbar',{name:'Audio preview progress'}).waitFor();
    await page.getByRole('button',{name:'Stop audio preview',exact:true}).click();
    await play.waitFor();
   }
   if(await drawer.getAttribute('open')===null) await drawer.locator('summary').click();
   const controls = drawer.locator('.parameter');
   let responsive = false;
   for(const [index,p] of entry.parameters.entries()){
    const control = controls.nth(index);
    if(p.choices) {
     await control.locator('select').selectOption(String(p.value===p.max ? p.min : p.max));
    } else {
     const input = control.locator('input[type=range]');
     // A parameter may span a full cycle, so sample an interior value as well.
     const steps = Math.round((p.max-p.min)/p.step);
     await input.press('Home');
     if(steps>4&&p.value===p.min) await input.press('ArrowRight');
     if(steps<=4&&p.value===p.min) await input.press('End');
    }
    const current = await metrics.innerText();
    assert(!/NaN|Infinity/.test(current),entry.name);
    responsive ||= originalMetrics!==current || originalPicture!==await picture();
   }
   assert(responsive,entry.name+' controls did not change any visible output');
   if(await drawer.getAttribute('open')!==null) await drawer.locator('summary').click();
   const csv = page.getByRole('button',{name:'CSV',exact:true});
   await csv.evaluate(el=>el.scrollIntoView({block:'center'}));
   const [download] = await Promise.all([page.waitForEvent('download'),csv.click()]);
   const content = await readFile(await download.path(),'utf8');
   assert.match(content,/^series,x,y\n.+/);
   assert(!/NaN|Infinity/.test(content),entry.name+' produced non-finite CSV data');
   console.log('Mobile interaction and CSV',entry.id,entry.name);
  }
  if(checkDistinct)assert.equal(defaultPictures.size,entries.length,'duplicated default graphics');

  await page.setViewportSize({width:1440,height:980});

  for(const {id,equal,from,to} of drags){
   const entry = entries.find(e=>e.id===id);
   const url = route(entry);
   if(page.url()===url) await page.reload();
   else await page.goto(url);
   await page.getByRole('heading',{name:entry.name,level:1,exact:true}).waitFor();
   await metrics.locator('dd').first().waitFor();
   await canvas.scrollIntoViewIfNeeded();
   const before = await metrics.innerText();
   const beforePicture = await picture();
   const box = await canvas.boundingBox();
   const span = Math.min(box.width,box.height);
   const point = ([x,y])=>[
    box.x+box.width/2+x*.43*(equal?span:box.width),
    box.y+box.height/2-y*.43*(equal?span:box.height)
   ];
   await page.mouse.move(...point(from));
   await page.mouse.down();
   const [x,y] = point(to);
   await page.mouse.move(x,y,{steps:8});
   await page.mouse.up();
   assert(before!==await metrics.innerText()||beforePicture!==await picture(),entry.name+' direct manipulation');
   console.log('Direct canvas manipulation',entry.id,entry.name);
  }
  for(const entry of entries.filter(e=>e.renderer.includes('WebGL2'))){
   await page.goto(route(entry));
   await metrics.locator('dd').first().waitFor();
   await page.getByRole('button',{name:'View in 3D'}).click();
   const spatial = page.getByRole('img',{name:'Interactive three-dimensional scientific model'});
   await spatial.waitFor();
   const before = await spatial.screenshot();
   const bounds = await spatial.boundingBox();
   const x = bounds.x+bounds.width/2,y = bounds.y+bounds.height/2;
   await page.mouse.move(x,y);
   await page.mouse.down();
   await page.mouse.move(x+95,y-28,{steps:8});
   await page.mouse.up();
   const after = await spatial.screenshot();
   assert(!before.equals(after),entry.name+' did not respond to camera drag');
   if(capture) await spatial.screenshot({path:join(capture,entry.slug+'-3d.png')});
   await page.getByRole('button',{name:'Return to 2D',exact:true}).click();
   await canvas.waitFor();
   console.log('Rotatable 3D and 2D fallback',entry.id,entry.name);
  }

  for(const studio of new Set(entries.map(e=>e.studioId))){
   await page.goto(root(studio)+'#/settings');
   await page.getByText('Offline assets cached for this application.').waitFor();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  }
  await context.setOffline(true);
  for(const entry of entries){
   await page.goto(route(entry));
   await page.reload();
   await metrics.locator('dd').first().waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('All '+entries.length+' demos passed mobile interaction, CSV and offline reopening.');
 }finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
}
