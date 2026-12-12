import {cp,mkdtemp,mkdir,readFile,readdir,writeFile,symlink,rm} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';

const source=resolve(process.argv[2]??'../Maths Art');
const target=resolve('studios/mathematics-studio/public/mathverse');
const prefix='/studios/mathematics-studio/mathverse';
const temp=await mkdtemp(join(tmpdir(),'aimer-mathverse-'));
const edit=async (path,replace)=>{
 const file=join(temp,path);
 await writeFile(file,replace((await readFile(file,'utf8')).replaceAll('\r\n','\n')));
};
try{
 for(const file of ['src','public','index.html','vite.config.ts','tsconfig.json','package.json'])await cp(join(source,file),join(temp,file),{recursive:true});
 await symlink(join(source,'node_modules'),join(temp,'node_modules'),'junction');
 await edit('public/manifest.webmanifest',source=>{
  const manifest=JSON.parse(source);
  return JSON.stringify({...manifest,id:'./',start_url:'./',scope:'./',icons:manifest.icons.map(icon=>({...icon,src:icon.src.replace(/^\//,'')}))});
 });
 const context="const mount=import.meta.env.BASE_URL.slice(0,-1);\nconst localPath=()=>location.pathname.startsWith(mount)?location.pathname.slice(mount.length)||'/':location.pathname;\n";
 await edit('src/main.tsx',s=>s.replace('function App(){',context+'function App(){')
  .replaceAll('location.pathname+location.search','localPath()+location.search')
  .replace("location.pathname==='/planetary'","localPath()==='/planetary'")
  .replace('const next=new URL(a.href)','const next=new URL(a.href);if(next.pathname.startsWith(mount))next.pathname=next.pathname.slice(mount.length)||"/"')
  .replace('next.pathname+next.search)\n      setPath','mount+next.pathname+next.search)\n      setPath')
  .replace("register('/sw.js')","register(mount+'/sw.js')")
  .replace('location.assign(experimentURL','location.assign(mount+experimentURL')
  .replace("document.addEventListener('click',listener);",[
   "const links=()=>{for(const link of document.querySelectorAll('a[href^=\"/\"]')){",
   " const href=link.getAttribute('href');if(href&&!href.startsWith('//')&&!href.startsWith(mount+'/'))link.setAttribute('href',mount+href);",
   "}};const observer=new MutationObserver(links);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});links();",
   "document.addEventListener('click',listener);"
  ].join('\n'))
  .replace("return ()=>{document.removeEventListener('click',listener);","return ()=>{observer.disconnect();document.removeEventListener('click',listener);"));
 const routePrefix='import.meta.env.BASE_URL.slice(0,-1)+';
 for(const file of ['workspace.tsx','fractal-ui.tsx'])await edit('src/'+file,s=>s.replaceAll('window.location.assign(','window.location.assign('+routePrefix).replace('new URL(experimentPath(e)','new URL('+routePrefix+'experimentPath(e)'));
 const result=spawnSync(process.execPath,[join(source,'node_modules/vite/bin/vite.js'),'build','--base',prefix+'/'],{cwd:temp,stdio:'inherit'});
 if(result.status!==0)throw Error('MATHVERSE build failed');
 const bundle=await build({entryPoints:[join(temp,'src/registry.ts')],bundle:true,platform:'node',format:'esm',write:false});
 const {experiments,experimentPath}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
 await writeFile('catalogue/mathverse-source.json',JSON.stringify(experiments.map(e=>({slug:e.slug,name:e.name,category:e.category.name,description:e.description,formula:e.formula,route:experimentPath(e),dimension:e.dimension})),null,2)+'\n');
 const dist=join(temp,'dist');
 const files=(await readdir(dist,{withFileTypes:true,recursive:true})).filter(f=>f.isFile()).map(f=>relative(dist,join(f.parentPath,f.name)).replaceAll('\\','/')).sort();
 let worker=await readFile(join(source,'scripts/service-worker.js'),'utf8');
 const hash=createHash('sha256').update(worker);
 for(const name of files)hash.update(await readFile(join(dist,name)));
 worker=worker.replace('mathverse-__CACHE_VERSION__','aimer-mathverse-'+hash.digest('hex').slice(0,16))
  .replace('__PRECACHE__',JSON.stringify(files.map(file=>prefix+'/'+file)))
  .replace("if(event.request.mode==='navigate')","if(!path.startsWith("+JSON.stringify(prefix+'/')+"))return\n if(event.request.mode==='navigate')")
  .replace("cache.match('/index.html')","cache.match("+JSON.stringify(prefix+'/index.html')+")")
  .replace("name.startsWith('mathverse-')","name.startsWith('aimer-mathverse-')");
 await writeFile(join(dist,'sw.js'),worker);
 await mkdir(target,{recursive:true});
 await cp(dist,target,{recursive:true});
 const expected=new Set(files.concat('sw.js'));
 const targetFiles=(await readdir(target,{withFileTypes:true,recursive:true})).filter(f=>f.isFile());
 for(const file of targetFiles){
  const path=join(file.parentPath,file.name);
  const name=relative(target,path).replaceAll('\\','/');
  if(name.startsWith('assets/')&&!expected.has(name))await rm(path);
 }
}finally{await rm(temp,{recursive:true,force:true});}
