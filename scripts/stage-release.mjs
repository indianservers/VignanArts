import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const studios=JSON.parse(await readFile('catalogue/studios.json','utf8'));
const mathverse=JSON.parse(await readFile('catalogue/mathverse-source.json','utf8'));
const apps=['portal',...studios.map(studio=>'studios/'+studio.slug)];
const hash=createHash('sha256');
for(const app of apps)hash.update(await readFile(app+'/dist/sw.js'));
const release=resolve('artifacts/static-release',hash.digest('hex').slice(0,12));
await mkdir(release,{recursive:true});
for(const app of apps)await cp(app+'/dist',resolve(release,app),{recursive:true});
const nested='/studios/mathematics-studio/mathverse';
const mathPages=[...new Set([...mathverse.map(e=>e.route),...mathverse.map(e=>e.route.replace(/\/[^/]+$/,'')),
  ...['about','animation-studio','art-studio','challenges','collections','creations','explore','favorites','formula-lab','gallery','learn','settings'].map(s=>'/'+s)])];
await writeFile(resolve(release,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./portal/"><title>AIMER Discovery Studios</title><a href="./portal/">Open AIMER Discovery Studios</a></html>');
await writeFile(resolve(release,'_redirects'),mathPages.map(path=>nested+path+' '+nested+'/index.html 200').join('\n')+'\n');
await writeFile(resolve(release,'_headers'),'/portal/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n'+studios.map(studio=>'/studios/'+studio.slug+'/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n').join('')+'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
await writeFile(resolve(release,'vercel.json'),JSON.stringify({rewrites:mathPages.map(path=>({source:nested+path,destination:nested+'/index.html'})),headers:apps.map(app=>({source:'/'+app+'/sw.js',headers:[{key:'Cache-Control',value:'no-cache'}]}))},null,2));
console.log(release);
