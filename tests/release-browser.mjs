import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const load=async name=>JSON.parse(await readFile('catalogue/'+name+'.json','utf8'));
const [studios,experiments,builders]=await Promise.all(['studios','experiments','builders'].map(load));
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader'],...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
const widths=[320,360,390,430,768,1024,1440,1920],output='artifacts/release-browser';
const results=[],failures=[];
const scope=process.argv[2];
await mkdir(output,{recursive:true});
const url=(root,e)=>root+'#/experiment/'+e.slug;
const range=items=>{const a=[...items].sort((x,y)=>x-y);return {median:Math.round(a[Math.floor(a.length/2)]??0),p95:Math.round(a[Math.max(0,Math.ceil(a.length*.95)-1)]??0)};};

async function verify(page,root,entry){
 const start=performance.now();
 await page.goto(url(root,entry));await page.getByRole('heading',{level:1,name:entry.name,exact:true}).waitFor();
 if(entry.status==='Upcoming')await page.getByRole('heading',{name:'Planned for Phase '+entry.phase}).waitFor();
 else if(entry.mathverseRoute){
  const frame=page.frameLocator('iframe[title="MATHVERSE mathematical workspace"]');
  await frame.locator('canvas').first().waitFor({state:'attached'});
  assert.ok(!(await frame.locator('h1').first().innerText()).includes('not found'));
 }else if(entry.id==='2.1')await page.getByRole('textbox',{name:'Find an element'}).waitFor();
 else if(['CHEM-022','CHEM-BUILDER','CHEM-041','CHEM-EQUATION','BIO-GENETICS','QTM-041','QTM-CIRCUIT','MUS-COMPOSE','MUS-CLASSICAL','MUS-TALA','ILL-PERCEPTION','AI-NET','AI-VISION','AI-ATTENTION'].includes(entry.code)){
  const marker={'CHEM-022':'Molecular inspector','CHEM-BUILDER':'Molecular inspector','CHEM-041':'Balance an equation','CHEM-EQUATION':'Balance an equation','BIO-GENETICS':'Classroom sequence explorer','QTM-041':'Quantum state inspector','QTM-CIRCUIT':'Quantum state inspector','MUS-COMPOSE':'Composition and synthesis','MUS-CLASSICAL':'Indian and Western pitch laboratory','MUS-TALA':'Rhythm and Tala Builder','ILL-PERCEPTION':'Which line appears longer?','AI-NET':'Train a classifier','AI-VISION':'Local image processing','AI-ATTENTION':'Inspect a toy transformer'};
  await page.getByRole('heading',{name:marker[entry.code],exact:true}).first().waitFor();
 }else await page.locator('.inspector dl dd').first().waitFor();
 return performance.now()-start;
}
async function auditStudio(studio){
 const root=studio.id?base+'studios/'+studio.slug+'/':base+'portal/';
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(12500);
 const error=e=>{if(!failures.some(f=>f.studio===studio.slug&&f.error===e.message))failures.push({studio:studio.slug,stage:'pageerror',error:e.message});};
 page.on('pageerror',error);
 const records=experiments.filter(e=>e.studioId===studio.id),extras=builders.filter(e=>e.studioId===studio.id);
 const working=[...records.filter(e=>e.status!=='Upcoming'),...extras.filter(e=>e.status!=='Upcoming')];
 const timings=[];const failuresBefore=failures.filter(f=>f.studio===studio.slug).length;
 let online=0,offline=0,mobile=0,staticGuides=0;
 const failed=(stage,e,err)=>failures.push({studio:studio.slug,stage,id:e?.id??null,error:String(err?.message??err).split('\n')[0]});
 try{
  await page.goto(root);
  if(studio.id){await page.locator('.dashboard-lab').scrollIntoViewIfNeeded();await page.locator('.dashboard-lab canvas').first().waitFor();await page.evaluate(()=>window.scrollTo(0,0));}
  await page.screenshot({path:output+'/'+studio.slug+'-desktop.png'});
  for(const width of widths){
   await page.setViewportSize({width,height:width<=430?830:960});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
   if(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))mobile++;
   else failed('width '+width,null,'Horizontal page overflow');
   if(width===390)await page.screenshot({path:output+'/'+studio.slug+'-mobile.png'});
  }
  await page.setViewportSize({width:1440,height:900});
  for(const entry of records.concat(extras)){
   try{timings.push(await verify(page,root,entry));online++;}catch(err){failed('online',entry,err);}
  }
  if(studio.id){
   for(const entry of records.filter(e=>e.status!=='Upcoming')){
    const r=await context.request.get(root+'guide/'+entry.slug+'.html');
    if(r.ok()&&(await r.text()).includes('Open interactive experiment'))staticGuides++;else failed('guide',entry,r.status());
   }
  }
  await page.goto(root+'#/settings');
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),undefined,{timeout:45000});
  if(!(await page.getByText('Offline assets cached for this application.').isVisible()))await page.reload();
  await page.getByText('Offline assets cached for this application.').waitFor();
  if(studio.id===13){
   await page.goto(root+'mathverse/settings');
   await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.includes('/mathverse/sw.js'));
  }
  await context.setOffline(true);
  await page.reload();
  for(const entry of working){
   try{await verify(page,root,entry);offline++;}catch(err){failed('offline',entry,err);}
  }
  if(records.some(e=>e.status!=='Upcoming')){
   await page.goto(root+'learn/');await page.getByRole('heading',{name:'Learning library',level:1}).waitFor();
  }
 }catch(err){failed('studio',null,err);}
 finally{await context.close();}
 results.push({studioId:studio.id,studio:studio.name,slug:studio.slug,catalogue:records.length,builders:extras.length,online,offline,working:working.length,viewportChecks:mobile,staticGuides,routeReadyMs:range(timings),issues:failures.filter(f=>f.studio===studio.slug).length-failuresBefore});
 console.log(studio.slug+' '+online+'/'+(records.length+extras.length)+' online; '+offline+'/'+working.length+' offline; '+mobile+'/'+widths.length+' viewport checks.');
}
try{
 const queue=[{id:0,slug:'portal',name:'AIMER Discovery Studios'},...studios].filter(s=>!scope||s.slug===scope);
 assert.ok(queue.length,'Unknown audit scope');
 await Promise.all(Array.from({length:4},async()=>{let item;while((item=queue.shift())){await auditStudio(item);}}));
}finally{
 const filename=scope&&/^[a-z-]+$/.test(scope)?'/results-'+scope+'.json':'/results.json';
 await writeFile(output+filename,JSON.stringify({results:results.sort((a,b)=>a.studioId-b.studioId),failures},null,2)+'\n');
 await browser.close();await new Promise(resolve=>server.close(resolve));
}
assert.deepEqual(failures,[]);
