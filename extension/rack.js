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
 let before=''
 function apply(fx){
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
 return {output,apply}
}
function nightParameters(amount){
 const n=amount/100
 return {threshold:-8-19*n,ratio:1+5*n,knee:3+7*n,attack:.003+n*.005,release:.18+.18*n}
}
