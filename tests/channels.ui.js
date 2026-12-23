const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--autoplay-policy=no-user-gesture-required']})
try{
const p=await b.newPage()
p.on('pageerror',console.error)
p.on("console",m=>console.log(m.text()));p.on("requestfailed",r=>console.log(r.url().slice(0,60),r.failure()))
await p.addInitScript(()=>{
 window.chrome={runtime:{onMessage:{addListener(){}},sendMessage:async()=>{}}}
 const ctx=window.oscContext=new AudioContext()
 const tone=ctx.createOscillator(),gain=ctx.createGain(),out=ctx.createMediaStreamDestination()
 window.inputGain=gain;const split=ctx.createChannelMerger(2);tone.connect(gain).connect(split,0,0);split.connect(out);gain.gain.value=.1;tone.start()
 Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>out.stream.clone()}})
})
await p.goto(require('node:url').pathToFileURL(__dirname+'/../extension/audio.html').href)
await p.addScriptTag({path:__dirname+'/../extension/common.js'})
const c=await p.context().newCDPSession(p);await c.send('Performance.enable')
const measure=async()=>{
 const read=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(t=>[t.name,t.value]))
 const a=await read();await p.waitForTimeout(3200);const z=await read()
 console.log({taskPercent:100*(z.TaskDuration-a.TaskDuration)/(z.Timestamp-a.Timestamp),heapMB:z.JSHeapUsedSize/1048576})
}
await measure()
await p.evaluate(async()=>{
for(let i=1;i<=12;i++)await handle({op:'set',id:i,token:'a',state:{...initial(),vol:i*10,limit:'boost'}})
await handle({op:'master',value:50})
})
await measure()
require('node:assert/strict').deepEqual(await p.evaluate(()=>[...channels.values()].map(ch=>Math.round(ch.target*ch.bus.gain.value*100))),Array.from({length:12},(_,i)=>5*(i+1)))
require('node:assert/strict').deepEqual(await p.evaluate(async()=>[
 (await handle({op:'dim'})).master,
 (await handle({op:'master',privateMode:true})).master,
 (await handle({op:'dim'})).master,
 (await handle({op:'dim'})).master,
 (await handle({op:'master',value:72})).dimmed
]),[10,100,50,10,false])
require("node:assert/strict").deepEqual(await p.evaluate(async()=>[
 (await handle({op:"silence"})).muted,(await handle({op:"master",privateMode:true})).muted,
 (await handle({op:"stats",id:1})).master,(await handle({op:"silence"})).master,
 (await handle({op:"nudge",value:5})).master,(await handle({op:"dim"})).master,
 (await handle({op:"silence"})).muted,(await handle({op:"silence"})).master,(await handle({op:"dim"})).master
]),[true,false,0,72,77,15,true,15,77])
await p.evaluate(async()=>{for(let i=1;i<=12;i++)await handle({op:'stop',id:i})})
await c.send('HeapProfiler.collectGarbage');await measure()
require('node:assert/strict').equal(await p.evaluate(()=>channels.size),0)
}finally{await b.close()}
})()
