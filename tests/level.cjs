const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
let Level
vm.runInNewContext(fs.readFileSync(__dirname+'/../extension/level.js','utf8'),{
 AudioWorkletProcessor:class {port={}},registerProcessor:(name,c)=>Level=c,sampleRate:48000
})
const fx=new Level()
function play(amp){
 const input=Float32Array.from({length:128},(_,j)=>amp*Math.sin(Math.PI*j/16))
 const out=new Float32Array(128)
 for(let i=0;i<1500;i++){
   assert(fx.process([[input]],[[out]]))
   assert(out.every(n=>Math.abs(n)<=.96))
 }
 return Math.max(...out)
}
assert(Math.abs(play(.003)-.003)<.0001)
assert(play(.03)>.05)
assert(play(.8)<.5)
assert.equal(play(0),0)
console.log('Level OK')
for(const speed of ['slow','normal','fast']){
 const responses=[]
 for(const kind of ['auto','music','speech']){
   fx.port.onmessage({data:{kind,speed,strength:2}})
   play(0)
   responses.push(play(.048))
   assert(play(.75)<.55)
 }
 assert(responses[2]>responses[0]&&responses[0]>responses[1])
}
fx.port.onmessage({data:'stop'})
assert.equal(fx.process([],[]),false)
console.log('All nine response combinations OK')
// A quiet passage followed by a loud cut, then a return to quiet speech.
const jump=new Level()
const block=new Float32Array(128),result=new Float32Array(128)
function feed(amp,ms){
 for(let n=0;n<ms*48;n+=128){
   for(let j=0;j<128;j++)block[j]=amp*Math.sin(j*Math.PI/16)
   jump.process([[block]],[[result]])
   assert(result.every(v=>Number.isFinite(v)&&Math.abs(v)<=.96))
 }
 return jump.gain
}
const quiet=feed(.03,3000),loud=feed(.8,100),again=feed(.03,4000)
assert(quiet>1.5&&loud<.5&&again>1.5)
console.log('Transition dB',...[quiet,loud,again].map(g=>(20*Math.log10(g)).toFixed(1)))
