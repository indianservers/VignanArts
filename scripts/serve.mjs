import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
const source = new URL('../', import.meta.url);
const studios = JSON.parse(await readFile(new URL('catalogue/studios.json',source),'utf8'));
const roots = new Set(['portal', ...studios.map(s=>'studios/'+s.slug)]);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
export function serve(port=5800) {
  const server=createServer(async (req,res)=>{
    let pathname;
    try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
    if(pathname==='/'){res.writeHead(302,{location:'/portal/'}).end();return;}
    const root=[...roots].find(r=>pathname==='/'+r||pathname.startsWith('/'+r+'/'));
    if(!root){res.writeHead(404).end();return;}
    if(pathname==='/'+root){res.writeHead(302,{location:pathname+'/'}).end();return;}
    let file=pathname.slice(root.length+2)||'index.html';
    if(file==='learn'){res.writeHead(302,{location:pathname+'/'}).end();return;}
    if(file.endsWith('/'))file+='index.html';
    if(root==='studios/mathematics-studio'&&file==='mathverse'){res.writeHead(302,{location:pathname+'/'}).end();return;}
    if(root==='studios/mathematics-studio'&&file.startsWith('mathverse/')&&!extname(file))file='mathverse/index.html';
    if(file.includes('..')||file.includes('\\')){res.writeHead(403).end();return;}
    try{const contents=await readFile(resolve(root,'dist',file));res.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream','x-content-type-options':'nosniff','cache-control':file.startsWith('assets/')?'public, max-age=31536000, immutable':'no-cache'}).end(contents);}
    catch{res.writeHead(404).end();}
  });
  return server.listen(port,'127.0.0.1');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const port=Number(process.argv[2]??5800);
  serve(port).on('listening',()=>console.log('AIMER preview at http://127.0.0.1:'+port));
}
