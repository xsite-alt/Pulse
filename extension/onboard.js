;(async()=>{
 const {prefs}=await chrome.storage.local.get('prefs')
 document.documentElement.classList.toggle("eco",!!prefs?.eco)
 const en=prefs?.lang==='en'
 document.documentElement.lang=en?'en':'ru'
 document.body.classList.toggle('bright',['light','arctic','frost'].includes(prefs?.theme)||(prefs?.theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches))
 const close=()=>window.close()
 createWizard(document.getElementById('wizard'),en,close,async(code,tone)=>{
   const {library={},personal={}}=await chrome.storage.local.get(['library','personal'])
   const name='Pulse '+code
   if(Object.hasOwn(library,name)&&!confirm(en?'Replace this preset?':'Заменить этот пресет?'))return
   const stars=personal.stars||[]
   const patch={library:{...library,[name]:tone},seen30:true}
   const pinned=stars.includes('@'+name)||stars.length<4
   if(pinned&&!stars.includes('@'+name))patch.personal={color:'',sites:{},hidden:[],...personal,stars:[...stars,'@'+name]}
   await chrome.storage.local.set(patch)
   return pinned?(en?'Saved. Reopen Pulse and select it above the equalizer.':'Сохранено. Открой Pulse заново и выбери пресет над эквалайзером.'):(en?'Saved. Reopen Pulse → Equalizer → Presets.':'Сохранено. Открой Pulse заново → Эквалайзер → Пресеты.')
 })
})()
