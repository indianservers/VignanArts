import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir, readFile,stat,writeFile } from 'node:fs/promises';
import { serve } from '../scripts/serve.mjs';

const apps={1:'physics',5:'light',12:'spacetime'};
const parse=async file=>JSON.parse(await readFile(file,'utf8'));
const [catalogue,builders]=await Promise.all([parse('catalogue/experiments.json'),parse('catalogue/builders.json')]);
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port+'/studios/';
const browser=await chromium.launch({...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,reducedMotion:'reduce'});
const page=await context.newPage();
page.setDefaultTimeout(15000);
const errors=[];
const stats=[];
const out='artifacts/phase2-screenshots';
const route=(entry)=>base+apps[entry.studioId]+'-studio/#/experiment/'+entry.slug;
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
await mkdir(out,{recursive:true});
try{
 for(const [id,name] of Object.entries(apps)){
   const scoped=catalogue.filter(e=>e.studioId===Number(id)&&e.code&&e.phase!==9&&e.status!=='Upcoming');
   const labs=builders.filter(e=>e.studioId===Number(id));
   const root=base+name+'-studio/';
   await page.goto(root);
   await page.locator('.dashboard-lab canvas').first().waitFor();
   await page.screenshot({path:out+'/'+name+'-dashboard.png'});
   const timings=[];
   for(const entry of [...scoped,...labs]){
     const start=performance.now();
     await page.goto(route(entry));
     await page.getByRole('heading',{name:entry.name,exact:true}).waitFor();
     await page.locator('.inspector dl dd').first().waitFor();
     assert.ok((await page.locator('.inspector dl').innerText()).trim());
     timings.push(performance.now()-start);
     if(['PHY-015','PHY-061','OPT-BENCH','OPT-040','REL-045','REL-SCENARIO','REL-040'].includes(entry.code)){
       await page.screenshot({path:out+'/'+entry.slug+'.png'});
     }
   }
   console.log(name+': '+scoped.length+' experiment routes and '+labs.length+' builder routes online');
   await page.goto(root+'#/settings');
   await page.getByText('Offline assets cached for this application.').waitFor();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await context.setOffline(true);
   await page.reload();
   for(const entry of [...scoped,...labs]){
      await page.goto(route(entry));
      await page.getByRole('heading',{name:entry.name,exact:true}).waitFor();
      await page.locator('.inspector dl dd').first().waitFor();
   }
   await context.setOffline(false);
   timings.sort((a,b)=>a-b);
   stats.push({studio:name,experiments:scoped.length,builders:labs.length,offline:scoped.length+labs.length,medianRouteReadyMs:Math.round(timings[Math.floor(timings.length*.5)]),p95RouteReadyMs:Math.round(timings[Math.min(timings.length-1,Math.floor(timings.length*.95))])});
   console.log(name+': offline routes passed after a network-disabled reload');
 }

 const bench=builders.find(e=>e.code==='OPT-BENCH');
 await page.goto(route(bench));
 await page.locator('.inspector dl dd').first().waitFor();
 await page.getByLabel('Second component',{exact:true}).selectOption({label:'Glass slab'});
 assert.equal(await page.getByLabel('Second component',{exact:true}).inputValue(),'6');
 const canvas=page.getByRole('img',{name:'Optical Bench Builder simulation'});
 const bounds=await canvas.boundingBox();
 assert.ok(bounds);
 const before=await page.locator('.inspector dl').innerText();
 await page.mouse.move(bounds.x+bounds.width*.36,bounds.y+bounds.height*.5);
 await page.mouse.down();
 await page.mouse.move(bounds.x+bounds.width*.46,bounds.y+bounds.height*.62,{steps:8});
 await page.mouse.up();
 assert.notEqual(await page.locator('.inspector dl').innerText(),before,'drag updates measured rays');
 await page.getByRole('button',{name:'Save project'}).click();
 await page.getByRole('status').filter({hasText:'Project saved'}).waitFor();
 await page.getByRole('link',{name:'Saved Projects',exact:true}).click();
 await page.getByRole('link',{name:'Optical Bench Builder',exact:true}).click();
 assert.notEqual(await page.locator('.inspector dl').innerText(),before,'saved bench keeps positions');
 await page.getByRole('button',{name:'Pin comparison'}).click();
 await page.getByRole('img',{name:'Reference configuration simulation'}).waitFor();
 await page.getByRole('button',{name:'End comparison'}).click();
 await page.getByRole('button',{name:'Classroom',exact:true}).click();
 assert.equal(await page.locator('.workspace .parameters').count(),0);
 await page.getByRole('button',{name:'Exit classroom'}).click();

 const projectile=catalogue.find(e=>e.code==='PHY-002');
 await page.goto(route(projectile));
 await page.getByRole('button',{name:'Low launch speed'}).click();
 assert.notEqual(await page.getByLabel('Launch speed numeric value').inputValue(),'20');
 await page.getByRole('button',{name:'Try This',exact:true}).click();
 await page.locator('.phase2-challenges form').first().waitFor();
 await page.getByRole('button',{name:'Explanation',exact:true}).click();
 await page.getByRole('heading',{name:'Expected initial readings'}).waitFor();
 await page.getByRole('button',{name:'Measurements',exact:true}).click();
 await page.getByRole('button',{name:'Reset parameters'}).click();
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 const [json]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'JSON',exact:true}).click()]);
 assert.ok(json.suggestedFilename().endsWith('.json'));
 const record=page.getByRole('button',{name:'Record WebM',exact:true});
 let webmVerified=false;
 if(await record.isVisible()){
   const [video]=await Promise.all([page.waitForEvent('download'),record.click()]);
   assert.ok(video.suggestedFilename().endsWith('.webm'));
   assert.ok((await stat(await video.path())).size>0);
   webmVerified=true;
 }
 const disk=catalogue.find(e=>e.code==='PHY-024');
 await page.goto(route(disk));
 await page.getByRole('button',{name:'View in 3D'}).click();
 await page.getByRole('img',{name:'Interactive three-dimensional scientific model'}).waitFor();
 await page.screenshot({path:out+'/rotation-webgl.png'});
 await page.getByRole('button',{name:'3D view'}).click();

 for(const width of [390,768,1280]){
   await page.setViewportSize({width,height:850});
   for(const entry of [projectile,bench,builders.find(e=>e.code==='REL-SCENARIO')]){
     await page.goto(route(entry));
     await page.locator('.inspector dl dd').first().waitFor();
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,entry.slug+' viewport '+width);
     if(width===390)await page.screenshot({path:out+'/'+entry.slug+'-mobile.png'});
   }
 }
 assert.deepEqual(errors,[]);
 await writeFile('artifacts/phase2-browser-metrics.json',JSON.stringify({studioResults:stats,webmVerified,pageErrors:errors},null,2)+'\n');
 console.log('Verified '+stats.reduce((sum,s)=>sum+s.experiments,0)+' flagship experiments online and offline, plus builder controls, save restoration, presets, comparison, WebGL, mobile and export.');
}finally{
 await browser.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
