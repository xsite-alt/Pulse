importScripts('common.js','mixer.js')
const exists=async()=> (await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']})).length>0
async function audio(op,id,data={}) {
 const result=await chrome.runtime.sendMessage({to:'audio',op,id,...data})
 if(result?.error)throw Error(result.error)
 return result
}
async function states(){return await exists()?await audio('all'):{}}
async function badge(id,s,p) {
 const text=s?.mute||s?.mixerMuted?'OFF':s?.game?'G'+Math.round(s.vol*s.duck/100):s&&s.vol!==100?String(s.vol):''
 await chrome.action.setBadgeText({tabId:id,text}).catch(()=>{})
}
async function run({op,id,patch}) {
 const p={...defaults,...(await chrome.storage.local.get('prefs')).prefs}
 if(op==='ended'||op==='stop'){
   if(op==='stop'&&await exists())await audio('stop',id)
   const remaining=await states()
   if(!remaining[id])await badge(id,null,p)
   if(!Object.keys(remaining).length&&await exists())await chrome.offscreen.closeDocument()
   return true
 }
 const all=await states()
 if(op==='list')return all
 if(op==='expired'){await badge(id,all[id]);return true}
 if(op.startsWith('mix'))return mixer(op,id,patch,all)
 if(op==='remoteVolume'){
   const current=all[id]
   if(!current)throw Error('Открой Pulse на этой вкладке.')
   current.vol=Math.max(1,clamp(patch.vol,p.max))
   await audio('set',id,{state:current})
   await badge(id,current)
   return current
 }
 if(op==='prefs'){
   const changed=p.limit!==patch.limit||p.max!==patch.max||p.duck!==patch.duck||p.fade!==patch.fade
   Object.assign(p,patch)
   await chrome.storage.local.set({prefs:p})
   if(!changed)return true
   for(const [num,s] of Object.entries(all)){
     s.limit=p.limit;s.fade=p.fade;s.duck=p.duck
     s.vol=clamp(s.vol,p.max)
     await audio('set',+num,{state:s})
     await badge(+num,s,p)
   }
   return true
 }
 const tab=await chrome.tabs.get(id)
 const site=host(tab.url)
 const s=all[id]||initial()
 const mixerMuted=!!s.mixerMuted
 Object.assign(s,patch,{mixerMuted,limit:p.limit,site,fade:p.fade,duck:p.duck})
 s.vol=clamp(s.vol,p.max)
 let token
 if(!all[id]){
   if(!/^https?:|^file:/.test(tab.url))throw Error('Открой обычную вкладку с аудио.')
   if(!await exists())await chrome.offscreen.createDocument({url:'audio.html',reasons:['USER_MEDIA'],justification:'Локальная обработка звука вкладки через Web Audio'})
   try {token=await chrome.tabCapture.getMediaStreamId({targetTabId:id})}
   catch {throw Error('Открой Pulse на нужной вкладке. Chrome может запрещать захват этой страницы.')}
 }
 await audio('set',id,{state:s,token})
 await badge(id,s,p)
 return s
}
let queue=Promise.resolve()
function send(m){
 const task=queue.then(()=>run(m))
 queue=task.catch(()=>{})
 return task
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(sender.tab&&sender.url?.startsWith('https://xsite-alt.github.io/Pulse/')){
   if(m.op==='extensions')chrome.tabs.create({url:'chrome://extensions/'}).then(()=>reply(true),()=>reply(false))
   return m.op==='extensions'
 }
 if(!sender.url?.startsWith(chrome.runtime.getURL('')))return
 if(m.to!=='worker')return
 send(m).then(value=>{
   reply(value)
   if(!['list','mixStatus','remoteVolume'].includes(m.op)||m.op==='remoteVolume'&&!sender.url.endsWith('/desk.html'))chrome.runtime.sendMessage({to:'desk',op:'refresh'}).catch(()=>{})
 },e=>reply({error:e.message}))
 return true
})
chrome.tabs.onRemoved.addListener(id=>{
 send({op:'stop',id})
 chrome.storage.session.get('mix16').then(({mix16})=>{if(mix16?.owner===id)send({op:'mixClose',id})})
})
chrome.tabs.onUpdated.addListener((id,info)=>{
 if(info.url)send({op:'list'}).then(all=>{
   if(all[id]&&all[id].site!==host(info.url))send({op:'stop',id})
 })
})
