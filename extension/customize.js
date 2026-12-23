const $=id=>document.getElementById(id)
const keys=['prefs','profiles','library','personal']
let config,preview,lang,light,previous
const t=(ru,en)=>lang==='en'?en:ru
const note=msg=>$('status').textContent=msg
async function snapshot(){
 const d=await chrome.storage.local.get(keys)
 return {prefs:{...defaults,...d.prefs},personal:{...personalDefaults,...d.personal},profiles:d.profiles||{},library:d.library||{}}
}
function accent(){
 const v=config.prefs.accent==='custom'?config.personal.color:''
 document.documentElement.style.setProperty('--accent',v?legible(v,light):'')
 $('color').value=config.personal.color||'#89c9ff'
}
async function save(color=false){
 const patch={personal:config.personal}
 if(color){
   const latest=await chrome.storage.local.get('prefs')
   patch.prefs={...defaults,...latest.prefs,accent:config.prefs.accent}
 }
 await chrome.storage.local.set(patch)
 note(t('Сохранено','Saved'))
}
function stars(){
 const list=$('stars'),fav=config.personal.stars
 list.replaceChildren()
 for(const key of [...Object.keys(presetNames),...Object.keys(config.library).map(k=>'@'+k)]){
   const b=document.createElement('button')
   b.setAttribute('aria-pressed',fav.includes(key))
   b.textContent=(fav.includes(key)?'★ ':'☆ ')+titleOf(key,lang)
   b.onclick=async()=>{
     if(fav.includes(key))fav.splice(fav.indexOf(key),1)
     else if(fav.length<4)fav.push(key)
     else return note(t('Уже выбрано четыре. Сними одну звезду.','Four pinned. Unpin one first.'))
     stars();await save()
   }
   list.append(b)
 }
}
function sites(){
 const name=$('domain').value,rule=config.personal.sites[name]
 $('start').value=rule?.panel||'mix'
 $('step').value=rule?.step||0;$('cap').value=rule?.cap||0
 for(const id of ['siteReset','step','start'])$(id).disabled=!name
}
const counts=d=>t('Профилей сайтов — ','Site profiles — ')+Object.keys(d.profiles).length+t(' · Своих пресетов — ',' · Custom presets — ')+Object.keys(d.library).length
async function init(){
 config=await snapshot()
 lang=config.prefs.lang
 document.documentElement.dataset.skin=config.prefs.theme
 document.documentElement.classList.toggle('eco',config.prefs.eco)
 light=['light','arctic','frost','pearl'].includes(config.prefs.theme)||(config.prefs.theme==='auto'&&matchMedia('(prefers-color-scheme: light)').matches)
 document.documentElement.classList.toggle('light',light)
 document.documentElement.lang=lang
 if(lang==='en')document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset.en)
 $('openWizard').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('wizard.html')})
 const {upgrade30,backupWarning}=await chrome.storage.local.get(['upgrade30','backupWarning'])
 if(backupWarning)note(t('Нет места для копии. Используй экспорт JSON.','Backup storage full. Use JSON export.'))
 if(upgrade30?.snapshot){
   $('savedUpgrade').hidden=false
   $('upgradeLabel').textContent=t('Копия настроек до перехода на ','Settings before upgrading to ')+upgrade30.to
   $('getUpgrade').onclick=()=>{
     const a=document.createElement('a')
     a.download='Pulse-settings-'+upgrade30.from+'.json'
     a.href=URL.createObjectURL(new Blob([JSON.stringify(upgrade30.snapshot)],{type:'application/json'}))
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
   }
   $('forgetUpgrade').onclick=async()=>{
     if(!confirm(t('Удалить эту копию?','Delete this backup?')))return
     await chrome.storage.local.remove('upgrade30');$('savedUpgrade').hidden=true
   }
 }
 accent();stars()
 $('color').oninput=()=>{config.personal.color=$('color').value;config.prefs.accent='custom';accent()}
 $('color').onchange=()=>save(true)
 $('resetColor').onclick=()=>{config.personal.color='';config.prefs.accent='blue';accent();save(true)}
 const labels=t(['Волна','Отметки шкалы','Игровой режим','Стабилизация','Сравнение A/B','Список вкладок'],['Visualizer','Scale labels','Game mode','Stabilization','A/B comparison','Tabs list'])
 layoutKeys.forEach((key,i)=>{
   const label=document.createElement('label'),box=document.createElement('input')
   box.type='checkbox';box.checked=!config.personal.hidden.includes(key)
   box.onchange=()=>{
     config.personal.hidden=config.personal.hidden.filter(k=>k!==key)
     if(!box.checked)config.personal.hidden.push(key)
     save()
   }
   label.append(box,' '+labels[i]);$('visible').append(label)
 })
 const current=new URL(location.href).searchParams.get('site')
 const names=new Set([...Object.keys(config.profiles),...Object.keys(config.personal.sites),'www.youtube.com','www.twitch.tv','open.spotify.com'])
 if(current&&host('https://'+current)===current)names.add(current)
 for(const key of [...names].sort())$('domain').add(new Option(key,key))
 if(names.has(current))$('domain').value=current
 $('domain').onchange=sites;sites()
 $('cap').onchange=$('start').onchange=$('step').onchange=()=>{
   config.personal.sites[$('domain').value]={panel:$('start').value,step:+$('step').value,cap:+$('cap').value}
   save()
 }
 $('siteReset').onclick=()=>{delete config.personal.sites[$('domain').value];sites();save()}
 $('counts').textContent=counts(config)
 $('export').onclick=async()=>{
   const current=await snapshot()
   const file=new Blob([JSON.stringify({app:'Pulse',schema:1,...current},null,2)],{type:'application/json'})
   const a=document.createElement('a');a.href=URL.createObjectURL(file)
   a.download='Pulse-'+new Date().toISOString().slice(0,10)+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 $('import').onclick=()=>$('file').click()
 $('file').onchange=async()=>{
   const f=$('file').files[0];$('file').value=''
   $('preview').hidden=true;preview=null
   if(!f)return
   try{
     if(f.size>12000000)throw Error()
     preview=validateSnapshot(JSON.parse(await f.text()))
     $('summary').textContent=counts(preview)+t('. Эти данные заменят текущие. Предыдущую копию можно вернуть до закрытия браузера.','. This replaces your settings. Undo is available for this browser session.')
     $('preview').hidden=false;note('')
   }catch{note(t('Нужен корректный JSON Pulse до 12 МБ. Изменений нет.','Choose a valid Pulse JSON under 12 MB. Nothing changed.'))}
 }
 $('cancel').onclick=()=>{preview=null;$('preview').hidden=true}
 $('apply').onclick=async()=>{
   if(!preview)return
   $('apply').disabled=true
   try{
     await chrome.storage.session.set({previousPulse:await snapshot()})
     await chrome.storage.local.set(preview)
     location.reload()
   }catch{note(t('Ошибка записи. Проверь доступное место.','Write failed. Check free storage.'));$('apply').disabled=false}
 }
 previous=(await chrome.storage.session.get('previousPulse')).previousPulse
 $('undo').hidden=!previous
 $('undo').onclick=async()=>{
   if(!previous||!confirm(t('Вернуть настройки до импорта?','Restore settings from before import?')))return
   await chrome.storage.local.set(previous)
   await chrome.storage.session.remove('previousPulse')
   location.reload()
 }
}
init().then(preferences43).catch(()=>note('Pulse · Ошибка загрузки / Unable to load'))
