// Private static preview for the compiled site. No dev server, upstream proxy or analytics.
import {createServer} from 'node:http';
import {extname, resolve, sep} from 'node:path';
import {realpath, readFile, stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
const root = await realpath(process.argv[2] || 'dist');
const port = Number(process.argv[3] || '4321');
await stat(resolve(root,'heroes/toth/index.html'));
await stat(resolve(root,'practice/toth-finale.json'));
const mime = {'.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.css':'text/css',
  '.webp':'image/webp','.woff2':'font/woff2','.html':'text/html; charset=utf-8','.png':'image/png',
  '.svg':'image/svg+xml','.jpg':'image/jpeg','.ico':'image/x-icon','.xml':'application/xml','.avif':'image/avif'};
const local = '127.0.0.1';
createServer(async(req,res)=>{
  if(![local+':'+port,'localhost:'+port].includes(req.headers.host) || !['GET','HEAD'].includes(req.method)){
    res.writeHead(403).end(); return;
  }
  try {
    const route = decodeURIComponent(new URL(req.url,'http://'+local).pathname);
    const file = await realpath(resolve(root, '.'+route+(route.endsWith('/')?'index.html':'')));
    if(!file.startsWith(root+sep) || !(await stat(file)).isFile()) throw new Error();
    const ext = extname(file);
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'self'");
    res.setHeader('Content-Type',mime[ext] || 'application/octet-stream');
    if (req.method==='HEAD') return res.end();
    if (ext==='.html') {
      const source=await readFile(file,'utf8');
      return res.end(source.replace(/<script[^>]*src="https:\/\/www\.googletagmanager\.com\/[^"]+"[^>]*><\/script>/g,''));
    }
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch {res.writeHead(404).end('Page unavailable in this preview.');}
}).listen(port,local,()=>console.log('Private preview http://'+local+':'+port+'/heroes/toth/#battle-tips'));
