import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const batch=process.argv[2]??'statics';
const fluid=batch.startsWith('fluid-'),studioId=fluid?4:3;
const studio=fluid?'fluid-studio':'mechanical-studio';
const source=await readFile('packages/experiment-framework/combined/'+(fluid?batch:'mechanical-'+batch)+'.ts','utf8');
const names=[...source.matchAll(/(?:add\(|lab\((?:mechanical|fluid),)'([^']+)'/g)].map(match=>match[1]);
if(batch==='dynamics')names.push('Build a Feedback-Controlled Transmission');
if(batch==='fluid-dynamics')names.push('Trace a Watershed Contaminant Pulse');
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const entries=names.map(name=>catalogue.find(e=>e.studioId===studioId&&e.name===name));
assert.ok(entries.length>0&&entries.every(e=>e?.status==='Beta'));
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:840}});
const page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const root='http://127.0.0.1:'+server.address().port+'/studios/'+studio+'/';
try{
 for(const entry of entries){
  await page.goto(root+'#/experiment/'+entry.slug);
  await page.getByRole('heading',{name:entry.name,level:1,exact:true}).waitFor();
  const metrics=page.locator('.inspector dl').first();
  await metrics.locator('dd').first().waitFor();
  const initial=await metrics.innerText();
  const details=page.locator('details.parameters');
  if((await details.getAttribute('open'))===null)await details.locator('summary').click();
  const control=details.locator('input[type=range]').first();
  await control.focus();await control.press('Home');
  const first=await metrics.innerText();
  await control.press('End');
  let last=await metrics.innerText();
  if(first===last&&first===initial){await control.press('ArrowLeft');last=await metrics.innerText();}
  assert.ok(!/NaN|Infinity/.test(first+last),entry.name);
  assert.ok(first!==last||first!==initial,entry.name+' failed to change readouts');
  await details.locator('summary').click();
  await page.getByRole('button',{name:'Single step',exact:true}).click();
  const [csv]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'CSV',exact:true}).click()]);
  assert.match(await readFile(await csv.path(),'utf8'),/^series,x,y\n/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),entry.name);
 }
 await page.goto(root+'#/settings');
 await page.getByText('Offline assets cached for this application.').waitFor();
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 await context.setOffline(true);
 for(const entry of entries){
  await page.goto(root+'#/experiment/'+entry.slug);await page.reload();
  await page.locator('.inspector dl dd').first().waitFor();
 }
 assert.deepEqual(errors,[]);
 const file='artifacts/continuation-batches.json';
 const prior=JSON.parse(await readFile(file,'utf8'));
 const row={studio,batch,verifiedIds:entries.map(e=>e.id),mobile:true,offline:true,csv:true};
 await writeFile(file,JSON.stringify([...prior.filter(item=>item.batch!==batch),row],null,2)+'\n');
 console.log('Verified '+entries.length+' '+batch+' labs with interaction, stepping, mobile, CSV and offline.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
