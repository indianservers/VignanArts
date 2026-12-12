import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
const server=serve(0);await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch();
const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce'});
const page=await context.newPage();page.setDefaultTimeout(15000);
const faults=[];page.on('pageerror',error=>faults.push(error.message));
const download=async name=>{
 const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()]);
 return readFile(await file.path());
};
try{
 const physics=base+'/studios/physics-studio/';
 await page.goto(physics+'#/toolkit');
 await page.getByRole('heading',{name:'Scientific Workbench'}).waitFor();
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'Add view'}).click();
 assert.equal(await page.locator('.release-views canvas').count(),4);
 await page.getByLabel('Scientific model').selectOption('cross.1');
 await page.getByText('Wrapped phase error',{exact:true}).waitFor();
 await page.getByLabel('End keyframe').first().fill('.18');
 await page.getByRole('button',{name:'Step',exact:true}).click();
 await page.getByRole('button',{name:'Layer artwork'}).click();
 await page.getByRole('img',{name:'Combined scientific artwork'}).waitFor();
 const png=await download('Export PNG');assert.equal(png.subarray(1,4).toString(),'PNG');
 const json=JSON.parse(await download('Export project JSON'));assert.equal(json.layers.length,4);assert.equal(json.layers[3].keys[0].end,.18);
 await page.getByRole('button',{name:'Save workspace'}).click();await page.reload();
 await page.getByRole('button',{name:'Load saved workspace'}).click();
 await page.getByRole('img',{name:'Combined scientific artwork'}).waitFor();
 await page.goto(base+'/studios/fluid-studio/#/experiment/flow-around-a-cylinder');await page.getByLabel('Flow speed numeric value').fill('2');
 await page.getByText('Connected experiments',{exact:true}).click();
 const [opened]=await Promise.all([context.waitForEvent('page'),page.getByRole('link',{name:'Virtual Wind Tunnel',exact:true}).click()]);
 await opened.getByLabel('Freestream speed numeric value').waitFor();assert.equal(await opened.getByLabel('Freestream speed numeric value').inputValue(),'2');
 assert.equal(await page.getByLabel('Flow speed numeric value').inputValue(),'2');await opened.close();
 await page.goto(physics+'#/experiment/simple-pendulum');
 await page.getByRole('button',{name:'Save project',exact:true}).click();
 await page.goto(physics+'#/saved');
 const data=await download('Export project backup');
 const backup=JSON.parse(data);assert.ok(backup.projects.some(p=>p.experiment==='1.1'));
 await page.locator('input[type=file]').first().setInputFiles({name:'backup.json',mimeType:'application/json',buffer:data});
 await page.getByRole('status').filter({hasText:'Backup merged'}).waitFor();
 await page.goto(physics+'guide/simple-pendulum.html');
 await page.getByRole('heading',{name:'Simple Pendulum',exact:true}).waitFor();
 const invalid=await context.request.get(physics+'%ZZ');assert.equal(invalid.status(),400);
 await page.goto(physics+'#/settings');
 await page.getByText('Offline assets cached for this application.').waitFor();
 await context.setOffline(true);try{
  await page.goto(physics+'guide/simple-pendulum.html');
  await page.getByRole('heading',{name:'Simple Pendulum',exact:true}).waitFor();
 }finally{await context.setOffline(false);}
 assert.deepEqual(faults,[]);
 console.log('Verified synchronized workbench, keyframes, PNG and JSON, project backup, cross-studio transfer, and offline educational guide.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
