const channels = new Map()
// Smooth the top of the output range after EQ, gain and compression.
const ceiling=Float32Array.from({length:4097},(_,i)=>{
 const x=i/2048-1
 return Math.abs(x)<=.84?x:Math.sign(x)*(.84+.13*Math.tanh((Math.abs(x)-.84)/.13))
})
function release(id) {
  const ch = channels.get(id)
  if (!ch) return
  channels.delete(id)
  clearTimeout(ch.sleepJob)
  ch.stream.getTracks().forEach(t => t.stop())
  ch.ctx.close()
  chrome.runtime.sendMessage({to:'worker', op:'ended',id}).catch(()=>{})
}
async function open(id, token) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:token}},video:false
  })
  let ctx
  try {
    ctx = new AudioContext({latencyHint:'interactive'})
    const source = ctx.createMediaStreamSource(stream)
    let tail = source
    const bands = [31,62,125,250,500,1000,2000,4000,8000,16000].map((hz,i)=>{
      const f=ctx.createBiquadFilter()
      f.type=i===0?'lowshelf':i===9?'highshelf':'peaking'
      f.frequency.value=hz
      f.Q.value=1.35
      tail=tail.connect(f)
      return f
    })
    const gain=ctx.createGain()
    const split=ctx.createChannelSplitter(2),join=ctx.createChannelMerger(2)
    const left=ctx.createGain(),right=ctx.createGain()
    split.connect(left,0).connect(join,0,0)
    split.connect(right,1).connect(join,0,1)
    const wet=ctx.createGain(),dry=ctx.createGain()
    dry.gain.value=0
    join.connect(wet).connect(gain)
    source.connect(dry).connect(gain)
    const guard=ctx.createWaveShaper()
    guard.curve=ceiling
    tail.channelCountMode='explicit'
    tail.channelCount=2
    const fold=ctx.createGain(),stereo=ctx.createGain(),sleep=ctx.createGain()
    fold.channelCountMode=stereo.channelCountMode='explicit'
    stereo.channelCount=2
    tail.connect(fold).connect(stereo).connect(split)
    gain.gain.value=0
    const comp=ctx.createDynamicsCompressor()
    comp.knee.value=3
    comp.attack.value=.003
    comp.release.value=.18
    const meter=ctx.createAnalyser()
    meter.fftSize=128
    meter.connect(ctx.destination)
    const probe=ctx.createChannelSplitter(2)
    const meters=[ctx.createAnalyser(),ctx.createAnalyser()]
    meter.connect(probe)
    meters.forEach((m,i)=>{m.fftSize=4096;probe.connect(m,i)})
    await ctx.resume()
    const ch={id,fold,sleep,wet,dry,guard,meters,samples:new Float32Array(4096),stream,ctx,bands,gain,comp,meter,tail,split,left,right}
    channels.set(id,ch)
    stream.getAudioTracks()[0].onended=()=>{if(channels.get(id)===ch)release(id)}
    return ch
  } catch(e) {
    stream.getTracks().forEach(t=>t.stop())
    ctx?.close()
    throw e
  }
}
async function update(ch,s) {
  if(!!s.stable!==!!ch.level){
    if(s.stable){
      if(!ch.loaded){
        await ch.ctx.audioWorklet.addModule('level.js')
        ch.loaded=true
      }
      ch.level=new AudioWorkletNode(ch.ctx,'pulse-level',{outputChannelCount:[2]})
      ch.tail.disconnect()
      ch.tail.connect(ch.level).connect(ch.fold)
    }else{
      ch.tail.disconnect()
      ch.level.disconnect()
      ch.level.port.postMessage("stop")
      ch.level=null
      ch.tail.connect(ch.fold)
    }
  }
  if(ch.level&&(s.strength!==ch.state?.strength||!ch.state?.stable))ch.level.port.postMessage(s.strength||2)
  const {ctx,bands,gain,comp,meter}=ch
  const time=ctx.currentTime
  ch.fold.channelCount=s.mono?1:2
  if((s.until||0)!==(ch.state?.until||0)){
    clearTimeout(ch.sleepJob)
    const param=ch.sleep.gain
    param.cancelAndHoldAtTime(time)
    const left=Math.max(0,(s.until-Date.now())/1000)
    if(s.until){
      param.linearRampToValueAtTime(1,time+Math.min(.1,Math.max(0,left-10)))
      param.setValueAtTime(1,time+Math.max(0,left-10))
      param.linearRampToValueAtTime(0,time+left)
      const end=s.until
      ch.sleepJob=setTimeout(()=>{
        if(ch.state?.until!==end)return
        ch.state.mute=true
        ch.state.until=0
        ch.gain.gain.cancelScheduledValues(0)
        ch.gain.gain.value=ch.target=0
        param.cancelScheduledValues(0)
        param.value=1
        chrome.runtime.sendMessage({to:'worker',op:'expired',id:ch.id}).catch(()=>{})
      },left*1000)
    }else param.linearRampToValueAtTime(1,time+.12)
  }
  if(!ch.state||!!ch.state.bypass!==!!s.bypass){
    for(const [node,value] of [[ch.dry,s.bypass?1:0],[ch.wet,s.bypass?0:1]]){
      node.gain.cancelAndHoldAtTime(time)
      node.gain.linearRampToValueAtTime(value,time+.035)
    }
  }
  const pan=(s.balance||0)/100
  ch.left.gain.setTargetAtTime(1-Math.max(0,pan),time,.012)
  ch.right.gain.setTargetAtTime(1+Math.min(0,pan),time,.012)
  bands.forEach((f,i)=>f.gain.setTargetAtTime(s.eq[i],time,.015))
  const night=s.mode==='night'&&!s.bypass
  const limit=night||s.limit==='on'||(s.limit==='boost'&&s.vol>100)
  const guarded=limit||(s.limit!=='off'&&(s.stable||s.eq.some(v=>v>0)))
  if(ch.limited!==limit||ch.guarded!==guarded) {
    gain.disconnect()
    comp.disconnect()
    ch.guard.disconnect()
    let out=limit?gain.connect(comp):gain
    if(guarded)out=out.connect(ch.guard)
    out.connect(ch.sleep)
    if(!ch.state)ch.sleep.connect(meter)
    ch.guarded=guarded
    ch.limited=limit
  }
  comp.threshold.value=night?-27:-4
  comp.ratio.value=night?6:20
  const value=s.mute||s.mixerMuted?0:s.vol/100*(s.game?(s.duck??35)/100:1)
  const before=ch.state
  if(!before||value!==ch.target){
    const soft=before?(before.mixerMuted!==s.mixerMuted||before.mute!==s.mute||before.game!==s.game):(s.mute||s.game)
    gain.gain.cancelAndHoldAtTime(time)
    if(!before&&soft)gain.gain.setValueAtTime(Math.min(1,s.vol/100),time)
    gain.gain.linearRampToValueAtTime(value,time+(soft?(s.fade??400)/1000:.025))
    ch.target=value
  }
  ch.state=s
}
async function handle({op,id,token,state}) {
  if(op==='all') return Object.fromEntries([...channels].map(([k,v])=>[k,v.state]))
  if(op==='stop') {release(id);return true}
  if(op==='activity'){
    const playing={}
    for(const [key,ch] of channels){
      if(key===id)continue
      let heard=false
      if(ch.target>0){
        for(const m of ch.meters){
          m.getFloatTimeDomainData(ch.samples)
          if(ch.samples.some(v=>Math.abs(v)>0.00004)){heard=true;break}
        }
      }
      playing[key]=heard
    }
    return playing
  }
  if(op==='peak'){
    const ch=channels.get(id)
    if(!ch)return null
    let peak=0
    for(const m of ch.meters){
      m.getFloatTimeDomainData(ch.samples)
      for(const v of ch.samples)peak=Math.max(peak,Math.abs(v))
    }
    return peak
  }
  if(op==='levels'){
    const data=new Uint8Array(64)
    channels.get(id)?.meter.getByteFrequencyData(data)
    return [...data]
  }
  let ch=channels.get(id)
  if(!ch && token) ch=await open(id,token)
  if(!ch) throw Error('Канал закрыт. Открой расширение заново.')
  try{await update(ch,state)}catch(e){if(!ch.state)release(id);throw e}
  return true
}
chrome.runtime.onMessage.addListener((m,_,reply)=>{
  if(m.to!=='audio')return
  handle(m).then(reply,e=>reply({error:e.message}))
  return true
})
