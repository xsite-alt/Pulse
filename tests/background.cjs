const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx={chrome:{runtime:{onMessage:{addListener(){}}}},clearInterval,setInterval}
vm.runInNewContext(fs.readFileSync(__dirname+'/../extension/audio.js','utf8')+'\nthis.map=channels',ctx)
const music={state:{background:30},target:.8,group:0,ctx:{currentTime:1},focus:{gain:{cancelAndHoldAtTime(){},linearRampToValueAtTime(v){music.value=v}}}}
ctx.map.set(1,music)
const sources=value=>ctx.handle({op:'sources',value})
;(async()=>{
 await sources([[1,0],[3,1]])
 assert.equal(music.value,undefined)
 await sources([[3,0]])
 assert.equal(music.value,.3)
 assert.equal(music.target,.8)
 await sources([])
 assert.equal(music.value,1)
 ctx.map.set(2,{...music,state:{background:50}})
 await sources([[2,0]])
 assert.equal(music.value,1)
 console.log('Background audio, private separation and restore OK')
})()
