(async()=>{
for(const host of ['cronox.es','www.cronox.es']) for(const path of ['/','/tienda','/api/key-screen','/api/black-friday']) {
 const r=await fetch('https://'+host+path,{redirect:'follow',cache:'no-store',headers:{Accept:path.startsWith('/api/')?'application/json':'text/html'}});
 const s=await r.text();
 const state=path.startsWith('/api/')?JSON.parse(s):undefined;
 if(state?.screen) state.screen={mode:state.screen.mode,title:state.screen.title};
 console.log(JSON.stringify({host,path,status:r.status,final:r.url,cache:r.headers.get('cache-control'),vary:r.headers.get('vary'),gate:s.includes('data-key-screen-state'),hero:s.includes('id="hero"'),state}));
}
})().catch(e=>{console.error(e.name);process.exitCode=1});
