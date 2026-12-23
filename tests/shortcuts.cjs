const assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs')
const ev={addListener(){}},notes=[],installed=[],changes=[],store={}
let key,uninstall,opened=false
const chrome={
 runtime:{onInstalled:{addListener(fn){installed.push(fn)}},getManifest:()=>({version:'4.9.0'}),onStartup:ev,onMessage:ev,
   setUninstallURL:async url=>{uninstall=url},getContexts:async()=>opened?[{}]:[],sendMessage:async m=>{if(m.to==='audio')notes.push(m)}},
 commands:{onCommand:{addListener(fn){key=fn}}},
 storage:{local:{get:async()=>store},onChanged:{addListener(fn){changes.push(fn)}}},
 tabs:{onUpdated:ev,onRemoved:ev}
}
const context={chrome,URL,importScripts(){},console}
vm.runInNewContext(['common','personal','worker'].map(f=>fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8')).join('\n'),context)
;(async()=>{
 await Promise.all(installed.map(fn=>fn({reason:'install'})))
 assert.equal(uninstall,'https://xsite-alt.github.io/Pulse/feedback.html')
 store.feedback49=false
 changes.forEach(fn=>fn({feedback49:{newValue:false}},'local'))
 await new Promise(r=>setImmediate(r))
 assert.equal(uninstall,'')
 await key('pulse-mute')
 assert.equal(notes.length,0)
 opened=true
 const commands=Object.keys(require('../extension/manifest.json').commands)
 for(const command of commands)await key(command)
 assert.deepEqual(notes.map(x=>[x.op,x.value,x.privateMode]),[['silence',undefined,false],['dim',undefined,false],['nudge',5,false],['nudge',-5,false]])
 console.log('Shortcuts and feedback URL OK')
})()
