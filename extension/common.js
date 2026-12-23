const presets={
 flat:[0,0,0,0,0,0,0,0,0,0],
 bass:[5,6,4,1,0,-1,0,0,1,1],
 voice:[-8,-5,-2,-1,0,1,2,1,0,-1],
 night:[-5,-4,-2,0,1,2,2,0,-2,-3]
}
const defaults={width:480,fps:60,curve:'ear',smart:true,compact:false,fade:400,duck:35,theme:'auto',step:5,limit:'boost',max:300,lang:'ru',wave:true,eco:false,visual:'ribbon',accent:'blue'}
const initial=()=>({vol:100,space:0,dialog:0,fx:[0,0,0,0,0],amount:100,kind:"auto",speed:"normal",mono:false,bypass:false,mute:false,strength:2,game:false,stable:false,balance:0,mode:'flat',eq:[...presets.flat]})
const host=url=>{try{return new URL(url).hostname}catch{return ''}}
const clamp=(x,max)=>Math.min(max,Math.max(0,Math.round(x)))
