import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile,stat } from 'node:fs/promises';
import { serve } from '../scripts/serve.mjs';

const slugs={2:'chemistry',14:'biology',15:'quantum'};
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const [catalogue,builders]=await Promise.all([json('catalogue/experiments.json'),json('catalogue/builders.json')]);
const server=serve(0);
await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port+'/studios/';
const browser=await chromium.launch({...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,reducedMotion:'reduce'});
const page=await context.newPage();page.setDefaultTimeout(18000);
const errors=[],stats=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
const folder='artifacts/phase3-screenshots';
await mkdir(folder,{recursive:true});
const route=entry=>base+slugs[entry.studioId]+'-studio/#/experiment/'+entry.slug;
const special={'CHEM-022':'Molecular inspector','CHEM-BUILDER':'Molecular inspector','CHEM-041':'Balance an equation','CHEM-EQUATION':'Balance an equation','BIO-GENETICS':'Classroom sequence explorer','QTM-041':'Quantum state inspector','QTM-CIRCUIT':'Quantum state inspector'};
async function verify(entry){
 await page.goto(route(entry));
 await page.getByRole('heading',{name:entry.name,exact:true}).waitFor();
 if(entry.status==='Upcoming')await page.getByRole('heading',{name:'Planned for Phase '+entry.phase}).waitFor();
 else if(entry.id==='2.1')await page.getByRole('textbox',{name:'Find an element'}).waitFor();
 else if(special[entry.code])await page.getByRole('heading',{name:special[entry.code],exact:true}).waitFor();
 else await page.locator('.inspector dl dd').first().waitFor();
}
try {
 for(const [id,slug] of Object.entries(slugs)){
   const studio=Number(id),root=base+slug+'-studio/',targets=catalogue.filter(e=>e.studioId===studio&&e.code&&e.phase!==9);
   const labs=builders.filter(e=>e.studioId===studio&&e.phase===3);
   const offline=targets.filter(e=>e.status!=='Upcoming').concat(labs);
   await page.goto(root);await page.locator('.dashboard-lab').scrollIntoViewIfNeeded();await page.locator('.dashboard-lab canvas').first().waitFor();
   await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:folder+'/'+slug+'-dashboard.png'});
   const samples=[];
   for(const entry of [...targets,...labs]){
     const start=performance.now();await verify(entry);samples.push(performance.now()-start);
   }
   console.log(slug+': '+targets.length+' catalogue routes and '+labs.length+' builders online.');
   await page.goto(root+'#/settings');
   await page.getByText('Offline assets cached for this application.').waitFor();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await context.setOffline(true);await page.reload();
   for(const entry of offline)await verify(entry);
   await context.setOffline(false);
   samples.sort((a,b)=>a-b);
   stats.push({studio:slug,catalogue:targets.length,beta:targets.filter(e=>e.status==='Beta').length,builders:labs.length,offline:offline.length,medianRouteMs:Math.round(samples[Math.floor(samples.length/2)])});
   console.log(slug+': '+offline.length+' model or builder routes verified offline.');
 }
 const molecule=builders.find(e=>e.code==='CHEM-BUILDER');
 await verify(molecule);
 await page.getByRole('button',{name:'Add atom',exact:true}).click();
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await page.getByRole('button',{name:'Redo',exact:true}).click();
 await page.getByRole('button',{name:'Save molecule',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Molecule saved'}).waitFor();
 await page.reload();
 await page.getByLabel('Selected atom').waitFor();
 assert.equal(await page.getByLabel('Selected atom').locator('option').count(),4);
 assert.ok((await page.locator('optgroup[label="PubChem computed conformers"] option').count())>=50);
 await page.getByRole('button',{name:'View in 3D',exact:true}).click();
 await page.getByRole('img',{name:'Orbitable molecular geometry'}).locator('canvas').waitFor();
 await page.screenshot({path:folder+'/molecular-builder.png'});
 const [xyz]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export XYZ'}).click()]);
 assert.ok((await stat(await xyz.path())).size>0);
 const equation=builders.find(e=>e.code==='CHEM-EQUATION');
 await verify(equation);
 await page.getByLabel('Reactants').fill('Ca(OH)2 + HCl');
 await page.getByLabel('Products').fill('CaCl2 + H2O');
 await page.getByRole('status').filter({hasText:'Ca(OH)2 + 2 HCl'}).waitFor();
 const cell=builders.find(e=>e.code==='BIO-CELL');
 await verify(cell);
 await page.getByLabel('Cell type',{exact:true}).selectOption({label:'Plant cell'});
 await page.getByRole('button',{name:'View in 3D'}).click();
 await page.getByRole('img',{name:'Interactive three-dimensional scientific model'}).waitFor();
 await page.screenshot({path:folder+'/cell-explorer.png'});
 const genetics=builders.find(e=>e.code==='BIO-GENETICS');
 await verify(genetics);
 await page.getByLabel('Short DNA motif').fill('ATGGCTTAA');
 assert.match(await page.locator('.p3-editor dl').innerText(),/M A \*/);
 const [fasta]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export FASTA'}).click()]);
 assert.match(await readFile(await fasta.path(),'utf8'),/ATGGCTTAA/);
 const circuit=builders.find(e=>e.code==='QTM-CIRCUIT');
 await verify(circuit);
 await page.getByLabel('Circuit preset',{exact:true}).selectOption({label:'Measure a Bell pair'});
 await context.setOffline(true);
 await page.getByRole('button',{name:'Run circuit',exact:true}).click();
 const [measured]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export CSV',exact:true}).click()]);
 const shotRows=(await readFile(await measured.path(),'utf8')).split('\n').slice(1).map(line=>line.split(','));
 assert.equal(shotRows.reduce((sum,row)=>sum+Number(row[2]),0),256);
 assert.equal(Number(shotRows[1][2])+Number(shotRows[2][2]),0);
 await context.setOffline(false);
 await page.getByLabel('Circuit preset',{exact:true}).selectOption({label:'GHZ on three wires'});
 await page.getByRole('button',{name:'Run circuit',exact:true}).click();
 assert.equal(await page.locator('.p3-wire').count(),3);
 assert.match(await page.locator('.circuit-lab .inspector dl').innerText(),/0\.5000/);
 await page.getByRole('button',{name:'Save circuit'}).click();
 await page.getByRole('status').filter({hasText:'Circuit saved'}).waitFor();
 await page.reload();
 await page.getByRole('heading',{name:'Quantum state inspector',exact:true}).waitFor();
 assert.equal(await page.locator('.p3-wire').count(),3);
 const [csv]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export CSV'}).click()]);
 assert.match(await readFile(await csv.path(),'utf8'),/branch_probability/);
 await page.screenshot({path:folder+'/quantum-circuit-builder.png'});
 for(const [width,height] of [[390,844],[768,1024],[1280,900]]){
   await page.setViewportSize({width,height});
   for(const item of [molecule,cell,circuit]){
     await verify(item);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),item.slug+' width '+width);
     if(width===390)await page.screenshot({path:folder+'/'+item.slug+'-mobile.png'});
   }
 }
 assert.deepEqual(errors,[]);
 await writeFile('artifacts/phase3-browser-metrics.json',JSON.stringify({studios:stats,pageErrors:errors},null,2)+'\n');
 console.log('Verified Phase 3 online and offline, molecule and circuit editing, project reload, validated equation balancing, exports, WebGL and responsive layouts.');
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
