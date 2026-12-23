const contours=[
 'M8 5a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0ZM5 10a7 7 0 0 0 14 0M12 17v5M9 22h6',
 'M4 11v2M8 6v12M12 3v18M16 7v10M20 10v4',
 'M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5',
 'M3 14l5-7 5 10 5-10 3 5',
 'M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11Z'
]
function setupFX(){
 const labels=tr(['Чёткость речи','Бас','Ширина стерео','Мягкие ВЧ','Ночной режим'],['Voice clarity','Bass','Stereo width','Soft highs','Night mode'])
 const tips=tr(['Подчёркивает согласные','Усиливает низкие частоты','Расширяет стереопанораму. Не действует в моно.','Смягчает резкие высокие частоты','Сжимает динамический диапазон'],['Brings out consonants','Boosts low frequencies','Widens stereo. No effect in mono.','Tames high frequencies','Compresses the dynamic range'])
 labels.forEach((name,i)=>{
   const row=document.createElement('label')
   icons['fx'+i]=contours[i]
   row.innerHTML=svg('fx'+i)+'<span></span><input type="range" min="0" max="100"><output></output>'
   row.querySelector('span').textContent=name
   row.title=tips[i]
   const el=row.querySelector('input')
   el.setAttribute('aria-label',name)
   el.oninput=()=>{
     const fx=[...(s.fx||initial().fx)]
     fx[i]=+el.value
     const patch={fx}
     if(i===4&&s.mode==='night'&&!fx[i])patch.mode='custom'
     change(patch)
   }
   el.ondblclick=()=>{el.value=0;el.oninput()}
   $('#fxRows').append(row)
 })
 setupCinema()
 $('#fxReset').onclick=()=>!$('#cinema').hidden?change({dialog:0,space:0}):change({fx:initial().fx,mode:s.mode==='night'?'custom':s.mode})
}
function drawFX(){
 const fx=s.fx||initial().fx
 $$('#fxRows input').forEach((el,i)=>{
   const n=i===4&&s.mode==='night'&&!fx[i]?100:fx[i]
   fill(el,n);el.nextElementSibling.textContent=n+'%'
   el.disabled=i===2&&!!s.mono
 })
 $('#fxHelp').textContent=s.bypass?tr('Нажми «Чистый звук» для возврата','Tap Clean audio to restore'):s.mono?tr('Для ширины отключи моно','Disable mono to adjust width'):tr('Сравни с чистым звуком','Compare with clean audio')
 $('#fxReset').disabled=!fx.some(Boolean)&&s.mode!=='night'
 $('[data-tab=fx]').classList.toggle('lit',(fx.some(Boolean)||!!s.dialog||!!s.space)&&!s.bypass)
 drawCinema()
}
let lastMove=0
function animateDigits(input,value){
 const now=performance.now()
 if(input.value&&+input.value!==value){
   if(!prefs.eco&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&now-lastMove>160&&document.activeElement!==input)
     input.animate([{transform:'translateY('+(+input.value<value?4:-4)+'px)',opacity:.68},{transform:'none',opacity:1}],{duration:165,easing:'ease-out'})
   lastMove=now
 }
}

// Preserve normal keyboard clicks. Pointer auto-repeat starts only after a hold.
function bindStep(el,dir){
 let timer,started,repeated=false
 const step=()=>{
   const v=clamp(s.vol+dir*(siteView.step||prefs.step),maxHere())
   if(v!==s.vol||s.mute)volume(v)
 }
 function end(){clearTimeout(timer)}
 function repeat(){
   repeated=true;step()
   timer=setTimeout(repeat,performance.now()-started>1350?65:130)
 }
 el.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   end();repeated=false;started=performance.now()
   el.setPointerCapture(e.pointerId)
   timer=setTimeout(repeat,380)
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=end
 el.onclick=e=>{if(!repeated||!e.detail)step();repeated=false}
 window.addEventListener('blur',end)
 document.addEventListener('visibilitychange',end)
}

function setupCinema(){
 const switcher=document.createElement('div'),box=document.createElement('div')
 switcher.id='switch46';box.id='cinema'
 const general=button(tr('Основные','General'),()=>select(false))
 const film=button(tr('Кино','Cinema'),()=>select(true))
 switcher.append(general,film)
 $('#fxRows').before(switcher)
 $('#fxRows').after(box)
 function select(on){
   box.hidden=!on;$('#fxRows').hidden=on
   general.setAttribute('aria-pressed',!on);film.setAttribute('aria-pressed',on)
   drawCinema()
 }
 const presets=document.createElement('div')
 presets.id='rooms'
 for(const [ru,en,dialog,space] of [['Речь','Speech',75,0],['Кинозал','Theater',45,55],['Погружение','Immersive',20,90]]){
   const b=button(tr(ru,en),()=>change({dialog,space,...(space?{mono:false}:{})}))
   b.dataset.dialog=dialog;b.dataset.space=space
   presets.append(b)
 }
 box.append(presets)
 for(const [key,ru,en,path] of [
   ['dialog','Диалоги','Dialogue','M5 4h14q2 0 2 2v9q0 2-2 2h-8l-5 4v-4H5q-2 0-2-2V6q0-2 2-2M8 10v2m4-5v7m4-5v3'],
   ['space','Пространство','Space','M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5q-2 0-2-2ZM21 13h-4v7h2q2 0 2-2Z']
 ]){
   const row=document.createElement('label')
   icons[key]=path
   row.innerHTML=svg(key)+'<span></span><input type="range" min="0" max="100"><output></output>'
   row.querySelector('span').textContent=tr(ru,en)
   const input=row.querySelector('input')
   input.id=key;input.setAttribute('aria-label',tr(ru,en))
   input.oninput=()=>change({[key]:+input.value})
   input.ondblclick=()=>change({[key]:0})
   box.append(row)
 }
 select(true)
}
function drawCinema(){
 const on=!$('#cinema').hidden
 for(const key of ['dialog','space']){
   const input=$('#'+key),value=s[key]||0
   fill(input,value);input.nextElementSibling.textContent=value+'%'
 }
 $('#space').disabled=!!s.mono
 $$('#rooms button').forEach(b=>b.setAttribute('aria-pressed',!s.bypass&&+b.dataset.dialog===s.dialog&&+b.dataset.space===s.space&&(!s.space||!s.mono)))
 if(on){
   $('#fxReset').disabled=!s.dialog&&!s.space
   $('#fxHelp').textContent=s.bypass?tr('«Чистый звук» вернёт эффекты','Tap Clean audio to restore effects'):s.mono?tr('Для пространства отключи моно','Turn off mono for spatial audio'):tr('Для наушников · Сравни с чистым звуком','Headphones · Compare with clean audio')
 }
}
