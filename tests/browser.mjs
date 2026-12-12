import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { readFile, mkdir } from 'node:fs/promises';
import { serve } from '../scripts/serve.mjs';
const studios=JSON.parse(await readFile('catalogue/studios.json','utf8'));
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port;
const artifact='artifacts/screenshots';
await mkdir(artifact,{recursive:true});
const browser=await chromium.launch({...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
const errors=[];
const page=await context.newPage();
page.setDefaultTimeout(12000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
const portal=base+'/portal/';
const app=s=>base+'/studios/'+s.slug+'/';
try{
  await page.goto(portal);await page.getByRole('heading',{name:'AIMER Discovery Studios',exact:true}).waitFor();
  await page.screenshot({path:artifact+'/portal-desktop.png'});
  await page.keyboard.press('Control+k');
  await page.getByRole('textbox',{name:'Search query'}).fill('pendulm');
  await page.getByRole('dialog').getByRole('link',{name:/Simple Pendulum/}).first().click();
  await page.getByRole('heading',{name:'Simple Pendulum',exact:true}).waitFor();
  for(const studio of studios){
    console.log('Checking '+studio.name);
    const url=app(studio);await page.goto(url);await page.getByRole('heading',{name:studio.name,exact:true}).waitFor();
    await page.locator('.dashboard-lab').scrollIntoViewIfNeeded();
    await page.locator('.dashboard-lab canvas').first().waitFor();
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:artifact+'/'+studio.slug+'.png'});
    for(const experiment of catalogue.filter(e=>e.studioId===studio.id&&e.phase===1&&e.status!=='Upcoming')){
      await page.goto(url+'#/experiment/'+experiment.slug);
      await page.getByRole('heading',{name:experiment.name,exact:true}).waitFor();
      if(experiment.id==='2.1'){
        await page.getByRole('textbox',{name:'Find an element'}).fill('oxygen');
        await page.getByRole('button',{name:'8 O',exact:true}).click();
      }else{
        await page.getByRole('button',{name:'Play',exact:true}).click();
        await page.getByRole('button',{name:'Pause',exact:true}).click();
        await page.getByRole('button',{name:'Reset parameters'}).click();
        await page.getByRole('heading',{name:'Scientific inspector'}).waitFor();
        await page.locator('.inspector dl dd').first().waitFor();
        if(experiment.id==='2.2'){
          await page.getByRole('button',{name:'View in 3D'}).click();
          await page.getByRole('img',{name:'Interactive three-dimensional scientific model'}).waitFor();
          await page.screenshot({path:artifact+'/molecule-webgl.png'});
          await page.getByRole('button',{name:'3D view'}).click();
        }
      }
      await page.screenshot({path:artifact+'/'+experiment.slug+'.png'});
    }
    const upcoming=catalogue.find(e=>e.studioId===studio.id&&e.status==='Upcoming');
    if(upcoming){
      await page.goto(url+'#/experiment/'+upcoming.slug);
      await page.getByRole('heading',{name:'Planned for Phase '+upcoming.phase}).waitFor();
    }
    console.log('  Phase 1 routes passed online');
    await page.goto(url+'#/settings');
    await page.getByText('Offline assets cached for this application.').waitFor();
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    console.log('  offline cache activated');
    await context.setOffline(true);
    for(const experiment of catalogue.filter(e=>e.studioId===studio.id&&e.phase===1&&e.status!=='Upcoming')){
      await page.goto(url+'#/experiment/'+experiment.slug);
      await page.reload();
      if(experiment.id==='2.1')await page.getByRole('textbox',{name:'Find an element'}).waitFor();
      else await page.locator('.inspector dl dd').first().waitFor();
    }
    await context.setOffline(false);
    console.log('  both experiments passed offline');
  }
  const physics=app(studios[0]);
  await page.goto(physics+'#/experiment/projectile-motion');
  const range=page.getByLabel('Launch speed numeric value',{exact:true});
  await range.fill('28');
  assert.equal(await range.inputValue(),'28');
  await page.getByRole('button',{name:'Favorite',exact:true}).click();
  await page.getByRole('button',{name:'Save project',exact:true}).click();
  await page.getByRole('status').filter({hasText:'Project saved'}).waitFor();
  for(const [label,extension] of [['PNG','png'],['SVG','svg'],['JSON','json'],['CSV','csv']]){
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:label,exact:true}).click()]);
    assert.ok(download.suggestedFilename().endsWith('.'+extension));
  }
  await page.getByRole('link',{name:'Saved Projects',exact:true}).click();
  await page.getByRole('link',{name:'Projectile Motion',exact:true}).click();
  assert.equal(await range.inputValue(),'28');
  await page.getByRole('link',{name:'Favorites',exact:true}).first().click();
  await page.getByRole('link',{name:/Projectile Motion/}).waitFor();
  await page.keyboard.press('Control+k');
  await page.getByRole('checkbox',{name:'Search only this studio'}).check();
  await page.getByRole('textbox',{name:'Search query'}).fill('proj motion');
  await page.getByRole('dialog').getByRole('link',{name:/Projectile Motion/}).first().click();
  await page.getByRole('button',{name:'Import JSON'}).waitFor();
  await page.locator('input[type=file]').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,experiment:'1.2',values:[24,45,9.81]}))});
  await page.getByText('Configuration loaded.').waitFor();
  assert.equal(await range.inputValue(),'24');
  for(const [width,height] of [[360,800],[390,844],[768,1024],[1024,768],[1366,768],[1920,1080]]){
    await page.setViewportSize({width,height});await page.goto(portal);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'portal width '+width);
    if(width<800)await page.screenshot({path:artifact+'/portal-'+width+'.png'});
    await page.goto(physics+'#/experiment/simple-pendulum');
    await page.getByRole('button',{name:'Play',exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'workspace width '+width);
    if(width<800)await page.screenshot({path:artifact+'/pendulum-'+width+'.png'});
  }
  await page.goto(physics+'#/settings');
  await page.getByText('Offline assets cached for this application.').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto(physics+'#/experiment/simple-pendulum');
  await page.getByRole('button',{name:'Play',exact:true}).waitFor();
  await context.setOffline(false);
  assert.deepEqual(errors,[]);
  console.log('Verified portal, 19 studios, 38 Phase 1 experiments, available Upcoming examples, search, favorites, IndexedDB, exports, six viewport sizes and offline navigation.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
