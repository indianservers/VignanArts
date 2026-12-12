import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

type Item={id:string;studioId:number;slug:string;name:string;status:string;description:string;category:string;formulaMetadata:string;limitations?:string;model:string;related:string[]};
const fromRoot=<T>(file:string):T=>JSON.parse(readFileSync(new URL('../catalogue/'+file,import.meta.url),'utf8')) as T;
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!);
const json=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c');
const normalized=(url:URL)=>new URL(url.pathname.replace(/\/?$/,'/') ,url.origin);
export function educationalPages(dir:string,appId:number,canonical?:URL){
 const base=canonical?normalized(canonical):undefined;
 const studio=fromRoot<{id:number;name:string;slug:string}[]>('studios.json').find(s=>s.id===appId);
 const all=fromRoot<Item[]>('experiments.json');
 const entries=studio?all.filter(e=>e.studioId===appId&&e.status!=='Upcoming'):[];
 const urls:string[]=base?[base.href]:[];
 const files:string[]=[];
 const put=(relative:string,body:string)=>{const path=join(dir,relative);mkdirSync(join(path,'..'),{recursive:true});writeFileSync(path,body);files.push(relative);};
 const parts=(title:string,description:string,path:string,body:string,ld?:unknown)=>{
  const url=base?new URL(path,base).href:'', image=base?new URL('icon-512.png',base).href:'';
  const metadata=url?'<link rel="canonical" href="'+escape(url)+'"><meta property="og:url" content="'+escape(url)+'"><meta property="og:image" content="'+escape(image)+'"><meta property="og:image:alt" content="'+escape(studio?.name??'AIMER Discovery Studios')+' icon">':'';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:type" content="website">'+metadata+(ld?'<script type="application/ld+json">'+json(ld)+'</script>':'')+'<link rel="stylesheet" href="../guide.css"></head><body>'+body+'<footer>Powered by Indian Servers &amp; AIMER Society</footer></body></html>';
 };
 put('guide.css','body{font:1.08rem/1.6 system-ui,sans-serif;max-width:50rem;margin:auto;padding:2rem 1rem;color:#211637}a{color:#57339e}a:focus-visible{outline:3px solid #6735ad;outline-offset:4px}pre{overflow:auto;background:#f4efff;padding:1rem}footer{margin-top:2rem;color:#533d6b}');
 put('learn/index.html',parts((studio?.name??'AIMER Discovery Studios')+' Learning Library',studio?'Read the equations and assumptions behind the '+studio.name+' experiments.':'Discover scientific topics and independently deployable studios.','learn/',
  '<main><nav aria-label="Breadcrumb"><a href="../">Home</a> › Learning library</nav><h1>Learning library</h1>'+(studio?'<ul>'+entries.map(e=>'<li><a href="../guide/'+e.slug+'.html">'+escape(e.name)+'</a></li>').join('')+'</ul>':'<p>Explore the available studio topics in the <a href="../#/studios">studio directory</a>.</p>')+'</main>'));
 if(base)urls.push(new URL('learn/',base).href);
 for(const entry of entries){
  const path='guide/'+entry.slug+'.html';
  if(base)urls.push(new URL(path,base).href);
  const title=entry.name+' · '+studio!.name;
  const description=entry.description;
  const related=entries.filter(e=>entry.related.includes(e.id));
  const ld=base?{'@context':'https://schema.org','@type':'LearningResource',name:entry.name,description,learningResourceType:'Interactive simulation',inLanguage:'en',url:new URL(path,base).href}:undefined;
  const differentModel=entry.limitations??entry.model;
  put(path,parts(title,description,path,
   '<main><nav aria-label="Breadcrumb"><a href="../">Home</a> › <a href="../learn/">Learning library</a> › '+escape(entry.name)+'</nav><h1>'+escape(entry.name)+'</h1><p>'+escape(description)+'</p><p>'+escape(entry.category)+' · '+escape(entry.status)+'</p>'+
   (differentModel&&differentModel!==description?'<h2>Model and assumptions</h2><p>'+escape(differentModel)+'</p>':'')+
   (entry.formulaMetadata&&!['Planned','KaTeX model equation'].includes(entry.formulaMetadata)?'<h2>Scientific relationship</h2><pre>'+escape(entry.formulaMetadata)+'</pre>':'')+
   '<p><a href="../#/experiment/'+entry.slug+'">Open interactive experiment</a></p>'+
   (related.length?'<h2>Related experiments</h2><ul>'+related.map(e=>'<li><a href="'+e.slug+'.html">'+escape(e.name)+'</a></li>').join('')+'</ul>':'')+'</main>',ld));
 }
 if(base){
  put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+escape(url)+'</loc></url>').join('')+'</urlset>');
  put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+new URL('sitemap.xml',base).href+'\n');
 }
 put('llms.txt','# '+(studio?.name??'AIMER Discovery Studios')+'\n\n> Browser-based educational simulations and model explanations.\n\n- [Learning library]('+(base?new URL('learn/',base).href:'./learn/')+')\n');
 put('_headers','/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
 put('vercel.json',JSON.stringify({headers:[{source:'/assets/(.*)',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]},{source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache'}]}]},null,2));
 return files.filter(f=>f==='guide.css'||f.startsWith('guide/')||f.startsWith('learn/'));
}
