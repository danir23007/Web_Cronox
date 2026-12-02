const http=require('http'),fs=require('fs'),path=require('path'),fixture=require('./fixtures.cjs');
const root=path.resolve(__dirname,'../../cronox-front');
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:43128');
 const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
 if(url.pathname==='/api/me')return json(fixture.user);
 if(url.pathname==='/api/me/orders')return json(fixture[req.headers['x-fixture-case']||'many']||[]);
 if(url.pathname==='/api/me/address')return json(null);
 if(/^\/api\/me\/orders\/\d+\/tracking$/.test(url.pathname))return json({events:[{description:'Evento de prueba aislado',occurredLocalAt:'28/11/2026 12:00',source:'Fixture'}]});
 if(url.pathname.startsWith('/api/'))return json({});
 let file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 if(url.pathname==='/profile.html'){
  let html=fs.readFileSync(file,'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  html=html.replace('</body>','<script>window.CRONOX_AUTH_READY=Promise.resolve();window.__CRONOX_API_BASE__="http://127.0.0.1:43128";</script><script src="/assets/api.js"></script><script src="/assets/user-identity.js"></script><script src="/assets/profile.js"></script></body>');
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;
 }
 fs.readFile(file,(error,bytes)=>{if(error){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',({'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');res.end(bytes);});
}).listen(43128,'127.0.0.1',()=>console.log('Isolated profile fixture http://127.0.0.1:43128/profile.html'));
