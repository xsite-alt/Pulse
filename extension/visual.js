let frame=0,stamp=0,colors
function wave(){
 cancelAnimationFrame(frame)
 const version=++stamp
 const c=$('canvas'),g=c.getContext('2d'),kind=prefs.visual
 const hero=$('.hero')
 hero.style.removeProperty('--glow')
 c.hidden=kind==='off'||personal.hidden.includes('wave')
 if(prefs.compact||c.hidden||document.hidden||$('main').hidden)return
 const motion=!prefs.eco&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const color=getComputedStyle(hero).getPropertyValue('--accent').trim()
 const grad=g.createLinearGradient(0,0,680,0)
 grad.addColorStop(0,color+'00');grad.addColorStop(.25,color)
 grad.addColorStop(.65,prefs.accent==='blue'?'#a392fa':color);grad.addColorStop(1,color+'00')
 let data=[],power=0,last=-100,next=0,pending=false
 function paint(now){
   if(version!==stamp)return
   if(motion)frame=requestAnimationFrame(paint)
   if(motion&&now-last<(connected?32:66))return
   last=now
   if(motion&&connected&&now>next&&!pending){
     next=now+125;pending=true
     chrome.runtime.sendMessage({to:'audio',op:'levels',id:tab.id}).then(d=>{
       if(Array.isArray(d))data=d
     }).catch(()=>{}).finally(()=>pending=false)
   }
   power+=((connected&&data.length?Math.max(...data)/255:0)-power)*.35
   if(motion&&connected)hero.style.setProperty('--glow',Math.round(power*23)+'%')
   const t=motion?now*.001:0
   g.clearRect(0,0,680,84)
   g.strokeStyle=g.fillStyle=grad
   if(kind==='bars'){
     for(let i=0;i<53;i++){
       const h=4+Math.max(0,Math.sin(i*.4+t)*7)+(data[Math.abs(i-26)]||0)*.25
       g.beginPath();g.roundRect(12+i*12.5,42-h/2,6,h,3);g.fill()
     }
   }else if(kind==='dots'){
     for(let i=0;i<108;i++){
       const x=(i*73+t*22)%680,y=42+Math.sin(x*.017+t+i*.19)*(12+power*16)+Math.cos(i*8)*10
       g.globalAlpha=.35+(i%5)*.15;g.beginPath();g.arc(x,y,1.4+i%3,0,7);g.fill()
     }
   }else{
     const count=kind==='line'?1:11
     for(let i=0;i<count;i++){
       g.globalAlpha=count===1?1:.25+i*.06;g.lineWidth=count===1?3:1.7;g.beginPath()
       for(let x=0;x<=680;x+=5){
         const u=x/680
         g.lineTo(x,42+Math.sin(u*Math.PI)*(Math.sin(13*u-t+i*.3)*Math.cos(5*u+t*.5+i*.1)*(16+power*12+(data[Math.floor(u*32)]||0)*.09)+(i-count/2)*2.4))
       }
       g.stroke()
     }
   }
 }
 paint(0)
}
document.addEventListener('visibilitychange',()=>{if(prefs)wave()})
