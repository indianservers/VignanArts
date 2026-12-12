import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const directory='docs/weather-music-next-50';
const sections=await Promise.all(['01-13','14-26','27-38','39-50'].map(name=>readFile(join(directory,name+'.md'),'utf8')));
const ids=sections.flatMap(section=>[...section.matchAll(/^## ((?:9|10)\.\d+) /gm)].map(match=>match[1]));
assert.equal(ids.length,50);
assert.equal(new Set(ids).size,50);

const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const entries=ids.map(id=>catalogue.find(entry=>entry.id===id));
assert.ok(entries.every(entry=>entry?.status==='Beta'&&entry.exports.includes('CSV')));
const {outputFiles}=await build({
 stdin:{contents:"export {combinedModels} from './packages/experiment-framework/combined/models'; export {lateModels} from './packages/experiment-framework/late/models';",resolveDir:process.cwd()},
 bundle:true,platform:'node',format:'esm',write:false
});
const {combinedModels,lateModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const bank=(entry)=>entry.studioId===10?lateModels[10]:combinedModels[9];
const modelOf=(entry)=>bank(entry)[entry.slug];
assert.equal(new Set(entries.map(entry=>modelOf(entry)?.explanation)).size,50);

const artifact='artifacts/weather-music-next-50';
await mkdir(artifact,{recursive:true});
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
await context.addInitScript(()=>{
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  if(this.buffer){
   const length=this.buffer.length;
   const peak=Array.from({length:this.buffer.numberOfChannels},(_,i)=>this.buffer.getChannelData(i))
    .reduce((maximum,samples)=>samples.reduce((m,value)=>Math.max(m,Math.abs(value)),maximum),0);
   window.lastAudition={length,peak,channels:this.buffer.numberOfChannels,sampleRate:this.buffer.sampleRate};
  }
  return start.apply(this,args);
 };
 const objectUrl=URL.createObjectURL;
 const csv=new Map();
 URL.createObjectURL=blob=>{
  const url=objectUrl.call(URL,blob);
  if(blob.type==='text/csv')csv.set(url,blob);
  return url;
 };
 const anchorClick=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){
  const blob=csv.get(this.href);
  if(blob&&this.download.endsWith('.csv')){
   csv.delete(this.href);
   window.lastCsv=blob.text();
   if(window.captureCsv)return;
  }
  return anchorClick.call(this);
 };
});
const page=await context.newPage();
page.setDefaultTimeout(12000);
const errors=[],records=[];
page.on('pageerror',error=>errors.push(error.message));
const root=id=>'http://127.0.0.1:'+server.address().port+'/studios/'+(id===9?'weather':'music')+'-studio/';
const metrics=page.locator('.inspector > dl').first();
const parameters=page.locator('details.parameters');
const summary=parameters.locator('summary');
const canvas=page.locator('.experiment-canvas canvas');
const picture=()=>canvas.evaluate(element=>new Promise(resolve=>
 requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(element.toDataURL())))
));
const checkedGraphics=new Set();
const screenshots=new Set(['9.53','9.54','9.55','9.57','9.59','10.8','10.12','10.14','10.27','10.38','10.39','10.45','10.46','10.50','10.54']);

async function open(entry){
 await page.goto(root(entry.studioId)+'#/experiment/'+entry.slug);
 await page.getByRole('heading',{level:1,name:entry.name,exact:true}).waitFor();
 await metrics.locator('dd').first().waitFor();
 await canvas.waitFor();
}
async function drawer(open){
 if((await parameters.getAttribute('open')!==null)!==open)await summary.click();
}
function inputField(index,parameter){
 return parameters.locator('.parameter').nth(index).locator(parameter.choices?'select':'input[type=range]');
}
async function dragHandle(handle,parameter){
 await canvas.evaluate(element=>element.scrollIntoView({block:'center',behavior:'instant'}));
 const box=await canvas.boundingBox();
 const size=Math.min(box.width,box.height);
 const target=parameter.value < (parameter.min+parameter.max)/2?handle.max:handle.min;
 const field=inputField(handle.parameter,parameter);
 const before=await field.inputValue();
 for(const equal of [false,true]){
  const dx=(equal?size:box.width)*.43,dy=(equal?size:box.height)*.43;
  const toPage=([x,y])=>[box.x+box.width/2+dx*x,box.y+box.height/2-dy*y];
  await page.mouse.move(...toPage(handle.at));
  await page.mouse.down();
  await page.mouse.move(...toPage(target),{steps:6});
  await page.mouse.up();
  if(await field.inputValue()!==before)return;
 }
 assert.fail('No change after dragging '+handle.label);
}
async function checkCsv(first){
 await page.evaluate(capture=>{window.captureCsv=capture;window.lastCsv=undefined;},!first);
 const button=page.getByRole('button',{name:'CSV',exact:true});
 if(first){
  const [download]=await Promise.all([page.waitForEvent('download'),button.click()]);
  assert.match(await readFile(await download.path(),'utf8'),/^series,x,y\n/);
 }else await button.click();
 const content=await page.evaluate(()=>window.lastCsv);
 assert.match(content,/^series,x,y\n.+/);
 assert.doesNotMatch(content,/\b(?:NaN|Infinity)\b/);
}
async function verifyAudio(entry){
 const play=page.getByRole('button',{name:'Hear audio preview',exact:true});
 await page.evaluate(()=>{window.lastAudition=undefined;});
 await play.click();
 await page.waitForFunction(()=>Boolean(window.lastAudition));
 const played=await page.evaluate(()=>window.lastAudition);
 assert.ok(played.length>1000&&played.peak>0&&played.peak<=1,entry.name+' invalid audition buffer');
 const progress=page.getByRole('progressbar',{name:'Audio preview progress'});
 await progress.waitFor();
 await page.waitForFunction(()=>document.querySelector('progress[aria-label="Audio preview progress"]')?.value>0);
 const stop=page.getByRole('button',{name:'Stop audio preview',exact:true});
 if(await stop.count())await stop.click();
 return played;
}

