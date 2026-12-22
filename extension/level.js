// Linked stereo RMS controller, before the user's volume control.
class PulseLevel extends AudioWorkletProcessor {
 constructor(){
   super()
   this.gain=1
   this.rms2=0.01
   this.floorPower=0
   this.hold=0
   this.strength=2
   this.frames=0
   this.configure({strength:2})
   this.port.onmessage=({data})=>{
     if(data==='stop')this.done=true
     else this.configure(typeof data==='number'?{strength:data}:data)
   }
 }
 configure({strength,kind,speed}){
   const music=kind==='music',speech=kind==='speech'
   this.strength=strength
   this.response=(speed==='fast'?.5:speed==='slow'?2:1)*(music?1.45:speech?.75:1)
   this.factor=music?.85:speech?1.12:1
   this.floor=speech?.006:.004
   this.target=music?.1:speech?.12:.11
 }
 process(inputs,outputs){
   if(this.done)return false
   const input=inputs[0],out=outputs[0]
   if(!input.length)return true
   const n=input[0].length,dt=n/sampleRate
   let energy=0,peak=0
   for(const channel of input){
     for(let j=0;j<n;j++){
       const v=channel[j]
       energy+=v*v
       peak=Math.max(peak,Math.abs(v))
     }
   }
   energy/=n*input.length
   this.rms2+=(energy-this.rms2)*(1-Math.exp(-dt/this.response/(energy>this.rms2?.018:.26)))
   // Short RMS window keeps a single quiet sample from reopening the boost.
   this.floorPower+=(energy-this.floorPower)*(1-Math.exp(-dt/.045))
   const k=this.strength
   let target=Math.min(k===1?1.65:k===3?3.6:2.6,Math.max(.12,(this.target/Math.sqrt(this.rms2+1e-9))**(this.factor*(k===1?.43:k===3?.96:.76))))
   // Fade gain back to unity below the speech range. No hard gate.
   const openness=Math.min(1,Math.max(0,(Math.sqrt(this.floorPower)-this.floor)/.008))
   if(target>1)target=1+(target-1)*openness*openness*(3-2*openness)
   target=Math.min(target,.88/Math.max(peak,.001))
   const old=this.gain
   // A short hold prevents pumping between beats and syllables.
   if(target<old*.97)this.hold=.095
   else this.hold=Math.max(0,this.hold-dt)
   if(target<=old||!this.hold||openness<.05){
     const tau=target<old?.012:openness<.05?.15:.43
     this.gain+=(target-old)*(1-Math.exp(-dt/(this.response*tau)))
   }
   this.gain=Math.min(this.gain,.94/Math.max(peak,.001))
   this.frames+=n
   if(this.frames>=sampleRate/5){
     this.frames=0
     const db=Math.round(20*Math.log10(this.gain)*10)/10
     if(db!==this.lastDb){this.lastDb=db;this.port.postMessage?.(db)}
   }
   const delta=(this.gain-old)/n
   for(let k=0;k<out.length;k++){
     const src=input[k]||input[0],dest=out[k]
     for(let j=0;j<n;j++)dest[j]=Math.max(-.96,Math.min(.96,src[j]*(old+delta*(j+1))))
   }
   return true
 }
}
registerProcessor('pulse-level',PulseLevel)
