// На шкале «На слух» половина и удвоение соответствуют примерно −10 и +10 дБ.
// После 200% уменьшаем наклон, чтобы к 600% выйти на шестикратное усиление.
function levelGain(vol,curve){
 const x=Math.min(6,Math.max(0,vol/100))
 if(curve!=='ear')return x
 return x<=2?x**(Math.log2(10)/2):Math.sqrt(10)+(6-Math.sqrt(10))*(x-2)/4
}
const channels = new Map()
const silenced=[false,false]
const masters=[100,100],beforeDim=[null,null]
function peakOf(ch){
 let peak=0
 for(const m of ch.meters){
   m.getFloatTimeDomainData(ch.samples)
   for(let i=0;i<ch.samples.length;i++)peak=Math.max(peak,Math.abs(ch.samples[i]))
 }
 return peak
}
// Smooth the top of the output range after EQ, gain and compression.
const ceiling=Float32Array.from({length:4097},(_,i)=>{
 const x=i/2048-1
 return Math.abs(x)<=.84?x:Math.sign(x)*(.84+.13*Math.tanh((Math.abs(x)-.84)/.13))
})
function release(id) {
  const ch = channels.get(id)
  if (!ch) return
  channels.delete(id)
  clearTimeout(ch.detach)
  scheduleFocus()
  if(![...channels.values()].some(x=>x.group===ch.group)){silenced[ch.group]=false;masters[ch.group]=100;beforeDim[ch.group]=null}
  ch.level?.port.postMessage("stop")
  clearTimeout(ch.sleepJob)
  ch.stream.getTracks().forEach(t => t.stop())
  ch.ctx.close()
  chrome.runtime.sendMessage({to:'worker', op:'ended',id}).catch(()=>{})
}
async function open(id, token, group) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:token}},video:false
  })
  let ctx
  try {
    ctx = new AudioContext({latencyHint:'interactive'})
    const source = ctx.createMediaStreamSource(stream)
    const rack=createPulseRack(ctx,source)
    let tail = rack.output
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
    const bus=ctx.createGain()
    bus.gain.value=silenced[group]?0:masters[group]/100
    const focus=ctx.createGain()
    meter.connect(focus).connect(bus).connect(ctx.destination)
    const probe=ctx.createChannelSplitter(2)
    const meters=[ctx.createAnalyser(),ctx.createAnalyser()]
    meter.connect(probe)
    meters.forEach((m,i)=>{m.fftSize=2048;probe.connect(m,i)})
    await ctx.resume()
    const ch={focus,rack,group,bus,id,fold,sleep,wet,dry,guard,meters,samples:new Float32Array(2048),stream,ctx,bands,gain,comp,meter,tail,split,left,right}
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
      ch.level.port.onmessage=e=>{ch.db=e.data}
      ch.tail.connect(ch.level).connect(ch.fold)
    }else{
      ch.tail.disconnect()
      ch.level.port.onmessage=null
      ch.db=0
      ch.level.disconnect()
      ch.level.port.postMessage("stop")
      ch.level=null
      ch.tail.connect(ch.fold)
    }
  }
  if(ch.level&&(!ch.state?.stable||['strength','kind','speed'].some(k=>s[k]!==ch.state[k]))){
    ch.level.port.postMessage({strength:s.strength||2,kind:s.kind,speed:s.speed})
  }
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
  // Skip the entire wet chain for plain gain. Fade before detaching it.
  const direct=!!s.bypass||(!s.dialog&&!(s.space&&!s.mono)&&!s.stable&&!s.balance&&!s.mono&&!s.fx?.slice(0,4).some(Boolean)&&(s.amount===0||!s.eq.some(Boolean)))
  if(ch.direct!==direct){
    ch.direct=direct
    clearTimeout(ch.detach)
    if(!direct&&ch.detached){ch.wet.connect(ch.gain);ch.detached=false}
    if(direct)ch.detach=setTimeout(()=>{
      if(ch.direct&&!ch.detached){ch.wet.disconnect();ch.detached=true}
    },90)
    for(const [node,value] of [[ch.dry,direct?1:0],[ch.wet,direct?0:1]]){
      node.gain.cancelAndHoldAtTime(time)
      node.gain.linearRampToValueAtTime(value,time+.035)
    }
  }
  const pan=(s.balance||0)/100
  ch.left.gain.setTargetAtTime(1-Math.max(0,pan),time,.012)
  ch.right.gain.setTargetAtTime(1+Math.min(0,pan),time,.012)
  const amount=(s.amount??100)/100
  bands.forEach((f,i)=>{
    if(!ch.state||ch.state.eq[i]!==s.eq[i]||ch.state.amount!==s.amount)
      f.gain.setTargetAtTime(s.eq[i]*amount,time,.018)
  })
  const fx=s.fx||[0,0,0,0,0]
  ch.rack.apply(fx,s.dialog,s.mono?0:s.space)
  const night=s.bypass?0:(fx[4]||(s.mode==='night'?100:0))
  const limit=!!night
  const guarded=limit||s.limit==='on'||(s.limit!=='off'&&(s.vol>100||(!s.bypass&&(s.dialog||(s.space&&!s.mono)||fx.some(Boolean)||s.stable||(amount>0&&s.eq.some(v=>v>0))))))
  if(guarded&&!ch.peakReady){
    ch.peakReady=true
    try{
      await ctx.audioWorklet.addModule('peak.js')
      ch.guard.disconnect()
      ch.guard=new AudioWorkletNode(ctx,'pulse-peak',{outputChannelCount:[2]})
    }catch{/* Если AudioWorklet недоступен, остаётся мягкое ограничение WaveShaper. */}
  }
  if(ch.limited!==limit||ch.guarded!==guarded) {
    gain.disconnect()
    comp.disconnect()
    ch.guard.disconnect()
    if(!guarded)ch.guard.port?.postMessage("reset")
    let out=limit?gain.connect(comp):gain
    if(guarded)out=out.connect(ch.guard)
    out.connect(ch.sleep)
    if(!ch.state)ch.sleep.connect(meter)
    ch.guarded=guarded
    ch.limited=limit
  }
  if(ch.night!==night){
    const params=night?nightParameters(night):{threshold:-4,ratio:20,knee:3,attack:.003,release:.18}
    for(const [key,val] of Object.entries(params))comp[key].setTargetAtTime(val,time,.015)
    ch.night=night
  }
  const value=s.mute||s.mixerMuted?0:levelGain(s.vol,s.curve)*(s.game?(s.duck??35)/100:1)
  const before=ch.state
  if(!before||value!==ch.target){
    const soft=before?(before.mixerMuted!==s.mixerMuted||before.mute!==s.mute||before.game!==s.game):(s.mute||s.game)
    gain.gain.cancelAndHoldAtTime(time)
    if(!before&&soft)gain.gain.setValueAtTime(Math.min(1,levelGain(s.vol,s.curve)),time)
    gain.gain.linearRampToValueAtTime(value,time+(soft?(s.fade??400)/1000:.025))
    ch.target=value
  }
  const changed=!ch.state||ch.state?.background!==s.background
  ch.state=s
  if(changed)scheduleFocus()
}
async function handle({op,id,token,state,value,privateMode}) {
  if(op==='watches')return watches()
  if(op==='sources'){external=value;if(watches())sampleFocus();return true}
  if(op==='master'||op==='dim'||op==='silence'||op==='nudge'){
    const group=Number(!!privateMode)
    if(![...channels.values()].some(ch=>ch.group===group))return {master:100,dimmed:false,muted:false}
    if(op==='silence')silenced[group]=!silenced[group]
    if(op==='nudge')value=masters[group]+value
    if(op==='dim'){
      const previous=beforeDim[group]
      beforeDim[group]=previous===null?masters[group]:null
      value=previous??Math.round(masters[group]/5)
    }else if(Number.isFinite(value))beforeDim[group]=null
    if(Number.isFinite(value)&&[...channels.values()].some(ch=>ch.group===group)){
      masters[group]=Math.min(100,Math.max(0,Math.round(value)))
    }
    if(op==='silence'||Number.isFinite(value)){
      for(const ch of channels.values())if(ch.group===group)
        ch.bus.gain.setTargetAtTime(silenced[group]?0:masters[group]/100,ch.ctx.currentTime,.012)
    }
    return {master:masters[group],muted:silenced[group],dimmed:beforeDim[group]!==null}
  }
  if(op==='meters')return Object.fromEntries([...channels].map(([k,ch])=>[k,ch.target?peakOf(ch):0]))
  if(op==='stats'){
    const ch=channels.get(id),master=silenced[ch?.group||0]?0:masters[ch?.group||0]
    return {peak:ch?peakOf(ch)*master/100:0,db:ch?.db||0,background:ch?.reduced||0,master}
  }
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
  if(op==='peak')return channels.has(id)&&!silenced[channels.get(id).group]?peakOf(channels.get(id))*masters[channels.get(id).group]/100:null
  if(op==='levels'){
    const data=new Uint8Array(64)
    channels.get(id)?.meter.getByteFrequencyData(data)
    return [...data]
  }
  let ch=channels.get(id)
  if(!ch && token) ch=await open(id,token,Number(!!state.privateMode))
  if(!ch) throw Error('Канал закрыт. Открой расширение заново.')
  try{await update(ch,state)}catch(e){if(!ch.state)release(id);throw e}
  return true
}
chrome.runtime.onMessage.addListener((m,_,reply)=>{
  if(m.to!=='audio')return
  handle(m).then(reply,e=>reply({error:e.message}))
  return true
})

// Background channels never trigger one another. Keep incognito audio separate.
let external=[],focusJob
function watches(){return [...channels.values()].some(ch=>ch.state?.background)}
function sampleFocus(){
 const now=Date.now(),active=[false,false]
 for(const [id,group] of external)if(!channels.has(id))active[group]=true
 for(const ch of channels.values()){
   if(ch.state?.background||!ch.target)continue
   if(peakOf(ch)>.0006)ch.lastHeard=now
   if(ch.lastHeard&&now-ch.lastHeard<800)active[ch.group]=true
 }
 for(const ch of channels.values()){
   const reduction=active[ch.group]&&ch.state?.background||0
   if((ch.reduced||0)===reduction)continue
   ch.reduced=reduction
   const p=ch.focus.gain,t=ch.ctx.currentTime
   p.cancelAndHoldAtTime(t)
   p.linearRampToValueAtTime(reduction?reduction/100:1,t+(reduction?.18:.65))
 }
}
function scheduleFocus(){
 clearInterval(focusJob)
 if(watches()||[...channels.values()].some(ch=>ch.reduced))sampleFocus()
 if(watches()&&channels.size>1)focusJob=setInterval(sampleFocus,175)
}