try{
 for(const entry of entries){
  const model=modelOf(entry),defaults=model.parameters.map(parameter=>parameter.value);
  const frame=model.frame(defaults,0,[]);
  assert.ok(frame.handles?.length,entry.name+' has no scene control');
  assert.ok(frame.data?.length,entry.name+' has no scientific data');
  await open(entry);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),entry.name+' overflows on mobile');
  const initial=await picture();
  checkedGraphics.add(createHash('sha256').update(initial).digest('hex'));
  const explanation=page.getByRole('button',{name:'Explanation',exact:true});
  if(await explanation.count())await explanation.click();
  await page.locator('.inspector').getByText(model.explanation,{exact:true}).waitFor();
  const measurements=page.getByRole('button',{name:'Measurements',exact:true});
  if(await measurements.count())await measurements.click();
  await drawer(false);
  const handle=frame.handles[0];
  await dragHandle(handle,model.parameters[handle.parameter]);
  await drawer(true);
  await page.getByRole('button',{name:'Reset parameters',exact:true}).click();
  const field=inputField(handle.parameter,model.parameters[handle.parameter]);
  const readout=await metrics.innerText();
  if(model.parameters[handle.parameter].choices)await field.selectOption(String(defaults[handle.parameter]===0?1:0));
  else await field.press(defaults[handle.parameter]===model.parameters[handle.parameter].max?'Home':'End');
  const after=await metrics.innerText();
  assert.doesNotMatch(after,/\b(?:NaN|Infinity)\b/,entry.name);
  assert.ok(readout!==after||initial!==await picture(),entry.name+' shows no parameter response');
  await drawer(false);
  await checkCsv(records.length===0||entry.id==='10.6');
  await page.getByRole('button',{name:'Single step',exact:true}).click();
  let audio;
  if(entry.studioId===10){
   assert.equal(typeof model.audition,'function',entry.name+' missing concept audio');
   await drawer(true);
   await page.getByRole('button',{name:'Reset parameters',exact:true}).click();
   await drawer(false);
   audio=await verifyAudio(entry);
  }
  records.push({id:entry.id,name:entry.name,mobile:true,drag:true,keyboard:true,explanation:true,csv:true,...(audio?{audio}:{})});
  console.log('Verified route',entry.id,entry.name);
 }
 assert.equal(checkedGraphics.size,50,'Distinct default graphics');

 await page.setViewportSize({width:1380,height:960});
 for(const entry of entries.filter(item=>screenshots.has(item.id)||item.renderer.includes('WebGL2'))){
  await open(entry);
  await canvas.screenshot({path:join(artifact,entry.slug+'.png')});
  if(!entry.renderer.includes('WebGL2'))continue;
  await page.getByRole('button',{name:'View in 3D',exact:true}).click();
  const spatial=page.getByRole('img',{name:'Interactive three-dimensional scientific model'});
  await spatial.waitFor();
  await spatial.scrollIntoViewIfNeeded();
  const before=await spatial.screenshot();
  const box=await spatial.boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+95,y-35,{steps:8});
  await page.mouse.up();
  const after=await spatial.screenshot({path:join(artifact,entry.slug+'-3d.png')});
  assert.ok(!before.equals(after),entry.name+' 3D camera did not respond');
  await page.getByRole('button',{name:'Return to 2D',exact:true}).click();
  await canvas.waitFor();
  records.find(record=>record.id===entry.id).webgl=true;
 }

 const fallbackContext=await browser.newContext();
 try{
  await fallbackContext.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
    return kind==='webgl2'?null:original.call(this,kind,...args);
   };
  });
  const fallback=await fallbackContext.newPage();
  for(const entry of entries.filter(item=>item.renderer.includes('WebGL2'))){
   await fallback.goto(root(entry.studioId)+'#/experiment/'+entry.slug);
   await fallback.getByRole('button',{name:'View in 3D',exact:true}).click();
   await fallback.getByText('WebGL is unavailable on this device. Showing the projection.').waitFor();
   await fallback.locator('.experiment-canvas canvas').waitFor();
   records.find(record=>record.id===entry.id).webglFallback=true;
  }
 }finally{
  await fallbackContext.close();
 }

 for(const studioId of [9,10]){
  await page.goto(root(studioId)+'#/settings');
  await page.getByText('Offline assets cached for this application.').waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 }
 await context.setOffline(true);
 for(const entry of entries){
  await page.goto(root(entry.studioId)+'#/experiment/'+entry.slug);
  await page.reload();
  await page.getByRole('heading',{name:entry.name,exact:true,level:1}).waitFor();
  await metrics.locator('dd').first().waitFor();
  records.find(record=>record.id===entry.id).offline=true;
 }
 assert.deepEqual(errors,[]);
 console.log('All 50 planned Weather and Music demos passed browser verification.');
}finally{
 await writeFile(join(artifact,'browser-report.json'),JSON.stringify({verified:records,errors},null,2)+'\n');
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
