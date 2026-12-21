const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const tabs=[1,2,3,4,5,6].map(id=>({id,audible:true,mutedInfo:{muted:false}}))
tabs[3].mutedInfo={muted:true,reason:'user'}
const states={2:{vol:40,mute:false},5:{vol:15,mute:true}}
const storage={}
const chrome={runtime:{id:'pulse'},tabs:{
 query:async()=>tabs,get:async id=>tabs[id-1],
 update:async(id,{muted})=>{tabs[id-1].mutedInfo={muted,extensionId:'pulse'}}
},storage:{session:{get:async()=>storage,set:async x=>Object.assign(storage,x)}}}
const context={chrome,audio:async(op,id,{state})=>{states[id]=state},badge:async()=>{}}
vm.runInNewContext(fs.readFileSync(__dirname+'/../extension/mixer.js','utf8'),context)
const action=(op,patch={})=>context.mixer(op,1,patch,states)
;(async()=>{
 await action('mixMute',{id:6})
 const result=await action('mixSolo',{ids:[1,2,3,4,5,6]})
 assert.equal(result.solo,2)
 assert.equal(result.manual,1)
 assert.equal(states[2].mixerMuted,true)
 assert.equal(tabs[2].mutedInfo.muted,true)
 await action('mixOne',{id:2})
 assert.equal(states[2].mixerMuted,false)
 assert.equal(tabs[2].mutedInfo.muted,true)
 assert.equal(tabs[5].mutedInfo.muted,true)
 assert.equal((await action('mixStatus')).solo,1)
 await action('mixRestoreSolo')
 assert.equal(states[2].mixerMuted,false)
 assert.equal(states[2].vol,40)
 assert.equal(tabs[2].mutedInfo.muted,false)
 assert.equal(tabs[3].mutedInfo.muted,true)
 assert.equal(states[5].mute,true)
 assert.equal(tabs[5].mutedInfo.muted,true)
 await action('mixRestore')
 assert.equal(tabs[5].mutedInfo.muted,false)
 await action('mixSolo',{ids:[2,3]})
 tabs[2].mutedInfo={muted:true,reason:'user'}
 await action('mixClose')
 assert.equal(tabs[2].mutedInfo.muted,true)
 assert.equal(states[2].mixerMuted,false)
 console.log('Mixer checks passed')
})()
