importScripts('common.js','mixer.js','personal.js')
// An unpacked reload can fire onInstalled even when the version did not change.
chrome.runtime.onInstalled?.addListener(async info=>{
 const to=chrome.runtime.getManifest().version
 if(info.reason!=='update'||!info.previousVersion||info.previousVersion===to)return
 const data=await chrome.storage.local.get(['prefs','profiles','library','personal','upgrade30'])
 if(data.upgrade30?.to===to)return
 const snapshot={app:'Pulse',schema:1,prefs:{...defaults,...data.prefs},profiles:data.profiles||{},library:data.library||{},personal:{...personalDefaults,...data.personal}}
 try{
   await chrome.storage.local.set({backupWarning:false,upgrade30:{from:info.previousVersion,to,snapshot}})
 }catch{await chrome.storage.local.set({backupWarning:true}).catch(()=>{})}
})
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
 if(op==='list')return states()
 if(op==='sources'){
   if(await exists()&&await audio('watches'))await notifySources()
   return true
 }
 const data=await chrome.storage.local.get(['prefs','personal'])
 const p={...defaults,...data.prefs}
 if(op==='shortcut'){
   if(!await exists())return
   const action={'pulse-mute':'silence','pulse-dim':'dim','pulse-up':'nudge','pulse-down':'nudge'}[patch.command]
   if(!action)return
   await audio(action,null,{privateMode:false,value:action==='nudge'?(patch.command==='pulse-up'?1:-1)*p.step:undefined})
   await chrome.runtime.sendMessage({to:'desk',op:'refresh'}).catch(()=>{})
   return
 }
 const maxFor=site=>Math.min(p.max,data.personal?.sites?.[site]?.cap||600)
 if(op==='ended'||op==='stop'){
   if(op==='stop'&&await exists())await audio('stop',id)
   const remaining=await states()
   if(!remaining[id])await badge(id,null,p)
   if(!Object.keys(remaining).length&&await exists())await chrome.offscreen.closeDocument()
   return true
 }
 const all=await states()
 if(op==='expired'){await badge(id,all[id]);return true}
 if(op.startsWith('mix'))return mixer(op,id,patch,all)
 if(op==='sceneVolume'){
   const current=all[id],t=await chrome.tabs.get(id)
   // За время предпросмотра пользователь мог сменить сайт или громкость.
   if(!current||t.incognito||current.privateMode||current.site!==patch.site||host(t.url)!==patch.site||current.vol!==patch.from||!Number.isFinite(patch.vol))throw Error('Источник изменился')
   current.vol=Math.max(1,clamp(patch.vol,maxFor(current.site)))
   await audio('set',id,{state:current})
   await badge(id,current)
   return current
 }
 if(op==='remoteVolume'){
   const current=all[id]
   if(!current)throw Error('Открой Pulse на этой вкладке.')
   current.vol=Math.max(1,clamp(patch.vol,maxFor(current.site)))
   await audio('set',id,{state:current})
   await badge(id,current)
   await rememberVolume(current)
   return current
 }
 if(op==='limits'){
   for(const [key,current] of Object.entries(all)){
     if(current.vol<=maxFor(current.site)&&current.curve===p.curve&&current.limit===p.limit&&current.duck===p.duck&&current.fade===p.fade)continue
     current.curve=p.curve;current.limit=p.limit;current.duck=p.duck;current.fade=p.fade
     current.vol=Math.min(current.vol,maxFor(current.site))
     await audio('set',+key,{state:current})
     await badge(+key,current)
   }
   return true
 }
 if(op==='prefs'){
   const changed=p.curve!==patch.curve||p.limit!==patch.limit||p.max!==patch.max||p.duck!==patch.duck||p.fade!==patch.fade
   Object.assign(p,patch)
   await chrome.storage.local.set({prefs:p})
   if(!changed)return true
   for(const [num,s] of Object.entries(all)){
     s.curve=p.curve;s.limit=p.limit;s.fade=p.fade;s.duck=p.duck
     s.vol=clamp(s.vol,maxFor(s.site))
     await audio('set',+num,{state:s})
     await badge(+num,s,p)
   }
   return true
 }
 const tab=await chrome.tabs.get(id)
 const site=host(tab.url)
 if(patch?.site&&patch.site!==site)throw Error('Вкладка изменилась. Открой Pulse заново.')
 const previous=all[id]?.vol,wasBackground=all[id]?.background
 const s=all[id]||initial()
 const mixerMuted=!!s.mixerMuted
 Object.assign(s,patch,{privateMode:!!tab.incognito,mixerMuted,curve:p.curve,limit:p.limit,site,fade:p.fade,duck:p.duck})
 s.vol=clamp(s.vol,maxFor(s.site))
 let token
 if(!all[id]){
   if(!/^https?:|^file:/.test(tab.url))throw Error('Открой обычную вкладку с аудио.')
   if(!await exists())await chrome.offscreen.createDocument({url:'audio.html',reasons:['USER_MEDIA'],justification:'Локальная обработка звука вкладки через Web Audio'})
   try {token=await chrome.tabCapture.getMediaStreamId({targetTabId:id})}
   catch {
     if(!Object.keys(all).length&&await exists())await chrome.offscreen.closeDocument()
     throw Error('Открой Pulse на нужной вкладке. Chrome может запрещать захват этой страницы.')}
 }
 try{await audio('set',id,{state:s,token})}
 catch(e){
   if(token&&!Object.keys(all).length&&await exists())await chrome.offscreen.closeDocument()
   throw e
 }
 await badge(id,s,p)
 if(!all[id]||s.background!==wasBackground)await notifySources().catch(()=>{})
 if(s.vol!==previous)await rememberVolume(s)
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
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&(changes.personal||changes.prefs))send({op:'limits'}).then(()=>chrome.runtime.sendMessage({to:'desk',op:'refresh'})).catch(()=>{})
})
chrome.tabs.onRemoved.addListener(id=>{
 send({op:'sources'}).catch(()=>{})
 send({op:'stop',id})
 chrome.storage.session.get('mix16').then(({mix16})=>{if(mix16?.owner===id)send({op:'mixClose',id})})
})
chrome.tabs.onUpdated.addListener((id,info)=>{
 if('audible' in info||'mutedInfo' in info)send({op:'sources'}).catch(()=>{})
 if(info.url)send({op:'list'}).then(all=>{
   if(all[id]&&all[id].site!==host(info.url))send({op:'stop',id})
 })
})

