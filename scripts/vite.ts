import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';
import { educationalPages } from './educational-pages';
const defaultMathverseMount='/studios/mathematics-studio/mathverse/';
export function appConfig(defaultPort: number) {
  return defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const port = Number(env['APP_PORT_' + defaultPort] || defaultPort);
    const canonical = env.VITE_CANONICAL_URL ? new URL(env.VITE_CANONICAL_URL) : undefined;
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid application port');
    if (canonical && !['https:','http:'].includes(canonical.protocol)) throw Error('Canonical URL must use HTTP or HTTPS');
    return {
      base: './',
      worker: { format: 'es' },
      server: { port, strictPort: true, fs: { allow: [searchForWorkspaceRoot(process.cwd())] } },
      plugins: [{
        name: 'aimer-offline',
        transformIndexHtml() {
          return canonical ? [{ tag:'link', attrs:{rel:'canonical',href:canonical.href},injectTo:'head' }] : [];
        },
        writeBundle({dir}) {
          if(!dir)return;
          if(defaultPort===5713&&canonical){
            const mount=new URL('mathverse/',canonical.href.replace(/\/?$/,'/')).pathname;
            if(mount!==defaultMathverseMount){
              const folder=join(dir,'mathverse');
              for(const entry of readdirSync(folder,{recursive:true,withFileTypes:true})){
                if(!entry.isFile()||!(/\.(?:html|js|css|webmanifest)$/.test(entry.name)))continue;
                const path=join(entry.parentPath,entry.name);
                const data=readFileSync(path,'utf8');
                if(data.includes(defaultMathverseMount))writeFileSync(path,data.replaceAll(defaultMathverseMount,mount));
              }
            }
          }
          const educational=educationalPages(dir,defaultPort-5700,canonical);
          const staticFiles=['index.html','icon.svg','icon-192.png','icon-512.png','manifest.webmanifest','robots.txt',...educational];
          const assets=readdirSync(join(dir,'assets'),{recursive:true,withFileTypes:true})
            .filter(entry=>entry.isFile())
            .map(entry=>join(entry.parentPath,entry.name).slice(dir.length+1).replaceAll('\\','/'))
            .sort();
          const hash=createHash('sha256');
          for(const file of [...staticFiles,...assets])hash.update(readFileSync(join(dir,file)));
          const files=['./',...staticFiles.concat(assets).map(file=>'./'+file)];
          const version=hash.digest('hex').slice(0,15);
          writeFileSync(join(dir,'sw.js'),`
const prefix='aimer:'+self.registration.scope+':';
const key=prefix+${JSON.stringify(version)};
self.addEventListener('install', e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting())));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||e.request.url.startsWith(self.registration.scope+'mathverse/')) return;
  const path=new URL(e.request.url).pathname;
  const navigation=e.request.mode==='navigate';
  const page=path.endsWith('/learn/')?new URL('index.html',e.request.url).href:e.request;
  e.respondWith(caches.open(key).then(async cache=>(await cache.match(navigation&&path===new URL(self.registration.scope).pathname?'./':page)) || fetch(e.request)));
});
`);
        }
      }]
    };
  });
}
