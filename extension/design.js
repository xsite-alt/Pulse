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
 $('#fxReset').onclick=()=>change({fx:initial().fx,mode:s.mode==='night'?'custom':s.mode})
}
function drawFX(){
 const fx=s.fx||initial().fx
 $$('#fxRows input').forEach((el,i)=>{
   const n=i===4&&s.mode==='night'&&!fx[i]?100:fx[i]
   fill(el,n);el.nextElementSibling.textContent=n+'%'
   el.disabled=i===2&&!!s.mono
 })
 $('#fxHelp').textContent=s.bypass?tr('Нажми «Чистый звук» для возврата','Tap Clean audio to restore'):s.mono?tr('Для ширины отключи моно','Disable mono to adjust width'):tr('Нажми Pulse для сравнения','Tap Pulse to compare')
 $('#fxReset').disabled=!fx.some(Boolean)&&s.mode!=='night'
 $('[data-tab=fx]').classList.toggle('lit',fx.some(Boolean)&&!s.bypass)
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
