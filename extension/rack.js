// Shared by the extension and the local listening room. Inputs and outputs are stereo.
function createPulseRack(ctx,source){
 const input=ctx.createGain()
 input.channelCount=2;input.channelCountMode='explicit'
 source.connect(input)
 let tail=input
 function filter(type,hz,q){
   const node=ctx.createBiquadFilter()
   node.type=type;node.frequency.value=hz;node.Q.value=q
   tail=tail.connect(node)
   return node
 }
 const low=filter('lowshelf',120,.7),body=filter('peaking',330,.85)
 const voice=filter('peaking',2700,.78),silk=filter('highshelf',5400,.7)
 const split=ctx.createChannelSplitter(2),output=ctx.createChannelMerger(2)
 tail.connect(split)
 // Add the side signal with opposite polarity to L/R. A centered voice stays centered.
 const cross=[],direct=[]
 for(let i=0;i<2;i++){
   direct[i]=ctx.createGain();cross[i]=ctx.createGain();cross[i].gain.value=0
   split.connect(direct[i],i).connect(output,0,i)
   split.connect(cross[i],i).connect(output,0,1-i)
 }
 const sum=ctx.createGain()
 output.connect(sum)
 let cinema
 let before=''
 function apply(fx,dialog=0,space=0){
   if(!cinema&&(dialog||space))cinema=cinemaBus(ctx,output,sum)
   cinema?.(dialog,space)
   const [clarity,bass,width,soft]=fx
   const key=fx.join()
   if(key===before)return
   before=key
   const set=(param,v)=>param.setTargetAtTime(v,ctx.currentTime,.018)
   set(low.gain,bass*.08);set(body.gain,-clarity*.035)
   set(voice.gain,clarity*.045);set(silk.gain,-soft*.095)
   for(let i=0;i<2;i++){
     set(direct[i].gain,1+width*.0035)
     set(cross[i].gain,-width*.0035)
   }
 }
 return {output:sum,apply}
}
function nightParameters(amount){
 const n=amount/100
 return {threshold:-8-19*n,ratio:1+5*n,knee:3+7*n,attack:.003+n*.005,release:.18+.18*n}
}

// Parallel mid/side paths. The side path sums to zero when folded to mono.
function cinemaBus(ctx,source,out){
 const split=ctx.createChannelSplitter(2)
 source.connect(split)
 const gain=(v)=>{const node=ctx.createGain();node.gain.value=v;return node}
 const mid=gain(.5),side=gain(.5)
 split.connect(mid,0);split.connect(mid,1)
 split.connect(side,0);split.connect(gain(-1),1).connect(side)
 function filter(node,type,hz,q){
   const f=ctx.createBiquadFilter()
   f.type=type;f.frequency.value=hz;f.Q.value=q
   return node.connect(f)
 }
 // Only the common part of the stereo mix gets the speech boost.
 const speech=filter(filter(mid,'highpass',205,.68),'lowpass',5100,.7)
 const presence=filter(speech,'peaking',1950,.85)
 presence.gain.value=2.8
 const focus=presence.connect(gain(0)),field=gain(0)
 const pair=ctx.createChannelMerger(2)
 for(let i=0;i<2;i++){
   focus.connect(pair,0,i)
   field.connect(gain(i?-1:1)).connect(pair,0,i)
 }
 pair.connect(out)
 const air=filter(side,'highpass',155,.707)
 air.connect(gain(.29)).connect(field)
 function reflection(src,ms,level,cut){
   const delay=ctx.createDelay(.08)
   delay.delayTime.value=ms/1000
   filter(src,'lowpass',cut,.67).connect(delay).connect(gain(level)).connect(field)
 }
 // Filtered crossfeed, then short wall reflections. No feedback loop.
 reflection(side,.38,-.32,1000)
 reflection(air,9,.25,6500)
 reflection(air,17,-.18,4400)
 reflection(air,29,.11,3200)
 reflection(speech,14,.078,3400)
 reflection(speech,24,-.07,2700)
 return (dialog,space)=>{
   focus.gain.setTargetAtTime(dialog*.008,ctx.currentTime,.025)
   field.gain.setTargetAtTime(space*.01,ctx.currentTime,.035)
 }
}
