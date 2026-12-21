// Linked stereo RMS controller, before the user's volume control.
class PulseLevel extends AudioWorkletProcessor {
 constructor(){
   super()
   this.gain=1
   this.rms2=0.01
   this.floorPower=0
   this.strength=2
   this.port.onmessage=({data})=>{if(data==='stop')this.done=true;else this.strength=data}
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
   this.rms2+=(energy-this.rms2)*(1-Math.exp(-dt/(energy>this.rms2?.035:.35)))
   // Short RMS window keeps a single quiet sample from reopening the boost.
   this.floorPower+=(energy-this.floorPower)*(1-Math.exp(-dt/.045))
   const k=this.strength
   let target=Math.min(k===1?1.55:k===3?3.4:2.5,Math.max(.12,(.11/Math.sqrt(this.rms2+1e-9))**(k===1?.4:k===3?.94:.72)))
   // Fade gain back to unity below the speech range. No hard gate.
   const openness=Math.min(1,Math.max(0,(Math.sqrt(this.floorPower)-.004)/.008))
   if(target>1)target=1+(target-1)*openness*openness*(3-2*openness)
   target=Math.min(target,.88/Math.max(peak,.001))
   const old=this.gain
   this.gain+=(target-old)*(1-Math.exp(-dt/(target<old?.026:.65)))
   this.gain=Math.min(this.gain,.94/Math.max(peak,.001))
   const delta=(this.gain-old)/n
   for(let k=0;k<out.length;k++){
     const src=input[k]||input[0],dest=out[k]
     for(let j=0;j<n;j++)dest[j]=Math.max(-.96,Math.min(.96,src[j]*(old+delta*(j+1))))
   }
   return true
 }
}
registerProcessor('pulse-level',PulseLevel)
