// robust static server with Range support (video) and no crash on client aborts
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(process.argv[2]), port=+process.argv[3];
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.mp4':'video/mp4','.md':'text/plain'};
process.on('uncaughtException',e=>console.error('ERR',e.message));
http.createServer((q,s)=>{ try{
  let u=decodeURIComponent(q.url.split('?')[0]); if(u.endsWith('/')) u+='index.html';
  const f=path.join(root,u); if(!f.startsWith(root)){s.writeHead(403);return s.end();}
  fs.stat(f,(e,st)=>{ if(e||!st.isFile()){s.writeHead(404);return s.end('nf');}
    const type=T[path.extname(f)]||'application/octet-stream'; const r=q.headers.range;
    let start=0,end=st.size-1,code=200; const h={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
    if(r){ const m=/bytes=(\d*)-(\d*)/.exec(r); if(m){ start=m[1]?+m[1]:0; end=m[2]?Math.min(+m[2],st.size-1):st.size-1; code=206; h['Content-Range']=`bytes ${start}-${end}/${st.size}`; } }
    h['Content-Length']=end-start+1; s.writeHead(code,h);
    const rs=fs.createReadStream(f,{start,end}); rs.on('error',()=>s.destroy()); s.on('close',()=>rs.destroy()); rs.pipe(s);
  }); }catch(e){ try{s.writeHead(500);s.end();}catch(_){} } }).on('clientError',(e,sock)=>sock.destroy()).listen(port,()=>console.log('up '+port));
