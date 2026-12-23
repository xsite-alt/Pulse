const presetNames={electronic:['Электроника','Electronic'],hiphop:['Хип-хоп','Hip-Hop'],chill:['Чилл','Chill'],studio:['Студия','Studio'],flat:['Ровно','Flat'],bass:['Бас','Bass'],voice:['Голос','Voice'],night:['Ночь','Night'],music:['Музыка','Music'],movie:['Кино','Movies'],games:['Игры','Games'],podcast:['Подкаст','Podcast'],acoustic:['Акустика','Acoustic'],soft:['Мягкие ВЧ','Soft highs'],detail:['Детали','Detail']}
const layoutKeys=['wave','ticks','game','stable','compare','mix']
const personalDefaults={color:'',hidden:[],stars:[],sites:{}}
function legible(hex,light){
 let rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16))
 const lum=()=>rgb.reduce((z,n,i)=>z+[.2126,.7152,.0722][i]*(n<11?n/3294.6:((n/255+.055)/1.055)**2.4),0)
 for(let i=0;i<20&&(light?lum()>.17:lum()<.39);i++)rgb=rgb.map(n=>Math.round(n*.9+(light?0:25.5)))
 return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
}
function titleOf(key,lang){
 return key.startsWith('@')?key.slice(1):presetNames[key]?.[lang==='en'?1:0]||key
}
function validateSnapshot(raw){
 const bad=()=>{throw Error('invalid')}
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
 const validName=k=>typeof k==='string'&&k.trim().length>0&&k.length<=26&&!/[\x00-\x1f]/.test(k)&&!['__proto__','prototype','constructor'].includes(k)
 const domain=k=>/^[a-z0-9.\-:\[\]]{1,253}$/i.test(k)&&host('https://'+k)===k&&!Object.hasOwn(Object.prototype,k)
 const int=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h
 if(!object(raw)||raw.app!=='Pulse'||raw.schema!==1||!object(raw.prefs)||!object(raw.personal))bad()
 const prefs={...defaults}
 const choices={width:[400,440,480,520,560],fps:[0,30,60],curve:['ear','linear'],theme:['light','dark','auto','midnight','graphite','arctic','lavender','oled','carbon','silver','frost','aurora','pearl','sunset','forest'],accent:['blue','purple','mint','silver','custom'],step:[1,2,5,10,25],max:[150,200,300,400,500,600],limit:['on','off','boost'],fade:[0,200,400,800,1500],duck:[15,25,35,50,70],lang:['en','ru'],visual:['wave','ribbon','dots','bars','line','off']}
 for(const k of Object.keys(defaults)){
   if(!Object.hasOwn(raw.prefs,k))continue
   const v=raw.prefs[k]
   if(choices[k]?!choices[k].includes(v):typeof v!=='boolean')bad()
   prefs[k]=v
 }
 function map(input,check,parse){
   if(!object(input)||Object.keys(input).length>2000)bad()
   return Object.fromEntries(Object.entries(input).map(([k,v])=>{
     if(!check(k)||!object(v))bad()
     return [k,parse(v)]
   }))
 }
 function audioEntry(v){
   if(!Array.isArray(v.eq)||v.eq.length!==10||!v.eq.every(n=>int(n,-12,12))||
     !int(v.balance??0,-100,100)||!int(v.strength??2,1,3)||typeof (v.stable??false)!=='boolean'||
     ![...Object.keys(presetNames),'custom'].includes(v.mode))bad()
   if(v.mono!==undefined&&typeof v.mono!=='boolean')bad()
   const {amount=100,kind='auto',speed='normal'}=v
   if(!int(amount,0,100)||!['auto','music','speech'].includes(kind)||!['fast','normal','slow'].includes(speed))bad()
   const fx=v.fx??[0,0,0,0,0]
   if(!Array.isArray(fx)||fx.length!==5||!fx.every(n=>int(n,0,100)))bad()
   const {dialog=0,space=0}=v
   if(!int(dialog,0,100)||!int(space,0,100))bad()
   return {dialog,space,fx,amount,kind,speed,mono:!!v.mono,eq:v.eq,balance:v.balance??0,strength:v.strength??2,stable:v.stable??false,mode:v.mode}
 }
 const library=map(raw.library,validName,audioEntry)
 const profiles=map(raw.profiles,domain,v=>{
   if(!int(v.vol,0,600))bad()
   const variants=map(v.variants??{},validName,x=>{
     if(!int(x.vol,0,600))bad()
     return {...audioEntry(x),vol:x.vol}
   })
   if(v.last!==undefined&&(typeof v.last!=='string'||(v.last&&!Object.hasOwn(variants,v.last))))bad()
   return {...audioEntry(v),vol:v.vol,variants,last:v.last||''}
 })
 const {color,hidden,stars,sites}=raw.personal
 if(typeof color!=='string'||(color!==''&&!/^#[a-f0-9]{6}$/i.test(color))||
   !Array.isArray(hidden)||!hidden.every(k=>layoutKeys.includes(k))||
   !Array.isArray(stars)||stars.length>4||!stars.every(k=>typeof k==='string'&&(Object.hasOwn(presetNames,k)||(k.startsWith('@')&&Object.hasOwn(library,k.slice(1))))))bad()
 const clean=map(sites,domain,v=>{
   if(![0,1,2,5,10,25].includes(v.step)||!['mix','eq','sound','fx'].includes(v.panel))bad()
   if(![0,100,150,200,300,400,500,600].includes(v.cap??0))bad()
   return {step:v.step,panel:v.panel,cap:v.cap||0}
 })
 const order=raw.personal.order??['visual','volume','modes']
 if(!Array.isArray(order)||order.length!==3||new Set(order).size!==3||order.some(v=>!['visual','volume','modes'].includes(v)))bad()
 return {prefs,profiles,library,personal:{order,color,hidden:[...new Set(hidden)],stars:[...new Set(stars)],sites:clean}}
}
