// Editor and local profile library. Names are displayed only through textContent.
const goodName=n=>typeof n==='string'&&!!n.trim()&&n.length<=26&&!/[\x00-\x1f]/.test(n)&&!['__proto__','prototype','constructor'].includes(n)
function toneOf(v){
 const {dialog,space,fx,amount,kind,speed,mono,strength,stable,balance,mode,eq}={...initial(),...v}
 return {dialog,space,fx:[...fx],amount,kind,speed,mono,strength,stable,balance,mode,eq:[...eq]}
}
const profileOf=v=>({...toneOf(v),vol:v.vol})
const past=[]
let previousKey='',previousTime=0,undoing=false,point=-1
function remember(patch){
 if(undoing||'until' in patch)return
 const key=Object.keys(patch).join(),now=performance.now()
 if(previousKey!==key||now-previousTime>420||!('dialog'in patch||'space'in patch||'fx'in patch||'eq'in patch||'vol'in patch||'balance'in patch||'amount'in patch)||'mode'in patch&&patch.mode!=='custom'){
   past.push({...profileOf(s),mute:s.mute,game:s.game,bypass:s.bypass})
   if(past.length>20)past.shift()
 }
 previousTime=now;previousKey=key
}
const freqs=['31','62','125','250','500','1k','2k','4k','8k','16k']
function drawPro(){
 drawFX()
 $('#history').hidden=!past.length
 $('#kind').value=s.kind||'auto';$('#speed').value=s.speed||'normal'
 if(!s.stable||s.bypass){$("#correction").textContent="—";$("#correction").style.setProperty("--gain","0%")}
 fill($('#amount'),s.amount??100)
 $('#amtLabel').textContent=(s.amount??100)+'%'
 const points=s.eq.map((v,i)=>[17+i*34,54-3.25*v])
 const line='M'+points.map(p=>p.join(',')).join(' L')
 $('#line25').setAttribute('d',line)
 $('#area25').setAttribute('d',line+' V97 H17 Z')
 $$('#curve circle').forEach((c,i)=>{
   c.setAttribute('cy',points[i][1]);c.setAttribute('aria-valuenow',s.eq[i])
   c.previousSibling.textContent=(s.eq[i]>0?'+':'')+s.eq[i]
 })
}
function setupPro(){
 setupFX()
 $('#busInfo').onclick=()=>$('#desk').click()
 $('#history').title=tr('Отменить изменение','Undo change')
 $('#history').onclick=async()=>{
   if(!past.length)return
   undoing=true;previousKey=''
   try{await change(past.pop())}finally{undoing=false}
 }
 for(const [id,values,labels,title] of [
   ['kind',['auto','music','speech'],tr(['Умный','Музыка','Речь'],['Smart','Music','Speech']),tr('Стабилизация','Stabilization')],
   ['speed',['slow','normal','fast'],tr(['Плавно','Обычно','Быстро'],['Slow','Normal','Fast']),tr('Скорость реакции','Response speed')]
 ]){
   const el=$('#'+id)
   values.forEach((v,i)=>el.add(new Option(labels[i],v)))
   el.title=title;el.setAttribute('aria-label',title)
   el.onchange=()=>change({[id]:el.value,stable:true})
 }
 $('#correction').title=tr('Поправка стабилизации','Level adjustment')
 $('#amount').title=tr('Сила эквалайзера','EQ intensity')
 $('#amount').setAttribute('aria-label',$('#amount').title)
 $('#amount').oninput=e=>change({amount:+e.target.value})
 $('#viewEQ').textContent=tr('Полосы','Bands')
 $('#viewEQ').onclick=()=>{
   const bands=$('#bands')
   bands.hidden=!bands.hidden
   $('#curve').toggleAttribute('hidden',!bands.hidden)
   $('#viewEQ').textContent=bands.hidden?tr('Полосы','Bands'):tr('Кривая','Curve')
 }
 $('#exchange').textContent=tr('Пресеты','Presets')
 $('#exchange').onclick=()=>openManager(false)
 $('#dismiss').onclick=()=>$('#manager').close()
 const curve=$('#curve')
 curve.innerHTML='<defs><linearGradient id="eqShade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="M8 54 H332" stroke="var(--line)" stroke-dasharray="3 3"/><path id="area25" fill="url(#eqShade)"/><path id="line25" fill="none" stroke="currentColor" stroke-width="2"/>'
 function adjust(i,n){
   const eq=[...s.eq];eq[i]=Math.max(-12,Math.min(12,Math.round(n)))
   if(eq[i]!==s.eq[i])change({eq,mode:'custom'})
 }
 freqs.forEach((hz,i)=>{
   const x=17+i*34
   curve.insertAdjacentHTML('beforeend','<text x="'+x+'" y="10"></text><circle cx="'+x+'" r="5" role="slider" aria-label="'+hz+' Hz" tabindex="0" aria-valuemin="-12" aria-valuemax="12"/><text x="'+x+'" y="112">'+hz+'</text>')
   const c=curve.lastChild.previousSibling
   c.onkeydown=e=>{
     if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return
     e.preventDefault();adjust(i,e.key==='Home'?0:s.eq[i]+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1))
   }
 })
 function coord(e){
   return new DOMPoint(e.clientX,e.clientY).matrixTransform(curve.getScreenCTM().inverse())
 }
 const idx=e=>Math.max(0,Math.min(9,Math.floor(coord(e).x/34)))
 curve.onpointerdown=e=>{e.preventDefault();point=idx(e);curve.setPointerCapture(e.pointerId);curve.onpointermove(e)}
 curve.onpointermove=e=>{if(point>=0)adjust(point,(54-coord(e).y)/3.25)}
 curve.onlostpointercapture=curve.onpointercancel=()=>{point=-1}
 curve.ondblclick=e=>adjust(idx(e),0)
 curve.onwheel=e=>{e.preventDefault();const i=idx(e);adjust(i,s.eq[i]-Math.sign(e.deltaY))}
 $('#presetFile').onchange=async e=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   try{
     if(f.size>32000)throw Error()
     const raw=JSON.parse(await f.text())
     if(raw.app!=='Pulse preset'||raw.schema!==1||!goodName(raw.name))throw Error()
     const checked=validateSnapshot({app:'Pulse',schema:1,prefs:{},personal:personalDefaults,profiles:{},library:{[raw.name]:raw.tone}})
     await saveItem(false,raw.name,checked.library[raw.name])
   }catch{$('#feedback').textContent=tr('Не удалось импортировать пресет Pulse.','Unable to import Pulse preset.')}
 }
}
async function persist(isSite){
 if(isSite)await chrome.storage.local.set({profiles})
 else{await chrome.storage.local.set({library});renderPicker();renderStars()}
 saved();draw()
}
async function saveItem(isSite,name,value){
 if(!goodName(name)){$('#feedback').textContent=tr('Введи название','Enter a name');return}
 const items=isSite?profiles[site]?.variants:library
 if(items&&Object.hasOwn(items,name)&&!confirm(tr('Заменить «','Replace “')+name+'”?'))return
 if(isSite){
   const base=profiles[site]??profileOf(s)
   profiles[site]={...base,variants:{...base.variants,[name]:value},last:name}
 }else library[name]=value
 await persist(isSite)
 openManager(isSite)
 $('#feedback').textContent=tr('Сохранено','Saved')
}
function openManager(isSite){
 share49(isSite)
 const modal=$('#manager'),rows=$('#entries'),input=$('#entryName')
 $('#managerTitle').textContent=isSite?brand(site):tr('Мои пресеты','My presets')
 $('#feedback').textContent='';input.value=''
 input.placeholder=tr('Название','Name')
 $('#record').textContent=tr('Сохранить','Save')
 $('#record').onclick=()=>saveItem(isSite,input.value.trim(),isSite?profileOf(s):toneOf(s))
 $('#primary').hidden=!isSite
 $('#primary').textContent=tr('Сохранить как основной','Save as default')
 $('#primary').onclick=async()=>{
   profiles[site]={...profileOf(s),variants:profiles[site]?.variants||{},last:''}
   await persist(true);modal.close()
 }
 $('#sendPreset').hidden=$('#readPreset').hidden=isSite
 $('#sendPreset').textContent=tr('Экспорт текущего','Export current')
 $('#sendPreset').onclick=()=>{
   const name=input.value.trim()||(s.mode==='custom'?tr('Мой звук','My sound'):titleOf(s.mode,prefs.lang))
   if(!goodName(name))return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'Pulse preset',schema:1,name,tone:toneOf(s)})],{type:'application/json'}))
   a.download='Pulse-preset.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 $('#readPreset').textContent=tr('Импорт','Import')
 $('#readPreset').onclick=()=>$('#presetFile').click()
 rows.replaceChildren()
 const base=profiles[site]
 if(!isSite){
   for(const k of ['electronic','hiphop','chill','studio','acoustic','soft','detail']){
     const b=button(titleOf(k,prefs.lang),()=>{modal.close();change({eq:extraEQ[k],mode:k,amount:100})})
     rows.append(b)
   }
 }
 const entries=Object.entries(isSite?base?.variants||{}:library)
 if(isSite&&base)entries.unshift(['',base])
 for(const [key,v] of entries){
   const row=document.createElement('div');row.className='row'
   const label=key||tr('Основной','Default')
   const apply=button(label+(isSite?' · '+Math.min(maxHere(),v.vol)+'%':''),async()=>{
     modal.close()
     await change(isSite?profileOf(v):toneOf(v))
     if(isSite&&connected){base.last=key;await persist(true)}
   })
   if(isSite&&(base.last||'')===key)apply.classList.add('selected')
   row.append(apply)
   if(key)row.append(button(tr('Удалить','Delete'),async()=>{
     if(!confirm(tr('Удалить ','Delete ')+label+'?'))return
     if(isSite){delete base.variants[key];if(base.last===key)base.last=''}
     else{delete library[key];personal.stars=personal.stars.filter(x=>x!=='@'+key);await chrome.storage.local.set({personal})}
     await persist(isSite);openManager(isSite)
   }))
   rows.append(row)
 }
 if(!modal.open)modal.showModal()
}

