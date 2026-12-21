// Only restore tabs whose last mute still belongs to Pulse.
async function mixer(op,owner,patch,all){
 const state=(await chrome.storage.session.get('mix16')).mix16||{solo:[],manual:[]}
 const tabs=new Map((await chrome.tabs.query({})).map(t=>[t.id,t]))
 function ours(item){
   const t=tabs.get(item.id)
   if(!t)return false
   if(item.engine)return !!all[item.id]?.mixerMuted
   return t.mutedInfo?.muted&&t.mutedInfo.extensionId===chrome.runtime.id
 }
 const save=()=>chrome.storage.session.set({mix16:state})
 for(const k of ['solo','manual'])state[k]=state[k].filter(ours)
 const key=op.includes('Solo')?'solo':'manual'
 let failures=0
 async function set(item,quiet){
   if(item.engine){
     const s={...all[item.id],mixerMuted:quiet}
     await audio('set',item.id,{state:s})
     await badge(item.id,s)
   }else{
     const t=await chrome.tabs.get(item.id)
     if(quiet&&t.mutedInfo?.muted)return false
     if(!quiet&&t.mutedInfo?.extensionId!==chrome.runtime.id)return false
     await chrome.tabs.update(item.id,{muted:quiet})
   }
   return true
 }
 if(op==='mixOne'){
   for(const group of ['manual','solo']){
     const item=state[group].find(x=>x.id===patch.id)
     if(!item)continue
     try{await set(item,false);state[group]=state[group].filter(x=>x!==item)}catch{failures++}
   }
 }else if(op==='mixSolo'||op==='mixMute'){
   const ids=op==='mixSolo'?patch.ids:[patch.id]
   for(const id of new Set(ids)){
     const t=tabs.get(id),s=all[id]
     if(!t||id===owner||t.incognito!==tabs.get(owner)?.incognito||s?.mute||s?.mixerMuted||s?.vol===0||(!s&&(!t.audible||t.mutedInfo?.muted)))continue
     const item={id,engine:!!s}
     try{if(await set(item,true))state[key].push(item)}catch{failures++}
   }
   if(key==='solo'&&state.solo.length)state.owner=owner
 }else if(op==='mixRestore'||op==='mixRestoreSolo'||op==='mixClose'||op==='mixAll'){
   for(const group of op==='mixAll'?['solo','manual']:[op==='mixClose'?'solo':key]){
     if(op==='mixClose'&&state.owner!==owner)continue
     const keep=[]
     for(const item of state[group]){
       try{await set(item,false)}catch{keep.push(item);failures++}
     }
     state[group]=keep
   }
 }
 if(!state.solo.length)delete state.owner
 if(op!=='mixStatus')await save()
 return {mutedIds:[...state.solo,...state.manual].map(x=>x.id),solo:state.solo.length,manual:state.manual.length,failures}
}
