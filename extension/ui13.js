Object.assign(moreEN,{'Компактный режим':'Compact mode','Игровой режим':'Game mode','Мягкая':'Gentle','Средняя':'Medium','Сильная':'Strong','Управление':'Controls','Умная шкала':'Smart slider','Плавное выключение':'Mute fade','В игре оставить':'Game volume','Игровой режим приглушает эту вкладку. Указан процент от выбранной громкости.':'Game mode lowers this tab to a fraction of its selected volume.','Перезапустить Pulse':'Reload Pulse'})
const maxHere=()=>Math.min(prefs.max,siteView.cap||600)
const pivot=()=>prefs.smart?Math.max(.5,100/maxHere()):100/maxHere()
const position=v=>Math.round(1000*(v<=100?v*pivot()/100:pivot()+(v-100)*(1-pivot())/(maxHere()-100)))
const fromPosition=x=>Math.round(maxHere()===100?x/10:x<=1000*pivot()?x/(10*pivot()):100+(x/1000-pivot())*(maxHere()-100)/(1-pivot()))
function marks(){
 if(maxHere()===100)return [0,25,50,75,100]
 if(maxHere()>300)return prefs.smart?[0,50,100,Math.round((maxHere()+100)/2),maxHere()]:[0,maxHere()/4,maxHere()/2,maxHere()*3/4,maxHere()]
 if(maxHere()===300&&prefs.smart)return [0,50,100,200,300]
 return [0,50,100,150,200,250,300].filter(n=>n<=maxHere())
}
function render13(){
 $('#vol').setAttribute('aria-valuetext',s.vol+'%')
 $('#game').setAttribute('aria-pressed',!!s.game)
 $('#actual').hidden=!s.game&&!s.mute&&!s.mixerMuted
 $('#actual').textContent=s.mute||s.mixerMuted?'OFF':'↓ '+Math.round(s.vol*prefs.duck/100)+'%'
 $$('#strength button').forEach((b,i)=>b.classList.toggle('selected',s.stable&&i+1===s.strength))
 $('#mini').classList.toggle('selected',prefs.compact)
}
let monitorJob,held=0,monitorVersion=0
function monitor(){
 const version=++monitorVersion
 clearTimeout(monitorJob)
 const el=$('#peak')
 if(!connected||document.hidden||$('main').hidden){
   el.hidden=true;$('#busInfo').hidden=true;held=0;return
 }
 monitorJob=setTimeout(async()=>{
   const stats=await chrome.runtime.sendMessage({to:'audio',op:'stats',id:tab.id}).catch(()=>null)
   if(version!==monitorVersion)return
   const peak=stats?.peak||0
   showBackground(stats?.background||0)
   const db=s.stable&&!s.bypass&&Number.isFinite(stats?.db)?stats.db:null
   const correction=$('#correction')
   correction.textContent=db===null?'—':(db>0?'+':'')+db.toFixed(1)+' dB'
   correction.style.setProperty('--gain',Math.min(50,Math.abs(db)*4)+'%')
   correction.classList.toggle('cut',db<0)
   correction.title=tr('Текущая поправка стабилизации','Live gain compensation')
   $('#busInfo').hidden=!(stats?.master<100)
   $('#busInfo').textContent=tr('Микшер ','Mixer ')+(stats?.master??100)+'%'
   if(peak>=1)held=Date.now()+1100
   const hot=held>Date.now()
   el.hidden=!hot&&!(peak>=.9)
   el.textContent=hot?tr('Перегруз','Clip'):tr('Пик','Peak')
   el.classList.toggle('hot',hot)
   el.title=tr('Пик на выходе. Уменьши громкость или усиление эквалайзера.','High output peak. Reduce volume or EQ gain.')
   monitor()
 },prefs.eco?500:150)
}
function setup13(){
 $('#openChrome').onclick=()=>chrome.tabs.create({url:'chrome://extensions/'}).catch(()=>warn(Error('Открой chrome://extensions вручную')))

 $('#mini').onclick=async()=>{
   prefs.compact=!prefs.compact
   $('main').hidden=false;$('aside').hidden=true
   $('#settings').classList.remove('selected')
   theme();render13();monitor()
   await rpc('prefs',prefs).catch(warn)
 }
 $('#vol').onkeydown=e=>{
   if(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].includes(e.key)){
     e.preventDefault();volume(s.vol+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1))
   }
 }
 $('#game').onclick=()=>change({game:!s.game})
 $('#game').title=tr('Приглушить эту вкладку. Нажми ещё раз для возврата.','Lower this tab. Click again to restore.')
 $$('#strength button').forEach((b,i)=>{
   b.title=tr('Сила стабилизации','Stabilization strength')
   b.onclick=()=>change({stable:true,strength:i+1})
 })
 $('#settings').addEventListener('click',()=>queueMicrotask(()=>setTimeout(monitor,0)))
 for(const id of ['prefsAudio','prefsStyle','prefsSite'])$('#'+id).onclick=()=>{
   const audio=id==='prefsAudio'
   $('#styleSettings').hidden=id!=='prefsStyle';$('#audioSettings').hidden=!audio
   $('#siteSettings').hidden=id!=='prefsSite'
   $('#prefsSite').classList.toggle('selected',id==='prefsSite')
   $('#prefsAudio').classList.toggle('selected',audio);$('#prefsStyle').classList.toggle('selected',id==='prefsStyle')
 }
 $('#reload').onclick=()=>{
   if(confirm(tr('Перезапустить Pulse после замены файлов? Активная обработка звука отключится.','Reload Pulse after updating files? Active sound processing will stop.'))){rpc('mixAll').finally(()=>chrome.runtime.reload())}
 }
 document.addEventListener('visibilitychange',monitor)
 monitor()
}
