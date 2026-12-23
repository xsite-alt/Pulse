const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icons={
 desk:'M3 4h18v16H3zM7 8v8m5-8v8m5-8v8M5 11h4m1 3h4m1-4h4',
 gamepad:'M7 6h10c3 0 4 5 5 11 0 3-3 3-5 0l-2-2H9l-2 2c-2 3-5 3-5 0C3 11 4 6 7 6zM6 11h4M8 9v4M16 10h.1M18 12h.1',
 levels:'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
 arrow:'M5 19 19 5M6 5h13v13',
 undo:'M4 11h10a6 6 0 0 1 0 12M9 5l-6 6 6 6',
 mini:'M4 5h16v14H4zM11 11h6v5h-6z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 gear:'M3 6h6m4 0h8M3 17h11m4 0h3M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 save:'M6 21V4q0-1 1-1h10q1 0 1 1v17l-6-4z',
 reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
 silent:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6'
}
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
const button=(name,fn)=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;return b}
let personal,siteView
let prefs,tab,site,profiles,s,connected=false,revision=0
const tr=(ru,en)=>prefs.lang==='en'?en:ru
const rpc=async(op,patch)=>{
 const r=await chrome.runtime.sendMessage({to:'worker',op,id:tab?.id,patch})
 if(r?.error)throw Error(r.error)
 return r
}
function warn(e){
 $('#error').textContent=prefs?.lang==='en'?'Unable to apply. Open Pulse on a regular tab that supports audio capture.':e.message
 $('#error').hidden=false
}
function translate(){
 document.documentElement.lang=prefs.lang
 if(prefs.lang!=='en')return
 const dict={'Все настройки ↗':'All settings ↗','Ленты':'Ribbon','12 тем с предпросмотром доступны на странице настроек.':'Preview all 12 themes on the settings page.','Восемь тем — Midnight, Graphite, Arctic, Lavender, OLED, Carbon, Silver и Frost. Тёмное, светлое и системное оформление доступны отдельно. Акцент задаёт цвет кнопок и шкалы.':'Eight themes — Midnight, Graphite, Arctic, Lavender, OLED, Carbon, Silver and Frost. Dark, Light and System are separate. Accent sets the button and slider color.','Сайт':'Site','При открытии Pulse':'When opening Pulse','Только вкладка':'Tab only','Последний %':'Last volume','Профиль':'Profile','Фоновая музыка':'Background music','Выкл.':'Off','Эффекты':'Effects','Открыть микшер в отдельном окне':'Open mixer in a separate window','Моно':'Mono','Таймер сна':'Sleep timer','Свой':'Custom','Настроить панель и перенести данные ↗':'Customize and transfer settings ↗','Расширения ↗':'Extensions ↗','Перезапустить':'Reload',...moreEN,'Вкладки':'Tabs','Эквалайзер':'Equalizer','Настройки':'Settings','Сменить тему':'Switch theme','Сохранить настройки сайта':'Save site profile','Исходный звук и отключение обработки':'Reset and disconnect','Тише':'Quieter','Громче':'Louder','Громкость в процентах':'Volume in percent','Громкость':'Volume','Двойной клик по полосе сбрасывает её':'Double-click a band to reset it','Сброс':'Reset','Оформление':'Theme','Тёмное':'Dark','Светлое':'Light','Системное':'System','Максимум':'Maximum','Шаг кнопок и колеса':'Button and wheel step','Ограничитель пиков':'Peak limiter','Включён':'Always','Выше 100%':'Above 100%','Выключен':'Off','Анимация волны':'Wave animation','Включена':'On','Выключена':'Off','Язык':'Language','Профили сайтов':'Site profiles','Ограничитель смягчает резкие пики звука. В ночном режиме сжатие работает всегда.':'The limiter softens loud peaks. Night mode always uses compression.','Звук обрабатывается на устройстве. При сильном усилении возможны искажения. Начинай с небольшой громкости.':'Audio stays on your device. High gain may distort sound. Start at low volume.'}
 for(const el of $$('body *')){
   for(const n of el.childNodes)if(n.nodeType===3&&dict[n.data])n.data=dict[n.data]
   for(const a of ['title','aria-label'])if(dict[el.getAttribute(a)])el.setAttribute(a,dict[el.getAttribute(a)])
 }
}
function fill(el,n){el.value=n;el.style.setProperty('--x',100*(n-el.min)/(el.max-el.min)+'%')}
let clockJob
function clock(){
 clearTimeout(clockJob)
 const el=$('#clock')
 el.hidden=!s.until
 $('#sleep').value=s.until?'running':'0'
 if(!s.until)return
 const sec=Math.ceil((s.until-Date.now())/1000)
 if(sec<=0){s.until=0;s.mute=true;draw();return}
 el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 clockJob=setTimeout(clock,1000)
}
function draw(){
 drawPro()
 clock()
 $('#mono').classList.toggle('selected',!!s.mono)
 $('#mono').setAttribute('aria-pressed',!!s.mono)
 const hide=personal.hidden
 $('#stable').hidden=hide.includes('stable')&&!s.stable
 $('#game').hidden=hide.includes('game')&&!s.game
 $('#compare').hidden=hide.includes('compare')&&!s.bypass
 $('.modes13').hidden=$$('.modes13 button').every(el=>el.hidden)
 $('.ticks').hidden=hide.includes('ticks')

 $('#compare').setAttribute('aria-pressed',!!s.bypass)
 $('#compare').textContent=tr('Чистый звук','Clean audio')
 $('#compare').title=s.bypass?tr('Вернуть эффекты Pulse','Restore Pulse effects'):tr('Сравнить без эффектов, моно и баланса','Compare without effects, mono or balance')
 $('#compare').disabled=!s.bypass&&!s.dialog&&!s.space&&!s.mono&&!s.stable&&!s.balance&&!(s.fx||[]).some(Boolean)&&!s.eq.some(Boolean)&&s.mode!=='night'
 const plain=$('#compare').disabled||s.bypass
 $('#compare').setAttribute('aria-pressed',plain)
 $('#compare').title=plain?tr('Без эффектов. Выбери пресет или включи обработку.','No effects. Choose a preset or turn processing on.'):tr('Слушать без эффектов','Bypass effects')
 if(s.bypass)$('#compare').title=tr('Вернуть обработку','Restore effects')
 $$('#quick43 button').forEach(b=>b.classList.toggle('selected',!s.bypass&&b.dataset.mode===s.mode))
 document.body.classList.toggle('bypass',!!s.bypass)
 $('#brand').classList.toggle('active',connected)
 $('#stable').setAttribute('aria-pressed',!!s.stable)
 fill($('#balance'),s.balance||0)
 $('#center').textContent=s.balance?(s.balance<0?'L ':'R ')+Math.abs(s.balance)+'%':tr('Центр','Center')
 $$('#extra button').forEach(b=>b.classList.toggle('selected',b.dataset.mode===s.mode))
 const num=$('#num')
 animateDigits(num,s.vol)
 num.value=s.vol
 num.style.width=(String(s.vol).length+.18)+'ch'
 $('#vol').max=1000
 fill($('#vol'),position(s.vol));render13();showBackground(activeReduction)
 $('#mute').setAttribute('aria-pressed',String(s.mute||s.mixerMuted||!s.vol))
 $('#mute').innerHTML=svg(s.mute||s.mixerMuted||!s.vol?'silent':'sound')
 $('#mute').title=s.mute||s.mixerMuted||!s.vol?tr('Включить звук','Unmute'):tr('Выключить звук','Mute')
 $$('.ticks button').forEach(b=>b.classList.toggle('selected',parseInt(b.textContent)===s.vol))
 $$('#modes button').forEach(b=>b.classList.toggle('selected',b.dataset.mode===s.mode))
 $$('#bands input').forEach((el,i)=>{
   fill(el,s.eq[i]);el.previousElementSibling.textContent=(s.eq[i]>0?'+':'')+s.eq[i]
 })
 const base=profiles[site],pr=base?.variants?.[base.last]||base
 const same=pr&&(pr.dialog||0)===(s.dialog||0)&&(pr.space||0)===(s.space||0)&&String(pr.fx||initial().fx)===String(s.fx||initial().fx)&&s.amount===(pr.amount??100)&&s.kind===(pr.kind||"auto")&&s.speed===(pr.speed||"normal")&&!!s.mono===!!pr.mono&&(!pr.stable||(pr.strength||2)===(s.strength||2))&&!!pr.stable===!!s.stable&&(pr.balance||0)===(s.balance||0)&&pr.vol===s.vol&&pr.mode===s.mode&&String(pr.eq)===String(s.eq)
 $('#save').classList.toggle('matched',!!same)
 $('#save').title=tr('Профили сайта','Site profiles')
 $('#profile').hidden=!pr
 if(pr){
   const apply=$('#profile button')||button('',()=>{})
   apply.onclick=()=>change(profileOf(pr))
   apply.classList.toggle('matched',!!same)
   apply.textContent=Math.min(pr.vol,maxHere())+'%'
   apply.title=tr('Применить профиль сайта','Apply site profile')+' '+(base.last||'')
   apply.setAttribute('aria-label',apply.title+' '+apply.textContent)
   apply.prepend((same?'✓ ':'')+(base.last||tr('Профиль','Profile')).slice(0,9)+' · ')
   if(!apply.isConnected)$('#profile').replaceChildren(apply)
 }
 const reset=$('#reset')
 reset.disabled=!connected&&!restore
 reset.classList.toggle('undo',!!restore)
 reset.title=restore?tr('Отменить сброс','Undo reset'):tr('Исходный звук и отключение обработки','Reset and disconnect')
 reset.innerHTML=restore?tr('Вернуть','Undo'):svg('reset')
}
function iconNode(k){
 const tmp=document.createElement('div')
 tmp.innerHTML=svg(k)
 return tmp.firstChild
}
let restore=null,undoTimer
// Keep a single outstanding audio update and the latest desired full state.
// A stop remains ordered after any active drag.
let sending=false
const changes=[]
async function flushChanges(){
 if(sending)return
 sending=true
 while(changes.length){
   const task=changes.shift()
   try{task.resolve(await rpc(task.op,task.value))}catch(e){task.reject(e)}
 }
 sending=false
}
function pushChange(op,value){
 return new Promise((resolve,reject)=>{
   const last=changes.at(-1)
   if(last&&op==='set'&&last.op==='set'){changes.pop();last.resolve(null)}
   changes.push({op,value,resolve,reject});flushChanges()
 })
}
async function change(patch,stop=false){
 const n=++revision
 $('#error').hidden=true
 if(stop)past.length=0
 if(!stop){clearTimeout(undoTimer);restore=null}
 const last=s.vol>0?s.vol:(s.lastPositive||100)
 const original=s
 if(!stop)remember(patch)
 if(patch.mode==='night'&&!patch.fx)patch={...patch,fx:[...(s.fx||initial().fx).slice(0,4),100]}
 if(s.mode==='night'&&patch.mode&&patch.mode!=='night'&&!patch.fx)patch={...patch,fx:[...(s.fx||initial().fx).slice(0,4),0]}
 s={...s,...patch}
 if(['dialog','space','fx','amount','kind','speed','mono','stable','strength','balance','eq','mode'].some(k=>k in patch)&&!('bypass'in patch))s.bypass=false
 s.lastPositive=patch.vol>0?patch.vol:(patch.lastPositive||last)
 s.vol=clamp(s.vol,maxHere())
 draw()
 try{
   const accepted=await pushChange(stop?'stop':'set',s)
   if(n===revision&&accepted?.vol!=null)s=accepted
   if(n===revision){connected=!stop;draw();if(stop){
     restore=original
     clearTimeout(undoTimer)
     undoTimer=setTimeout(()=>{restore=null;draw()},7000)
     draw();wave()
   }monitor()}
 }catch(e){
   const all=await rpc('list').catch(()=>({}))
   if(n===revision){s=all[tab.id]||initial();connected=!!all[tab.id];draw();warn(e)}
 }
}
const volume=v=>change({vol:v,mute:false})
function ticks(){
 $('.ticks').replaceChildren(...marks().map(v=>{
   const b=button(v+'%',()=>volume(v))
   b.style.left=position(v)/10+'%'
   return b
 }))
}
function controls(){
 setupPro()
 $('#desk').onclick=async()=>{
   const url=chrome.runtime.getURL('desk.html')
   const existing=(await chrome.tabs.query({})).find(t=>t.url===url&&t.incognito===tab.incognito)
   if(existing){
     await chrome.tabs.update(existing.id,{active:true})
     await chrome.windows.update(existing.windowId,{focused:true})
   }else {
     const {deskBounds}=await chrome.storage.local.get('deskBounds')
     const opts={url,type:'popup',width:428,height:550,incognito:!!tab.incognito}
     try{await chrome.windows.create({...opts,...deskBounds})}catch{await chrome.windows.create(opts)}
   }
   window.close()
 }
 $('#mono').title=tr('Оба канала в каждом наушнике','Both channels in each ear')
 $('#mono').onclick=()=>change({mono:!s.mono})
 $('#clock').title=tr('Отменить таймер сна','Cancel sleep timer')
 $('#clock').onclick=()=>change({until:0})
 const sleep=$('#sleep')
 sleep.add(new Option(tr('Выкл.','Off'),'0'))
 for(const min of [5,15,30,45,60,90,120])sleep.add(new Option(min+tr(' мин',' min'),min))
 const running=new Option(tr('Активен','Running'),'running')
 running.hidden=true;sleep.add(running)
 sleep.onchange=()=>change({until:+sleep.value?Date.now()+60000*Number(sleep.value):0})
 sleep.title=tr('Последние 10 секунд звук плавно затихает','Fades out over the last 10 seconds')
 $$('[data-icon]').forEach(b=>b.innerHTML=svg(b.dataset.icon))
 $('#compare').onclick=()=>change({bypass:!s.bypass})
 $('#stable').prepend(iconNode('levels'))
 $('#game').prepend(iconNode('gamepad'))
 let dragStart
 $('#vol').onpointerdown=()=>{dragStart=s.vol||s.lastPositive}
 $('#vol').oninput=e=>{
   const v=fromPosition(+e.target.value)
   if(!v&&dragStart)change({vol:0,mute:false,lastPositive:dragStart})
   else volume(v)
 }
 $('#vol').onpointerup=$('#vol').onpointercancel=()=>{dragStart=null}
 $('canvas').title=tr('Двойной клик — 100%. Shift + колесо — шаг 1%.','Double-click for 100%. Shift + wheel for 1% steps.')
 $('canvas').ondblclick=()=>volume(100)
 $('#num').oninput=e=>{e.target.style.width=(Math.max(1,e.target.value.length)+.18)+'ch'}
 $('#num').onfocus=e=>e.target.select()
 $('#num').onchange=e=>/^\d+$/.test(e.target.value)?volume(+e.target.value):draw()
 $('#num').onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){draw();e.target.blur()}}
 bindStep($('#minus'),-1)
 bindStep($('#plus'),1)
 $('.hero').onwheel=e=>{e.preventDefault();volume(s.vol-Math.sign(e.deltaY||e.deltaX)*(e.shiftKey?1:(siteView.step||prefs.step)))}
 $('#mute').onclick=()=>s.mixerMuted?mixAction('mixOne',{id:tab.id}):s.vol?change({mute:!s.mute}):volume(s.lastPositive||100)
 $('#reset').onclick=()=>restore?change(restore):connected&&change(initial(),true)
 $('#clear').onclick=()=>change({mode:'flat',eq:presets.flat,amount:100})
 $('#save').disabled=!site
 $('#save').onclick=()=>openManager(true)
 for(const b of $$('nav button'))b.onclick=()=>{
   if(b.dataset.tab!=='mix')$('#invite').hidden=true
   $$('nav button').forEach(x=>x.classList.toggle('selected',x===b))
   $$('article').forEach(x=>x.hidden=x.id!==b.dataset.tab)
 }
 Object.entries(presets).forEach(([mode,eq],i)=>{
   const b=button(tr(['Ровно','Бас','Голос','Ночь'][i],['Flat','Bass','Voice','Night'][i]),()=>change({mode,eq,amount:100}))
   b.dataset.mode=mode
   $('#modes').append(b)
 })
 ;['31','62','125','250','500','1k','2k','4k','8k','16k'].forEach((hz,i)=>{
   const label=document.createElement('label')
   label.innerHTML='<output></output><input type="range" min="-12" max="12" aria-label="'+hz+' Hz">'+hz
   const input=label.querySelector('input')
   function adjust(n){
     const eq=[...s.eq];eq[i]=Math.max(-12,Math.min(12,n))
     change({eq,mode:s.mode==='night'?'night':'custom'})
   }
   input.oninput=()=>adjust(+input.value)
   input.ondblclick=()=>adjust(0)
   input.onwheel=e=>{e.preventDefault();adjust(s.eq[i]-Math.sign(e.deltaY))}
   $('#bands').append(label)
 })
 ticks()
}
function saved(){
 const list=$('#profiles')
 list.replaceChildren()
 for(const [name,pr] of Object.entries(profiles)){
   const row=document.createElement('div'),title=document.createElement('span')
   title.textContent=brand(name)+' · '+pr.vol+'%'
   row.className='saved'
   row.append(title,button(tr('Удалить','Remove'),async()=>{
     if(!confirm(tr('Удалить все профили сайта?','Delete all profiles for this site?')))return;delete profiles[name];await chrome.storage.local.set({profiles});saved();draw()
   }))
   list.append(row)
 }
 if(!list.children.length)list.textContent=tr('Нет сохранённых профилей','No saved profiles')
}
let tabRevision=0,activityTimer,refreshTimer,tabSignature=''
const heardAt=new Map()
function listVisible(){
 return !document.hidden&&!prefs.compact&&!$('main').hidden&&!$('#mix').hidden
}
function refreshTabs(){
 ++tabRevision
 clearTimeout(refreshTimer)
 clearTimeout(activityTimer)
 if(listVisible())refreshTimer=setTimeout(()=>tabs().catch(()=>{}),45)
}
async function mixAction(op,patch={}){
 try{
   const status=await rpc(op,patch)
   const all=await rpc('list')
   if(all[tab.id]){s=all[tab.id];draw()}
   if(status.failures)warn(Error('Не все вкладки доступны. Повтори действие.'))
   tabSignature=''
   refreshTabs()
 }catch(e){warn(e)}
}
async function tabs(){
 const revision=++tabRevision
 const [list,active]=await Promise.all([chrome.tabs.query({}),rpc('list').catch(()=>({}))])
 const status=await rpc('mixStatus').catch(()=>({}))
 const candidates=list.filter(t=>t.id!==tab.id&&t.incognito===tab.incognito&&(!t.mutedInfo?.muted||(active[t.id]&&t.mutedInfo.reason==='capture'))&&!active[t.id]?.mixerMuted&&!active[t.id]?.mute&&active[t.id]?.vol!==0)
 const watch=candidates.some(t=>active[t.id])
 async function sample(){
   if(!listVisible()||revision!==tabRevision)return
   const signal=watch?await chrome.runtime.sendMessage({to:'audio',op:'activity',id:tab.id}).catch(()=>null):null
   if(!listVisible()||revision!==tabRevision)return
   const now=performance.now()
   const playing=candidates.filter(t=>{
     if(!active[t.id]||typeof signal?.[t.id]!=='boolean')return !!t.audible
     if(signal[t.id])heardAt.set(t.id,now)
     return now-(heardAt.get(t.id)??-Infinity)<800
   })
   const signature=JSON.stringify(status)+JSON.stringify(playing.map(t=>[t.id,t.title,t.url,t.windowId,active[t.id]?.vol,active[t.id]?.game,active[t.id]?.duck]))
   if(signature!==tabSignature){
     tabSignature=signature
     renderTabs(playing,active,status)
   }
   if(watch)activityTimer=setTimeout(sample,prefs.eco?480:240)
 }
 await sample()
}
function renderTabs(playing,active,status){
 const rows=playing.map(t=>{
   const b=button('',async()=>{
     await chrome.tabs.update(t.id,{active:true})
     await chrome.windows.update(t.windowId,{focused:true})
     window.close()
   })
   b.className='channel'
   b.innerHTML='<span class="mark"></span><span class="name"></span><small>↗︎</small>'
   b.title=t.title
   icon(b.children[0],t)
   const title=document.createElement('span'),domain=document.createElement('small')
   title.textContent=/^https?:/i.test(t.title)?brand(host(t.url)):t.title
   domain.textContent=brand(host(t.url))
   b.children[1].replaceChildren(title,domain)
   if(active[t.id])b.children[2].textContent=active[t.id].mute?'OFF':(active[t.id].game?Math.round(active[t.id].vol*(active[t.id].duck??35)/100):active[t.id].vol)+'%'
   else b.children[2].textContent=''
   b.children[2].append(iconNode('arrow'))
   const row=document.createElement('div')
   row.className='mixRow'
   const mute=button('',()=>mixAction('mixMute',{id:t.id}))
   mute.title=tr('Заглушить','Mute')+' · '+t.title
   mute.setAttribute('aria-label',mute.title)
   mute.innerHTML=svg('silent')
   row.append(b,mute)
   if(active[t.id]){
     const slider=document.createElement('input')
     slider.type='range';slider.min=1;slider.max=Math.min(prefs.max,personal.sites[host(t.url)]?.cap||600)
     slider.setAttribute('aria-label',tr('Громкость','Volume')+' · '+t.title)
     fill(slider,active[t.id].vol)
     let busy=false,wanted
     async function push(){
       if(busy)return
       busy=true
       try{
         while(wanted!==undefined){
           const vol=wanted;wanted=undefined
           const result=await chrome.runtime.sendMessage({to:'worker',op:'remoteVolume',id:t.id,patch:{vol}})
           if(result?.error)throw Error(result.error)
         }
       }catch(e){warn(e);refreshTabs()}finally{busy=false}
     }
     slider.oninput=()=>{
       wanted=+slider.value;fill(slider,wanted)
       b.children[2].textContent=(active[t.id].game?Math.round(wanted*prefs.duck/100):wanted)+'%'
       push()
     }
     row.append(slider)
   }
   return row
 })
 const tools=document.createElement('div')
 tools.className='mixTools'
 if(status.solo)tools.append(button(tr('Вернуть звук','Restore')+' · '+status.solo,()=>mixAction('mixRestoreSolo')))
 else if(rows.length)tools.append(button(tr('Только эта вкладка','Only this tab'),()=>mixAction('mixSolo',{ids:playing.map(t=>t.id)})))
 if(status.manual)tools.append(button(tr('Включить','Unmute')+' · '+status.manual,()=>mixAction('mixRestore')))
 if(!rows.length&&!tools.children.length){
   const p=document.createElement('p')
   p.textContent=tr('Других вкладок со звуком нет','No other tabs playing audio')
   rows.push(p)
 }
 $('#tabs').replaceChildren(tools,...rows)
}
const system=matchMedia('(prefers-color-scheme: light)')
function renderStars(){
 const row=$('#favorites')
 row.replaceChildren()
 for(const key of personal.stars){
   const eq=presets[key]||extraEQ[key]
   const patch=key.startsWith('@')?toneOf(library[key.slice(1)]):eq&&{mode:key,eq}
   if(!patch)continue
   const b=button('★ '+titleOf(key,prefs.lang),()=>change({amount:100,...patch}))
   b.title=titleOf(key,prefs.lang)
   row.append(b)
 }
}
function theme(){
 document.documentElement.style.setProperty('--width',(prefs.width||480)+'px')
 document.documentElement.dataset.skin=prefs.theme
 document.documentElement.classList.toggle('light',['light','arctic','frost','pearl'].includes(prefs.theme)||(prefs.theme==='auto'&&system.matches))
 document.documentElement.classList.toggle('mini',!!prefs.compact&&!$('main').hidden)
 document.documentElement.dataset.accent=prefs.accent
 const custom=prefs.accent==='custom'&&personal.color
 const bright=document.documentElement.classList.contains('light')
 const palette={purple:['#ccacff','#693abb'],mint:['#76e6c1','#006855'],silver:['#d7e1ef','#405473']}
 document.documentElement.style.setProperty('--accent',custom?legible(custom,bright):palette[prefs.accent]?.[+bright]||'')
 $('#accent').querySelector('[value=custom]').hidden=!personal.color
 document.documentElement.classList.toggle('eco',prefs.eco)
 $('#appearance').value=prefs.theme
 wave()
}
function settings(){
 theme();system.onchange=theme
 $('#settings').onclick=()=>{
   $('main').hidden=!$('main').hidden
   $('aside').hidden=!$('main').hidden
   $('#settings').classList.toggle('selected',$('main').hidden);theme()
 }
 $('#theme').onclick=()=>{
   $('#appearance').value=document.documentElement.classList.contains('light')?'dark':'light'
   $('#appearance').onchange()
 }
 for(const el of $$('aside select:not(#siteSettings select)')){
   const key=el.id==='appearance'?'theme':el.id
   el.value=String(prefs[key])
   el.onchange=async()=>{
     prefs[key]=['step','max','duck','fade'].includes(key)?+el.value:['eco','smart'].includes(key)?el.value==='true':el.value
     theme()
     s.vol=clamp(s.vol,maxHere())
     ticks();draw()
     try{
       await rpc('prefs',prefs)
       if(key==='lang')location.reload()
     }catch(e){warn(e)}
   }
 }
 saved()
}
async function init(){
 const data=await chrome.storage.local.get(['prefs','profiles','library','personal','seen30'])
 prefs={...defaults,...data.prefs};profiles=Object.assign(Object.create(null),data.profiles)
 library=Object.assign(Object.create(null),data.library)
 if(data.prefs?.wave===false&&!data.prefs.visual)prefs.visual='off'
 ;[tab]=await chrome.tabs.query({active:true,currentWindow:true})
 site=host(tab.url)
 personal={...personalDefaults,...data.personal}
 siteView=personal.sites[site]||{}
 const dismissWizard=()=>{$('#invite').hidden=true;return chrome.storage.local.set({seen30:true})}
 $('#getStarted').textContent=tr('Настроить звук под себя →','Find your sound →')
 $('#setupSound').textContent=tr('Мастер звука · Ввести код ↗','Sound setup · Enter code ↗')
 $('#skipWizard').title=tr('Пропустить','Skip')
 $('#skipWizard').onclick=dismissWizard
 $('#getStarted').onclick=$('#setupSound').onclick=async()=>{
   await dismissWizard()
   await chrome.tabs.create({url:chrome.runtime.getURL('wizard.html')})
 }
 $('#invite').hidden=!!data.seen30||!!prefs.compact
 $('#personalize').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('customize.html')+'?site='+encodeURIComponent(site)})

 $('#site').textContent=site?brand(site):tab.title
 icon($('#brand'),tab)
 $('#site').title=tab.title
 const all=await rpc('list')
 connected=!!all[tab.id];s=all[tab.id]||initial()
 document.addEventListener("visibilitychange",wave)
 translate();setup13();controls();soundPanel();settings();draw()
 const noMix=personal.hidden.includes('mix')
 $('[data-tab=mix]').hidden=noMix
 const start=siteView.panel||'mix'
 const panel=noMix&&start==='mix'?'eq':start
 $('[data-tab='+panel+']').click()
 renderStars()
 const parts={visual:$('canvas'),volume:$('#scale43'),modes:$('.modes13')}
 for(const k of personal.order||Object.keys(parts))$('.hero').append(parts[k])
 for(const key of personal.stars){
   const p=key.startsWith('@')?toneOf(library[key.slice(1)]):{mode:key,eq:presets[key]||extraEQ[key]}
   if(!p?.eq)continue
   const b=button(titleOf(key,prefs.lang),()=>change({amount:100,...p}))
   b.dataset.mode=key;b.title=b.textContent;$('#quick43').append(b)
 }
 tabs()
 await setupRecall()
 chrome.tabs.onUpdated.addListener((id,info)=>{if(id!==tab.id&&['audible','title','mutedInfo','url'].some(k=>k in info))refreshTabs()})
 chrome.tabs.onRemoved.addListener(id=>{heardAt.delete(id);refreshTabs()})
 document.addEventListener('visibilitychange',refreshTabs)
 for(const b of $$('nav button,#settings,#mini'))b.addEventListener('click',()=>setTimeout(refreshTabs,0))
}
let activeReduction=0
function showBackground(amount){
 if(!amount&&!activeReduction)return
 activeReduction=amount
 render13()
 if(amount&&s.background&&!s.mute&&!s.mixerMuted){
   $('#actual').hidden=false
   $('#actual').textContent='↓ '+Math.round(s.vol*amount/100*(s.game?prefs.duck/100:1))+'%'
 }
 $('#actual').classList.toggle('reduced',!!amount)
}
async function setupRecall(){
 const enabled=!!site&&!tab.incognito&&/^https?:/.test(tab.url)
 const key='pulse35:'+site,mode=$('#recall'),bg=$('#backgroundMix')
 $('#ruleSite').textContent=enabled?brand(site):tr('Только для обычных сайтов','Regular websites only')
 mode.disabled=bg.disabled=!enabled
 if(!enabled)return
 const rule=(await chrome.storage.local.get([key]))[key]||{}
 const base=profiles[site],profile=base?.variants?.[base.last]||base
 mode.value=rule.mode||'tab'
 bg.value=rule.background?rule.background+'%':'0'
 function help(){
   $('#ruleHelp').textContent=mode.value==='profile'?
     (profile?tr('Применится сохранённый профиль.','Your saved profile will be applied.'):tr('Сначала сохрани профиль кнопкой закладки.','Save a profile with the bookmark first.')):
     mode.value==='last'?tr('В новой вкладке открой Pulse один раз, чтобы вернуть уровень.','Open Pulse once on a new tab to restore volume.'):
     tr('После закрытия вкладки уровень сбрасывается.','Closing this tab resets its volume.')
   $('#mixHelp').textContent=tr('Пока звучит другая вкладка, оставлять выбранную долю громкости. В новой вкладке сначала открой Pulse.','Keep this fraction of volume while another tab plays. Open Pulse first on each new tab.')
 }
 help()
 mode.onchange=bg.onchange=async e=>{
   const background=parseInt(bg.value)||0
   mode.disabled=bg.disabled=true
   try{
     const next={mode:mode.value,background}
     if(next.mode==='last')next.volume=s.vol
     if(next.mode==='tab'&&!background)await chrome.storage.local.remove(key)
     else await chrome.storage.local.set({[key]:next})
     help()
     const patch=e.target===mode&&next.mode==='profile'&&profile?profileOf(profile):{}
     if(background||s.background||patch.eq)await change({...patch,site,background})
   }catch(err){warn(err)}finally{mode.disabled=bg.disabled=false}
 }
 if(connected||revision)return
 const patch=mode.value==='last'&&Number.isInteger(rule.volume)?{vol:rule.volume}:
   mode.value==='profile'&&profile?profileOf(profile):{}
 const background=parseInt(bg.value)||0
 if(background||patch.eq||patch.vol!=null&&patch.vol!==100)await change({...patch,site,background})
}
init().then(pickers).catch(warn)
