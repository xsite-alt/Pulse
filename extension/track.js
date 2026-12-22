// Night Drive. Two original looping stems rendered locally once on first play.
function compose(ctx){
 const rate=24000,bar=2.4,length=rate*bar*8
 let seed=752
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*2-1
 const buffers=[0,1].map(()=>ctx.createBuffer(2,length,rate))
 function note(stem,start,duration,midi,amp,pan,style){
   const l=buffers[stem].getChannelData(0),r=buffers[stem].getChannelData(1)
   const f=2*Math.PI*440*2**((midi-69)/12),a=Math.round(start*rate)
   const L=amp*Math.sqrt((1-pan)/2),R=amp*Math.sqrt((1+pan)/2)
   let noise=0
   for(let j=0;j<duration*rate;j++){
     const t=j/rate,x=f*t,q=t/duration
     let y
     if(style===0)y=(Math.sin(x)+.25*Math.sin(2.002*x)+.1*Math.sin(3*x))*Math.exp(-3*q)*Math.min(t*32,1)
     if(style===1)y=(Math.sin(x)+.38*Math.sin(2*x)+.13*Math.sin(4*x))*Math.exp(-5*q)*Math.min(t*150,1)
     if(style===2)y=(Math.sin(x)+.28*Math.sin(2*x))*Math.exp(-1.7*q)*Math.min(t*110,1)
     if(style===3)y=Math.sin(t*300+27*(1-Math.exp(-t*38)))*Math.exp(-6*q)
     if(style===4){const v=random();y=(v-noise)*Math.exp(-6*q);noise=v}
     const k=(a+j)%length
     y*=Math.min(1,Math.max(0,1-q)*10)
     l[k]+=y*L;r[k]+=y*R
   }
 }
 const chords=[[50,57,60,65,69],[46,53,57,62,65],[41,48,55,57,60],[48,55,58,62,67]]
 for(let i=0;i<8;i++){
   const time=bar*i,c=chords[i%4],v=[.42,.42,1,1,.28,.28,.85,.85][i]
   for(let n=1;n<5;n++)note(0,time+n*.012,2.85,c[n],.095*v,n%2?.6:-.6,0)
   for(const [j,n] of [[0,4],[1.5,3],[2.5,2],[4,3],[6,4],[7,2]]){
     note(0,time+j*.3,.94,c[n]+12,.117*v,Math.sin(j+i)*.52,1)
     note(0,time+j*.3+.45,.75,c[n]+12,.031*v,-.65,1)
   }
   for(const b of [0,1.2,1.8])note(1,time+b,.61,c[0]-12,.185*v,0,2)
   for(const b of [0,.93,1.2,2.1])note(1,time+b,.31,0,.26*v,0,3)
   for(let j=0;j<8;j++)note(1,time+j*.3,.12,0,(j%2?.04:.015)*v,j%2?.55:-.55,4)
   for(const b of [.6,1.8])note(1,time+b,.2,0,.096*v,-.2,4)
 }
 return buffers
}