// Run through the same serialized queue as gain changes. Never store private sessions.
async function rememberVolume(state){
 if(state.privateMode||!state.site)return
 const key='pulse35:'+state.site
 const rule=(await chrome.storage.local.get(key))[key]
 if(rule?.mode==='last'&&rule.volume!==state.vol)
   await chrome.storage.local.set({[key]:{...rule,volume:state.vol}})
}
async function notifySources(){
 const audible=await chrome.tabs.query({audible:true})
 const ids=audible.filter(t=>!t.mutedInfo?.muted).map(t=>[t.id,Number(!!t.incognito)])
 await audio('sources',null,{value:ids})
}

// Global commands affect only the normal mixer, never private windows.
chrome.commands?.onCommand.addListener(command=>send({op:'shortcut',patch:{command}}).catch(console.error))
async function updateFeedback(){
 const {feedback49,prefs}=await chrome.storage.local.get(['feedback49','prefs'])
 await chrome.runtime.setUninstallURL(feedback49===false?'':'https://xsite-alt.github.io/Pulse/feedback.html'+(prefs?.lang==='en'?'?lang=en':''))
}
if(chrome.runtime.setUninstallURL){
 chrome.runtime.onInstalled.addListener(()=>updateFeedback().catch(console.error))
 chrome.runtime.onStartup.addListener(()=>updateFeedback().catch(console.error))
 chrome.storage.onChanged.addListener((changes,area)=>{
   if(area==='local'&&(changes.feedback49||changes.prefs?.newValue?.lang!==changes.prefs?.oldValue?.lang))updateFeedback().catch(console.error)
 })
}
