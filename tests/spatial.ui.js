const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-gpu']})
 try{
 const p=await b.newPage()
 await p.addScriptTag({path:__dirname+'/../extension/rack.js'})
 const stats=await p.evaluate(async()=>{
   const sampleRate=48000
   async function render(hz,right,dialog,space){
     const ctx=new OfflineAudioContext(2,sampleRate,sampleRate)
     const src=ctx.createBufferSource(),data=src.buffer=ctx.createBuffer(2,sampleRate,sampleRate)
     for(let i=0;i<sampleRate;i++){
       const a=.1*Math.sin(2*Math.PI*i*hz/sampleRate)
       data.getChannelData(0)[i]=a;data.getChannelData(1)[i]=right*a
     }
     const rack=createPulseRack(ctx,src)
     rack.output.connect(ctx.destination)
     rack.apply([0,0,0,0,0],dialog,space)
     src.start()
     const result=await ctx.startRendering()
     let mid=0,side=0
     for(let i=sampleRate/2;i<sampleRate;i++){
       const l=result.getChannelData(0)[i],r=result.getChannelData(1)[i]
       mid+=(l+r)**2;side+=(l-r)**2
     }
     return [mid,side].map(x=>Math.sqrt(x/sampleRate)*10)
   }
   return Promise.all([[1800,1,0,0],[1800,1,100,0],[80,1,100,0],[1800,-1,100,0],[1800,1,0,100],[1800,-1,0,100]].map(a=>render(...a)))
 })
 console.log(stats)
 const [[flat],[speech],[bass],[mid,side],[mono,reflected],[center,wide]]=stats
 assert(Math.abs(flat-1)<.001&&speech>1.7&&bass<1.15)
 assert(mid<.001&&Math.abs(side-1)<.001)
 assert(Math.abs(mono-1)<.001&&reflected>.01&&center<.001&&Math.abs(wide-1)>.03)
 }finally{await b.close()}
})()
