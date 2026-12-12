import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {serve} from '../scripts/serve.mjs';

const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const batches=[
 {studio:'chemistry-studio',ids:['cross.2']},
 {studio:'mechanical-studio',studioId:3,names:['Bearing Loads','Fatigue Cycles','Bolt preload and joint separation','Shaft runout measurement','Critical shaft speed','True stress and strain','Diesel cycle cutoff ratio','Gear backlash adjustment','Otto cycle pressure trace']},
 {studio:'mechanical-studio',studioId:3,names:['Worm drive self-locking','Stress concentration around a hole','Drill point geometry','Brayton compressor pressure ratio','Timing belt pitch selection','Tool nose radius roughness','Refrigeration coefficient of performance','Thermal stress in a restrained bar','Woodruff key shear','Thermal growth allowance','Pneumatic cylinder sizing']}
];
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const evidence='artifacts/continuation-batches.json';
const retained=await readFile(evidence,'utf8').then(JSON.parse).catch(error=>{
 if(error.code==='ENOENT')return [];
 throw error;
});
const report=[];
try{
 for(const batch of batches){
  const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:840}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const records=batch.ids?batch.ids.map(id=>catalogue.find(e=>e.id===id)):batch.names.map(name=>catalogue.find(e=>e.studioId===batch.studioId&&e.name===name));
  const root='http://127.0.0.1:'+server.address().port+'/studios/'+batch.studio+'/';
  try{
   for(const e of records){
    assert.equal(e.status,'Beta');
    await page.goto(root+'#/experiment/'+e.slug);
    await page.getByRole('heading',{name:e.name,level:1,exact:true}).waitFor();
    const metric=page.locator('.inspector dl dd').first();
    await metric.waitFor();
    const before=await metric.innerText();
    const details=page.locator('details.parameters');
    await details.locator('summary').click();
    const field=details.locator('input[type=range]').first();
    await field.press('End');
    const after=await metric.innerText();
    assert.ok(!/NaN|Infinity/.test(after));
    if(e.name!=='Bolt preload and joint separation'&&e.name!=='Shaft runout measurement')assert.notEqual(before,after,e.name);
    const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'CSV',exact:true}).click()]);
    assert.match(await readFile(await file.path(),'utf8'),/^series,x,y/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   }
   await page.goto(root+'#/settings');
   await page.getByText('Offline assets cached for this application.').waitFor();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await context.setOffline(true);
   for(const e of records){
    await page.goto(root+'#/experiment/'+e.slug);await page.reload();
    await page.locator('.inspector dl dd').first().waitFor();
   }
   assert.deepEqual(errors,[]);
   report.push({studio:batch.studio,verifiedIds:records.map(e=>e.id),mobile:true,offline:true,csv:true});
   const refreshed=new Set(report.flatMap(item=>item.verifiedIds));
   await writeFile(evidence,JSON.stringify([...report,...retained.filter(item=>!item.verifiedIds.some(id=>refreshed.has(id)))],null,2)+'\n');
   console.log(batch.studio+' '+records.length+' new experiments passed.');
  }finally{await context.close();}
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