// Stable field order. Only sound parameters are shared, never site or volume.
const modes49='flat bass voice night custom electronic hiphop chill studio music movie games podcast acoustic soft detail'.split(' ')
function presetCode49(v){
 const t=toneOf(v)
 const bytes=[...t.eq.map(x=>x+12),...t.fx,t.dialog,t.space,t.amount,t.balance+100,t.strength,
   +t.mono,+t.stable,['auto','music','speech'].indexOf(t.kind),['normal','slow','fast'].indexOf(t.speed),modes49.indexOf(t.mode)]
 return 'P49-'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function readCode49(text){
 if(!/^P49-[A-Za-z0-9_-]{34}$/.test(text))throw Error()
 const v=Array.from(atob(text.slice(4).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const raw={eq:v.slice(0,10).map(x=>x-12),fx:v.slice(10,15),dialog:v[15],space:v[16],amount:v[17],balance:v[18]-100,
   strength:v[19],mono:!!v[20],stable:!!v[21],kind:['auto','music','speech'][v[22]],speed:['normal','slow','fast'][v[23]],mode:modes49[v[24]]}
 const tone=validateSnapshot({app:'Pulse',schema:1,prefs:{},personal:personalDefaults,profiles:{},library:{shared:raw}}).library.shared
 if(presetCode49(tone)!==text)throw Error()
 return tone
}
function share49(isSite){
 const box=$('#share49'),field=$('#code49'),copy=$('#copy49'),apply=$('#apply49'),msg=$('#feedback')
 box.hidden=isSite
 if(isSite)return
 field.value=''
 field.placeholder=tr('Вставь код P49-…','Paste a P49-… code')
 field.setAttribute('aria-label',field.placeholder)
 copy.textContent=tr('Копировать мой код','Copy my code')
 apply.textContent=tr('Применить код','Apply code')
 copy.onclick=async()=>{
   field.value=presetCode49(s)
   try{
     await navigator.clipboard.writeText(field.value)
     msg.textContent=tr('Скопировано без громкости и адреса сайта','Copied without volume or site address')
   }catch{field.select();msg.textContent=tr('Скопируй выделенный код','Copy the selected code')}
 }
 apply.onclick=()=>{
   try{
     const tone=readCode49(field.value.trim())
     $('#manager').close()
     change(tone)
   }catch{msg.textContent=tr('Проверь код Pulse 4.9','Check the Pulse 4.9 code')}
 }
}
