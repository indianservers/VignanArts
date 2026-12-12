import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const planDirectory = 'docs/astronomy-next-50/';
const briefs = await Promise.all(['01-13.md','14-26.md','27-38.md','39-50.md']
  .map(file => readFile(planDirectory+file,'utf8')));
const ids = briefs.flatMap(text => [...text.matchAll(/^## (6\.\d+) /gm)].map(match => match[1]));
const catalogue = JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const entries = ids.map(id => catalogue.find(item => item.id===id));
assert.equal(ids.length,50);
assert.equal(new Set(ids).size,50);
assert.ok(entries.every(entry => entry?.status==='Beta' && entry.exports.includes('CSV')));
const bundle = await build({entryPoints:['packages/experiment-framework/combined/models.ts'],bundle:true,platform:'node',format:'esm',write:false});
const {combinedModels} = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const models=combinedModels[6];
assert.equal(new Set(entries.map(entry=>models[entry.slug]?.explanation)).size,50);

const output = 'artifacts/cosmic-next-50';
await mkdir(output,{recursive:true});
const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
const server = serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const context = await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
const page = await context.newPage();
page.setDefaultTimeout(12000);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const root='http://127.0.0.1:'+server.address().port+'/studios/cosmic-studio/';
const canvas=page.locator('.experiment-canvas canvas');
const measurements=page.locator('.inspector > dl').first();
const controls=page.locator('details.parameters');
const report=[];
const artwork=new Set();
const spatialIds=['6.7','6.8','6.50','6.58'];
const highlights=['6.4','6.10','6.27','6.37','6.43','6.49','6.56',...spatialIds];

async function open(entry){
  await page.goto(root+'#/experiment/'+entry.slug);
  await page.getByRole('heading',{level:1,name:entry.name,exact:true}).waitFor();
  await measurements.locator('dd').first().waitFor();
  await canvas.waitFor();
}
const picture=()=>canvas.evaluate(async element=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return element.toDataURL();});
async function selectEndpoint(parameter,control,high){
  if(parameter.choices) await control.locator('select').selectOption(String(high?parameter.max:parameter.min));
  else await control.locator('input[type=range]').press(high?'End':'Home');
}
async function dragSceneHandle(handle,parameter){
  await canvas.evaluate(element=>element.scrollIntoView({block:"center",behavior:"instant"}));
  const box=await canvas.boundingBox();
  const span=Math.min(box.width,box.height);
  const u=(handle.at[0]-handle.min[0])/(handle.max[0]-handle.min[0]);
  const v=(handle.at[1]-handle.min[1])/(handle.max[1]-handle.min[1]);
  const target=(Number.isFinite(u)?u:v)<.5?handle.max:handle.min;
  const control=controls.locator('.parameter').nth(handle.parameter).locator(parameter.choices?'select':'input[type=range]');
  const before=await control.inputValue();
  // The workspace uses either independent axes or equal scaling. Try the model's
  // visible projection first and the equal-axis projection when needed.
  for(const equal of [false,true]){
    const sx=(equal?span:box.width)*.43,sy=(equal?span:box.height)*.43;
    const point=([x,y])=>[box.x+box.width/2+x*sx,box.y+box.height/2-y*sy];
    await page.mouse.move(...point(handle.at));
    await page.mouse.down();
    await page.mouse.move(...point(target),{steps:5});
    await page.mouse.up();
    if(await control.inputValue()!==before)return true;
  }
  return false;
}

try{
  for(const entry of entries){
    const model=models[entry.slug];
    const defaults=model.parameters.map(parameter=>parameter.value);
    const frame=model.frame(defaults,0,[]);
    assert.ok(frame.lines.length||frame.dots.length,entry.name);
    assert.ok(frame.data?.length,entry.name);
    await open(entry);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),entry.name+' overflows');
    const baseline=await picture();
    artwork.add(createHash('sha256').update(baseline).digest('hex'));
    if(await controls.getAttribute('open')===null)await controls.locator('summary').click();
    await page.getByRole('button',{name:'Reset parameters',exact:true}).click();
    const explanation=page.getByRole('button',{name:'Explanation',exact:true});
    if(await explanation.count())await explanation.click();
    await page.locator('.inspector').getByText(model.explanation,{exact:true}).waitFor();
    const measurementsTab=page.getByRole('button',{name:'Measurements',exact:true});
    if(await measurementsTab.count())await measurementsTab.click();
    let drag=false;
    if(frame.handles?.length){
      const handle=frame.handles[0];
      await controls.locator('summary').click();
      drag=await dragSceneHandle(handle,model.parameters[handle.parameter]);
      await controls.locator('summary').click();
      assert.ok(drag,entry.name+' scene manipulation');
      await page.getByRole('button',{name:'Reset parameters',exact:true}).click();
    }
    const parameter=model.parameters[0], input=controls.locator('.parameter').first();
    await selectEndpoint(parameter,input,true);
    const high=await measurements.innerText(), highPicture=await picture();
    await controls.locator('summary').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'CSV',exact:true}).click()]);
    const csv=await readFile(await download.path(),'utf8');
    await controls.locator('summary').click();
    await selectEndpoint(parameter,input,false);
    const low=await measurements.innerText(),lowPicture=await picture();
    assert.match(csv,/^series,x,y\n/);
    assert.doesNotMatch([low,high,csv].join('\n'),/\b(?:NaN|Infinity)\b/,entry.name);
    assert.ok(low!==high||lowPicture!==highPicture,entry.name+' control has no response');
    await controls.locator('summary').click();
    await page.getByRole('button',{name:'Single step',exact:true}).click();
    report.push({id:entry.id,name:entry.name,mobile:true,drag,controls:true,explanation:true,csv:true});
    console.log('Verified',entry.id,entry.name);
  }
  assert.equal(artwork.size,50,'Each default scene should paint a distinct image');
  await page.setViewportSize({width:1280,height:880});
  for(const id of highlights){
    const entry=entries.find(item=>item.id===id);
    await open(entry);
    await canvas.screenshot({path:output+'/'+entry.slug+'.png'});
    if(spatialIds.includes(id)){
      await page.getByRole('button',{name:'View in 3D',exact:true}).click();
      const spatial=page.getByRole('img',{name:'Interactive three-dimensional scientific model'});
      await spatial.waitFor();
      await spatial.screenshot({path:output+'/'+entry.slug+'-3d.png'});
      await page.getByRole('button',{name:'Return to 2D',exact:true}).click();
      await canvas.waitFor();
      report.find(record=>record.id===id).webgl=true;
    }
  }
  await page.goto(root+'#/settings');
  await page.getByText('Offline assets cached for this application.').waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  for(const entry of entries){
    await page.goto(root+'#/experiment/'+entry.slug);
    await page.reload();
    await measurements.locator('dd').first().waitFor();
    report.find(record=>record.id===entry.id).offline=true;
  }
  assert.deepEqual(errors,[]);
  console.log('50 distinct browser scenes verified, including four WebGL views.');
}finally{
  await writeFile(output+'/browser-report.json',JSON.stringify({verified:report,errors},null,2)+'\n');
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
