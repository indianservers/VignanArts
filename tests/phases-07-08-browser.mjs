import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {serve} from '../scripts/serve.mjs';
const [studios,experiments,builders]=await Promise.all(['studios','experiments','builders'].map(async name=>JSON.parse(await readFile('catalogue/'+name+'.json','utf8'))));
const server=serve(0);await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port+'/studios/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader'],...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
const ctx=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:960},reducedMotion:'reduce'});
const page=await ctx.newPage();page.setDefaultTimeout(17000);
const output='artifacts/phases-07-08';
await mkdir(output,{recursive:true});
const states=[],errors=[];
page.on('pageerror',error=>errors.push(error.message));
const markers={'MUS-COMPOSE':'Composition and synthesis','MUS-CLASSICAL':'Indian and Western pitch laboratory','MUS-TALA':'Rhythm and Tala Builder','ILL-PERCEPTION':'Which line appears longer?','AI-NET':'Train a classifier','AI-VISION':'Local image processing','AI-ATTENTION':'Inspect a toy transformer'};
const download=async button=>{
 const [file]=await Promise.all([page.waitForEvent('download'),button.click()]);
 return readFile(await file.path());
};
async function verify(root,entry){
 await page.goto(root+'#/experiment/'+entry.slug);
 await page.locator('h1').filter({hasText:entry.name}).first().waitFor();
 if(entry.status==='Upcoming'){await page.getByRole('heading',{name:'Planned for Phase '+entry.phase}).waitFor();return;}
 if(entry.mathverseRoute){
  const frame=page.frameLocator('iframe[title="MATHVERSE mathematical workspace"]');
  await frame.locator('h1').first().waitFor();
  assert.ok(!(await frame.locator('h1').first().innerText()).includes('not found'),entry.name);
  await frame.locator('canvas').first().waitFor({state:'attached'});
 }else if(markers[entry.code])await page.getByRole('heading',{name:markers[entry.code],level:2,exact:true}).waitFor();
 else await page.locator('.inspector dl dd').first().waitFor();
}
async function flagship(root,labs,id){
 const lab=code=>labs.find(e=>e.code===code);
 if(id===10){
  await verify(root,lab('MUS-COMPOSE'));
  await page.getByRole('button',{name:'Add track'}).click();
  await page.getByRole('button',{name:'Track 3 step 1 empty',exact:true}).click();
  await page.getByRole('button',{name:'Save composition'}).click();
  await page.reload();
  await page.getByRole('button',{name:'Load composition'}).click();
  await page.getByRole('button',{name:'Track 3 step 1 C4',exact:true}).waitFor();
  assert.equal((await download(page.getByRole('button',{name:'MIDI',exact:true}))).subarray(0,4).toString(),'MThd');
  assert.equal((await download(page.getByRole('button',{name:'WAV',exact:true}))).subarray(0,4).toString(),'RIFF');
  await page.getByRole('button',{name:'Play loop'}).click();await page.locator('th.current').first().waitFor();await page.getByRole('button',{name:'Stop',exact:true}).click();
  await verify(root,lab('MUS-CLASSICAL'));
  assert.equal(await page.getByLabel('Collection').locator('option').count(),72);
  await page.getByLabel('System').selectOption('2');assert.equal(await page.getByLabel('Collection').locator('option').count(),10);
  await page.getByRole('button',{name:'Hear ascent'}).click();
  await page.getByRole('button',{name:'Stop audio'}).click();
  await verify(root,lab('MUS-TALA'));
  await page.getByRole('button',{name:'Play rhythm'}).click();await page.getByRole('button',{name:'Stop rhythm'}).click();
 }else if(id===11){
  await verify(root,lab('ILL-PLAY'));await page.getByLabel('Measurement overlay').selectOption('1');
  await page.getByText('Signed difference',{exact:true}).waitFor();
  assert.ok((await download(page.getByRole('button',{name:'SVG',exact:true}))).toString().includes('<svg'));
  await verify(root,lab('ILL-PERCEPTION'));await page.getByRole('button',{name:'Start trial'}).click();
  await page.getByRole('button',{name:'Equal',exact:true}).click();
  assert.match(await page.getByRole('status').last().innerText(),/\d+ ms/);
  await verify(root,lab('ILL-GEOMETRY'));await page.getByRole('button',{name:'View in 3D'}).click();
  await page.getByRole('img',{name:'Interactive three-dimensional scientific model'}).waitFor();
 }else if(id===13){
  await verify(root,lab('MAT-FORMULA'));
  const frame=page.frameLocator('iframe');
  await frame.getByRole('img',{name:'Formula visualization'}).waitFor();
  await frame.getByRole('button',{name:'Save formula',exact:true}).click();
  await frame.getByText('Formula saved in this browser.').waitFor();
  await frame.locator('button').filter({hasText:'Add to Art Studio'}).click();
  await frame.getByRole('heading',{name:/Mathematical Art Studio/}).waitFor();
  assert.equal((await download(frame.getByRole('button',{name:'PNG',exact:true}))).subarray(1,4).toString(),'PNG');
  await frame.getByRole('button',{name:'Save artwork',exact:true}).click();
  await frame.getByText('Artwork saved to the Gallery.').waitFor();
  await verify(root,lab('MAT-ART'));
 }else if(id===17){
  await verify(root,lab('AI-NET'));await page.getByRole('button',{name:'Train / resume'}).click();
  await page.waitForFunction(()=>Number([...document.querySelectorAll('dt')].find(n=>n.textContent==='Epoch')?.nextElementSibling?.textContent)>=20);
  const stop=page.getByRole('button',{name:'Pause',exact:true});if(await stop.isVisible())await stop.click();
  const training=JSON.parse(await download(page.getByRole('button',{name:'Export JSON'})));
  assert.ok(training.epoch>=20&&training.loss[0][1]>training.loss.at(-1)[1]);
  await verify(root,lab('AI-VISION'));
  await page.getByLabel('Operation').selectOption('1');
  assert.equal((await download(page.getByRole('button',{name:'Export PNG'}))).subarray(1,4).toString(),'PNG');
  await verify(root,lab('AI-ATTENTION'));
  await page.getByLabel('Input text').fill('a wave moves');
  await page.getByRole('button',{name:'Sample token'}).click();
  await page.getByText(/^Sampled /).waitFor();
  await verify(root,lab('AI-RL'));
  await page.getByText('Greedy path steps',{exact:true}).waitFor();
 }
}
try{
 for(const id of [10,11,13,17]){
  const studio=studios.find(e=>e.id===id),root=base+studio.slug+'/';
  const list=experiments.filter(e=>e.studioId===id&&e.phase!==9),working=list.filter(e=>e.status!=='Upcoming');
  const labs=builders.filter(e=>e.studioId===id&&e.phase>=7&&e.phase<=8);
  await page.goto(root);await page.locator('.dashboard-lab').scrollIntoViewIfNeeded();await page.locator('.dashboard-lab canvas').first().waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:output+'/'+studio.slug+'-desktop.png',fullPage:true});
  for(const entry of [...working,...labs,...list.filter(e=>e.status==='Upcoming').slice(0,1)])await verify(root,entry);
  await flagship(root,labs,id);
  await page.setViewportSize({width:390,height:844});
  await verify(root,labs[0]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:output+'/'+studio.slug+'-mobile.png',fullPage:true});
  await page.setViewportSize({width:1440,height:960});
  await page.goto(root+'#/settings');await page.getByText('Offline assets cached for this application.').waitFor();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  if(id===13){
   await page.goto(root+'mathverse/settings');await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.includes('/mathverse/sw.js'));
  }
  await ctx.setOffline(true);
  try{await page.reload();for(const entry of [...working,...labs])await verify(root,entry);}
  finally{await ctx.setOffline(false);}
  states.push({studio:studio.slug,target:list.length,working:working.length,upcoming:list.length-working.length,builders:labs.length,offline:working.length+labs.length});
  await writeFile(output+'/browser-results.json',JSON.stringify({studios:states,errors},null,2)+'\n');
  console.log(studio.slug+' '+working.length+'/'+list.length+' working catalogue routes; '+labs.length+' builder routes online and offline.');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
