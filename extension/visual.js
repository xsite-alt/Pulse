let frame=0,stamp=0,colors
function wave(){
 // При поиске активной вкладки видимость панели уже может измениться.
 if(!prefs||!personal||!siteView)return
 cancelAnimationFrame(frame)
 const version=++stamp
 const c=$('canvas'),g=c.getContext('2d'),kind=prefs.visual
 const hero=$('.hero')
 hero.style.removeProperty('--glow')
 c.hidden=kind==='off'||personal.hidden?.includes('wave')
 if(prefs.compact||c.hidden||document.hidden||$('main').hidden)return
 const motion=prefs.fps!==0&&!prefs.eco&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const color=getComputedStyle(hero).getPropertyValue('--accent').trim()
 const grad=g.createLinearGradient(0,0,680,0)
 grad.addColorStop(0,color+'00');grad.addColorStop(.25,color)
 grad.addColorStop(.65,prefs.accent==='blue'?'#a392fa':color);grad.addColorStop(1,color+'00')
 let data=[],power=0,last=-100,next=0,pending=false
 function paint(now){
   if(version!==stamp)return
   if(motion)frame=requestAnimationFrame(paint)
   if(motion&&now-last<(connected?(prefs.fps===60?16:32):65))return
   last=now
   if(motion&&connected&&now>next&&!pending){
     next=now+95;pending=true
     chrome.runtime.sendMessage({to:'audio',op:'levels',id:tab.id}).then(d=>{
       if(Array.isArray(d))data=d
     }).catch(()=>{}).finally(()=>pending=false)
   }
   power+=((connected&&data.length?Math.max(...data)/255:0)-power)*.35
   if(motion&&connected)hero.style.setProperty('--glow',Math.round(power*23)+'%')
   const t=motion?now*.001:0
   g.clearRect(0,0,680,84)
   g.strokeStyle=g.fillStyle=grad
   if(kind==='ribbon'){
     for(let j=0;j<3;j++){
       g.beginPath()
       for(let x=0;x<=680;x+=3){
         const u=x/680,a=Math.sin(Math.PI*u),v=(data[Math.min(31,Math.floor(32*u))]||0)/255
         g.lineTo(x,42+a*(13+power*16+v*7)*Math.sin(u*14-t*(1.4+j*.45)+j*.9))
       }
       g.globalAlpha=.85;g.lineWidth=1.8;g.stroke()
       g.lineTo(680,42);g.lineTo(0,42);g.globalAlpha=.22;g.fill()
     }
   }else if(kind==='bars'){
     for(let i=0;i<53;i++){
       const h=4+Math.max(0,Math.sin(i*.4+t)*7)+(data[Math.abs(i-26)]||0)*.25
       g.beginPath();g.roundRect(12+i*12.5,42-h/2,6,h,3);g.fill()
     }
   }else if(kind==='dots'){
     for(let i=0;i<126;i++){
       const x=(i*83+t*(10+i%4*3))%680,u=x/680,layer=i%3
       const envelope=Math.sin(Math.PI*u)
       const y=42+envelope*(Math.sin(10*u-t+layer*.8)*(9+power*13)+Math.cos(i*17+t*.8)*(4+layer*3))
       g.globalAlpha=.33+.24*layer;g.beginPath();g.arc(x,y,1.2+layer*.75,0,7);g.fill()
     }
   }else{
     const count=kind==='line'?1:8
     for(let i=0;i<count;i++){
       const phase=i*.29
       g.globalAlpha=count===1?1:.22+i*.088;g.lineWidth=count===1?3:1.65;g.beginPath()
       for(let x=0;x<=680;x+=5){
         const u=x/680,a=Math.sin(Math.PI*u)
         const ripple=Math.sin(11*u-t*1.4+phase)*Math.cos(4*u+t*.74-phase*.5)
         const level=(data[Math.min(30,Math.floor(u*31))]||0)/255
         g.lineTo(x,42+a*(ripple*(17+power*9)+(i-(count-1)/2)*2+level*4))
       }
       g.stroke()
     }
   }
 }
 paint(0)
}
