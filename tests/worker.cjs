const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs')
const ev={addListener(){}}
const channel={},personal={sites:{'example.org':{cap:100,step:0,panel:'mix'}}}
let installed,store={}
let opened=false,denied=false
const chrome={
 runtime:{onInstalled:{addListener(fn){installed=fn}},getManifest:()=>({version:"4.0.0"}),onMessage:ev,getContexts:async()=>opened?[{}]:[],sendMessage:async m=>{
   if(m.op==='all')return structuredClone(channel)
   if(m.op==='set')channel[m.id]=structuredClone(m.state)
   if(m.op==='stop')delete channel[m.id]
   return true
 }},
 offscreen:{createDocument:async()=>{opened=true},closeDocument:async()=>{opened=false}},
 storage:{local:{get:async()=>({personal,...store}),set:async patch=>Object.assign(store,patch)},onChanged:ev},
 tabs:{get:async()=>({url:'https://example.org/'}),onUpdated:ev,onRemoved:ev},
 tabCapture:{getMediaStreamId:async()=>{if(denied)throw Error();return 'test'}},
 action:{setBadgeText:async()=>{}}
}
const context={chrome,URL,importScripts(){}}
vm.runInNewContext(['common','personal','worker'].map(f=>fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8')).join('\n'),context)
const run=(op,patch={})=>context.send({op,id:1,patch})
;(async()=>{
 await installed({reason:'install'})
 assert.equal(store.upgrade30,undefined)
 await installed({reason:'update',previousVersion:'3.3.0'})
 const original=store.upgrade30
 assert.equal(original.from,'3.3.0')
 assert.equal(original.snapshot.personal.sites['example.org'].cap,100)
 context.validateSnapshot(original.snapshot)
 await installed({reason:'update',previousVersion:'3.5.0'})
 assert.equal(store.upgrade30,original)
 denied=true
 await assert.rejects(run('set',{vol:200}))
 assert.equal(opened,false)
 denied=false
 const key='pulse35:example.org'
 store[key]={mode:'last',volume:29,background:30}
 await run('set',{vol:220});assert.equal(channel[1].vol,100)
 assert.equal(store[key].volume,100)
 await run('remoteVolume',{vol:300});assert.equal(channel[1].vol,100)
 personal.sites['example.org'].cap=200
 await run('remoteVolume',{vol:300});assert.equal(channel[1].vol,200)
 assert.equal(store[key].volume,200)
 await context.rememberVolume({privateMode:true,site:'example.org',vol:14})
 assert.equal(store[key].volume,200)
 await assert.rejects(run('set',{site:'other.org',vol:42}))
 await assert.rejects(run('sceneVolume',{site:'other.org',from:200,vol:15}))
 await assert.rejects(run('sceneVolume',{site:'example.org',from:199,vol:15}))
 await run('sceneVolume',{site:'example.org',from:200,vol:15})
 assert.equal(channel[1].vol,15)
 assert.equal(store[key].volume,200)
 await run('sceneVolume',{site:'example.org',from:15,vol:280})
 assert.equal(channel[1].vol,200)
 personal.sites['example.org'].cap=150
 await run('limits');assert.equal(channel[1].vol,150)
 await run('stop');assert.equal(opened,false)
 console.log('Capture cleanup and site volume limits OK')
})()
