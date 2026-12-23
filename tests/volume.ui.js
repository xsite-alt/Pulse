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

const result=await p.evaluate(async()=>{
 const rows=[]
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 for(const amp of [.04,.68]){
   inputGain.gain.value=amp
   const row=[]
   for(const vol of [100,10,50,200,300,600,0]){
     await handle({op:'set',id:1,token:'a',state:{...initial(),vol,curve:'ear',limit:'boost'}})
     await wait(255)
     row.push(+peakOf(channels.get(1)).toFixed(4))
   }
   rows.push(row)
 }
 return rows
})
const assert=require('node:assert/strict')
console.log(result)
for(const [i,amp] of [.04,.68].entries()){
 const values=[1,.0218,.31623,Math.sqrt(10),3.8717,6,0]
 values.forEach((v,j)=>{
   const expected=Math.min(.98,amp*v)
   assert.ok(Math.abs(result[i][j]-expected)<.0003+expected*.02,JSON.stringify(result))
 })
}
}finally{await b.close()}
})()
