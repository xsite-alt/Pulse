const channels = new Map()
function release(id) {
  const ch = channels.get(id)
  if (!ch) return
  channels.delete(id)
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
    join.connect(gain)
    tail.channelCountMode='explicit'
    tail.channelCount=2
    tail.connect(split)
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
    const ch={meters,samples:new Float32Array(4096),stream,ctx,bands,gain,comp,meter,tail,split,left,right}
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
      ch.tail.connect(ch.level).connect(ch.split)
    }else{
      ch.tail.disconnect()
      ch.level.disconnect()
      ch.level.port.postMessage("stop")
      ch.level=null
      ch.tail.connect(ch.split)
    }
  }
  if(ch.level&&(s.strength!==ch.state?.strength||!ch.state?.stable))ch.level.port.postMessage(s.strength||2)
  const {ctx,bands,gain,comp,meter}=ch
  const time=ctx.currentTime
  const pan=(s.balance||0)/100
  ch.left.gain.setTargetAtTime(1-Math.max(0,pan),time,.012)
  ch.right.gain.setTargetAtTime(1+Math.min(0,pan),time,.012)
  bands.forEach((f,i)=>f.gain.setTargetAtTime(s.eq[i],time,.015))
  const night=s.mode==='night'
  const limit=night||s.limit==='on'||(s.limit==='boost'&&s.vol>100)
  if(ch.limited!==limit) {
    gain.disconnect()
    comp.disconnect()
    if(limit) gain.connect(comp).connect(meter)
    else gain.connect(meter)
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
