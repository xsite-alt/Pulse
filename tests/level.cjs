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
