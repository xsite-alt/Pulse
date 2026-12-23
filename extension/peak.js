// Стереоканалы делят один коэффициент. Короткая задержка даёт время погасить пик.
class PulsePeak extends AudioWorkletProcessor {
 constructor(){
   super()
   this.port.onmessage=()=>{this.l.fill(0);this.r.fill(0);this.g=this.goal=1;this.hold=0}
   this.n=Math.round(sampleRate*.004)
   this.l=new Float32Array(this.n);this.r=new Float32Array(this.n)
   this.index=0;this.g=1;this.hold=0;this.goal=1
   this.release=1-Math.exp(-1/(sampleRate*.085))
 }
 process([input],[out]){
   if(!input.length)return true
   const [l,r=l]=input
   for(let i=0;i<l.length;i++){
     const peak=Math.max(Math.abs(l[i]),Math.abs(r[i]))
     const goal=peak>.98?.98/peak:1
     if(goal<this.goal){this.goal=goal;this.step=(this.g-goal)/this.n;this.hold=this.n*2}
     else if(goal<=this.goal)this.hold=this.n*2
     if(this.hold>0){
       this.hold--
       if(this.g>this.goal)this.g=Math.max(this.goal,this.g-this.step)
     }else{
       this.g+=(1-this.g)*this.release
       this.goal=this.g
     }
     const j=this.index,a=this.l[j],b=this.r[j]
     const gain=Math.min(this.g,.98/Math.max(.98,Math.abs(a),Math.abs(b)))
     out[0][i]=a*gain;out[1][i]=b*gain
     this.l[j]=l[i];this.r[j]=r[i];this.index=(j+1)%this.n
   }
   return true
 }
}
registerProcessor('pulse-peak',PulsePeak)
