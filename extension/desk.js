const $=q=>document.querySelector(q)
let prefs,me,job,busy=false,dirty=false,dragging=false,signature='',last=[],active={},status={}
const seen=new Map()
const tr=(a,b)=>prefs.lang==='en'?b:a
const node=(tag,cls,text)=>{
 const el=document.createElement(tag)
 el.className=cls
 if(text!==undefined)el.textContent=text
 return el
}
function warn(e){
 console.error(e)
 $('#error').hidden=false
 $('#error').textContent=tr('Вкладка недоступна. Проверь, что она открыта.','Tab unavailable. Check that it is still open.')
}
async function call(op,id=me.id,patch={}){
 const r=await chrome.runtime.sendMessage({to:'worker',op,id,patch})
 if(!r||r.error||r.failures)throw Error(op)
 return r
}
function button(text,fn,cls=''){
 const b=node('button',cls,text)
 b.onclick=async()=>{
   $('#error').hidden=true
   try{await fn()}catch(e){warn(e)}
   refresh()
 }
 return b
}
function card(t,playing,muted=false){
 const panel=node('section',''),row=node('div','row')
 const jump=button('',async()=>{
   await chrome.tabs.update(t.id,{active:true})
   await chrome.windows.update(t.windowId,{focused:true})
 },'jump')
 const mark=node('span','mark'),caption=node('span','caption')
 icon(mark,t)
 const name=brand(host(t.url))
 caption.append(node('b','',name),node('small','',/^https?:/i.test(t.title)?name:t.title||name))
 jump.title=tr('Перейти к вкладке','Go to tab')+' · '+name
 jump.append(mark,caption)
 row.append(jump)
 if(!muted&&playing.length>1&&!status.solo){
   const solo=button(tr('Соло','Solo'),()=>call('mixSolo',t.id,{ids:playing.map(x=>x.id)}))
   solo.title=tr('Оставить звук только здесь','Listen to this tab only')
   row.append(solo)
 }
 const mute=button(muted?tr('Включить','Unmute'):'',()=>call(muted?'mixOne':'mixMute',me.id,{id:t.id}))
 if(!muted){
   mute.title=tr('Заглушить','Mute')+' · '+name
   mute.setAttribute('aria-label',mute.title)
   mute.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" fill="none"><path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/></svg>'
 }
 row.append(mute)
 panel.append(row)
 const a=active[t.id]
 if(!muted&&a){
   const line=node('div','row track'),slider=node('input',''),out=node('output','')
   slider.type='range';slider.min=1;slider.max=prefs.max
   slider.setAttribute('aria-label',tr('Громкость','Volume')+' · '+name)
   function fill(v){
     slider.value=v
     slider.style.setProperty('--x',100*(v-1)/(prefs.max-1)+'%')
     out.textContent=v+'%'
   }
   fill(a.vol)
   if(a.game)caption.firstChild.textContent+=tr(' · Игра',' · Game')
   let pending=false,wanted
   slider.onpointerdown=e=>{dragging=true;slider.setPointerCapture(e.pointerId)}
   slider.onlostpointercapture=slider.onpointercancel=()=>{dragging=false;refresh()}
   slider.oninput=async()=>{
     wanted=Number(slider.value);fill(wanted)
     if(pending)return
     pending=true
     try{
       while(wanted!==undefined){
         const vol=wanted;wanted=undefined
         await call('remoteVolume',t.id,{vol})
       }
     }catch(e){warn(e)}finally{pending=false;refresh()}
   }
   line.append(slider,out);panel.append(line)
 }
 return panel
}
function render(playing,quiet){
 const key=JSON.stringify([status.solo,playing.map(t=>[t.id,t.url,t.title,t.windowId,active[t.id]?.vol,active[t.id]?.game]),quiet.map(t=>[t.id,t.title,t.windowId])])
 if(key===signature||dragging)return
 signature=key
 $('#count').textContent=tr('Играет · ','Playing · ')+playing.length
 $('#undoSolo').hidden=!status.solo
 $('main').replaceChildren(...playing.map(t=>card(t,playing)))
 if(!playing.length)$('main').append(node('section','note',tr('Здесь появятся вкладки со звуком','Tabs playing audio will appear here')))
 $('details').hidden=!quiet.length
 $('summary').textContent=tr('Заглушены в микшере · ','Muted in mixer · ')+quiet.length
 $('#quiet').replaceChildren(...quiet.map(t=>card(t,playing,true)))
 $('#tip').hidden=!!playing.length&&playing.every(t=>active[t.id])
}
async function sample(){
 if(document.hidden)return
 const watch=last.some(t=>active[t.id]&&!active[t.id].mixerMuted&&!active[t.id].mute&&active[t.id].vol)
 const meter=watch?await chrome.runtime.sendMessage({to:'audio',op:'activity',id:me.id}).catch(()=>null):null
 const now=performance.now()
 const playing=last.filter(t=>{
   const a=active[t.id]
   if(t.mutedInfo?.muted&&(!a||t.mutedInfo.reason!=='capture'))return false
   if(!a)return t.audible
   if(a.mute||a.mixerMuted||!a.vol)return false
   if(typeof meter?.[t.id]!=='boolean')return t.audible
   if(meter[t.id])seen.set(t.id,now)
   return now-(seen.get(t.id)??-Infinity)<800
 })
 render(playing,last.filter(t=>status.mutedIds?.includes(t.id)))
 if(watch&&!document.hidden&&!dirty)job=setTimeout(()=>tick(false),prefs.eco?650:300)
}
async function tick(full){
 if(busy){dirty=true;return}
 busy=true
 try{
   if(full){
     const [tabs,states,mix]=await Promise.all([chrome.tabs.query({}),call('list'),call('mixStatus')])
     last=tabs.filter(t=>t.id!==me.id&&t.incognito===me.incognito)
     active=states;status=mix
   }
   await sample()
 }catch(e){warn(e)}finally{busy=false;if(dirty){dirty=false;refresh()}}
}
function refresh(){
 clearTimeout(job)
 if(busy){dirty=true;return}
 if(!document.hidden)job=setTimeout(()=>tick(true),60)
}
async function init(){
 const data=await chrome.storage.local.get(['prefs','personal'])
 prefs={...defaults,...data.prefs}
 me=await chrome.tabs.getCurrent()
 const root=document.documentElement
 root.lang=prefs.lang
 const light=prefs.theme==='light'||prefs.theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches
 root.classList.toggle('light',light)
 root.dataset.accent=prefs.accent
 if(prefs.accent==='custom'&&data.personal?.color)root.style.setProperty('--accent',legible(data.personal.color,light))
 $('#title').textContent=tr('Микшер','Mixer')
 document.title='Pulse · '+$('#title').textContent
 $('#tip').textContent=tr('Нужен ползунок? Открой Pulse на нужной вкладке и один раз измени громкость.','For a slider, open Pulse on that tab and change its volume once.')
 for(const [id,text,op] of [['undoSolo',tr('Завершить соло','End solo'),'mixRestoreSolo'],['all',tr('Вернуть звук всем','Restore all'),'mixAll']]){
   $('#'+id).textContent=text
   $('#'+id).onclick=()=>call(op).catch(warn).finally(refresh)
 }
 chrome.tabs.onUpdated.addListener((id,info)=>{if(['audible','title','url','mutedInfo'].some(k=>k in info))refresh()})
 chrome.tabs.onRemoved.addListener(id=>{seen.delete(id);refresh()})
 chrome.runtime.onMessage.addListener(m=>{if(m.to==='desk')refresh()})
 document.addEventListener('visibilitychange',refresh)
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.prefs||changes.personal))location.reload()})
 await tick(true)
}
init().catch(warn)
