// npm install --no-save playwright-core; node tools/bench.cjs ROOT OUTPUT_PREFIX
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path')
const [root,prefix]=process.argv.slice(2)
const server=require('http').createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname
 if(u!=='/'&&!/^\/assets\/[\w.-]+$/.test(u)){res.writeHead(404);return res.end()}
 const f=path.resolve(root,u==='/'?'index.html':u.slice(1))
 if(!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('content-type',({js:'text/javascript',html:'text/html',webp:'image/webp',json:'application/json',mp3:'audio/mpeg'})[f.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(f).pipe(res)
}).listen(0,'127.0.0.1')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader',...(process.argv[5]==='heap'?['--js-flags=--expose-gc','--enable-precise-memory-info']:[])]})
 try{
 const url='http://127.0.0.1:'+server.address().port
 for(const campus of ['xianlin','gulou']){
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 const errors=[]
 const race=process.argv[4]==="race"
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 await p.addInitScript(()=>{
 let calls=0,tris=0,bytes=0,last=0
 const gl=WebGL2RenderingContext.prototype
 for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','bufferSubData']){
 const orig=gl[k]
 gl[k]=function(...a){
 if(k==='bufferSubData')bytes+=(a[4]||a[2].length)*a[2].BYTES_PER_ELEMENT
 else{calls++;if(a[0]===4)tris+=a[k.includes('Arrays')?2:1]*(k.endsWith('Instanced')?a.at(-1):1)/3}
 return orig.apply(this,a)}
 }
 window.samples=[]
 const raf=requestAnimationFrame;let time,stamp;window.requestAnimationFrame=f=>raf(t=>{if(document.getElementById("hud")?.hidden!==false)return f(t);if(time===undefined)time=t;else if(stamp!==t)time+=1000/60;stamp=t;return f(time)})
 function measure(now){
 if(!document.getElementById('hud')?.hidden&&document.getElementById('meter')&&calls){
 if(last)samples.push([now-last,calls,tris,bytes]);last=now
 }
 calls=tris=bytes=0
 raf(measure)}
 raf(measure)
 })
 if(race)await p.addInitScript(()=>{let seed=1902;if(location.hash==='#fixed')document.addEventListener('pointerdown',()=>{seed=1902},{capture:true,once:true});Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)})
 await p.goto(url+'/?campus='+campus+(process.argv[5]==='fixed'?'#fixed':''),{waitUntil:'commit'})
 await p.waitForSelector('#start')
 const home=await p.evaluate(()=>performance.now())
 await p.waitForTimeout(1600)
 await p.getByRole("button",{name:"先离线试玩"}).click()
 await p.waitForTimeout(800)
 await p.screenshot({path:prefix+campus+'-home.png'})
 await p.tap(race?'#start':'#walk')
 await p.waitForFunction(()=>samples.length>=30,null,{timeout:60000})
 await p.screenshot({path:prefix+campus+'.png'})
 await p.waitForFunction(()=>samples.length>=160,null,{timeout:90000})
 const stats=await p.evaluate(()=>{
 const rows=samples.slice(40,160),mean=i=>rows.reduce((s,r)=>s+r[i],0)/rows.length
 return {fps:1000/mean(0),ms:mean(0),p95:rows.map(r=>r[0]).sort((a,b)=>a-b)[113],calls:mean(1),triangles:mean(2),upload:mean(3),heapMiB:performance.memory.usedJSHeapSize/1048576,metres:document.querySelector('#meter').innerText}
 })
 if(process.argv[5]==='heap'){
 stats.retainedMiB=await p.evaluate(()=>{gc();gc();return performance.memory.usedJSHeapSize/1048576})
 console.log(JSON.stringify({campus,retainedMiB:stats.retainedMiB,errors}))
 await p.close();continue
 }
 console.log(JSON.stringify({race,campus,chrome:b.version(),home,...stats,errors}))
 if(!race)await p.tap("#pause");else await p.waitForSelector("#panel.missed",{timeout:18000});await p.waitForTimeout(400);await p.screenshot({path:prefix+campus+(race?"-finish.png":"-pause.png")});await p.close()
 }
 }finally{await b.close()}
})().finally(()=>server.close())
