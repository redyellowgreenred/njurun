// Single public GET. No login, score submission, or player identifiers.
const start=performance.now()
try{
 const r=await fetch('https://redyellowgreenred.github.io/njurun/',{signal:AbortSignal.timeout(12000)})
 const h=await r.text()
 const main=h.match(/src="\.\/assets\/(main-[\w-]+\.js)"/)?.[1]
 if(!r.ok||!main||!h.includes('南大酷跑'))throw Error('entry-invalid-'+r.status)
 console.log(JSON.stringify({at:new Date(),main,ms:Math.round(performance.now()-start)}))
}catch(e){console.error(JSON.stringify({at:new Date(),stage:'entry',error:e.message}));process.exitCode=1}
