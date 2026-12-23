const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:402,height:515}})
p.on("console",m=>console.log(m.text()))
p.on('pageerror',e=>{console.error(e);process.exitCode=1});p.setDefaultTimeout(3000)
await p.addInitScript(()=>{
 const storage=store=>({get:async keys=>Object.fromEntries((typeof keys==='string'?[keys]:keys).filter(k=>store.getItem(k)).map(k=>[k,JSON.parse(store.getItem(k))])),set:async data=>Object.entries(data).forEach(([k,v])=>store.setItem(k,JSON.stringify(v)))})
 const ev={addListener(){}}
 window.openTabs=[{id:1,url:'https://www.youtube.com/',title:'Late night • Lo-fi beats to study and relax'},{id:2,url:'https://twitch.tv/',title:'Example — VALORANT'},{id:3,url:'https://open.spotify.com/',title:'After Hours · The Weeknd'}].map(t=>({...t,audible:true,mutedInfo:{muted:false}}))
 window.states={1:{vol:40},2:{vol:110}}
 window.signal={1:.22,2:.65}
 localStorage.prefs=JSON.stringify({theme:"dark"})
 for(let i=3;i<=3;i++){
   if(i>3)openTabs.push({id:i,url:'https://tab'+i+'.test/',title:'Музыка '+i,audible:true,mutedInfo:{muted:false}})
   states[i]={vol:i*10};signal[i]=.5
 }

 window.chrome={storage:{local:storage(localStorage),session:storage(sessionStorage),onChanged:ev},runtime:{onMessage:ev,id:'pulse',sendMessage:async m=>{
 if(m.op==='sceneVolume'){states[m.id].vol=m.patch.vol;return states[m.id]}
 if(m.op==='master')return {master:100}
 if(m.op==='activity')return Object.fromEntries(openTabs.map(t=>[t.id,true]))
 if(m.op==='list')return states
 if(m.op==='meters')return signal
 if(m.op==='remoteVolume'){states[m.id].vol=m.patch.vol;return states[m.id]}
 if(m.op.startsWith('mix'))return mixer(m.op,m.id,m.patch,states)
 }},tabs:{getCurrent:async()=>({id:99}),query:async opts=>opts?.active?[{id:99,url:'https://example.org',title:'Test'}]:openTabs,get:async id=>openTabs[id-1],update:async(id,{muted})=>{openTabs[id-1].mutedInfo={muted,extensionId:'pulse'}},onUpdated:ev,onRemoved:ev}}
 window.audio=async(op,id,{state})=>states[id]=state
 window.badge=()=>{}
})
await p.addInitScript({content:require('fs').readFileSync(__dirname+'/../extension/mixer.js','utf8')+';window.mixer=mixer'})
await p.goto('file://'+require('path').resolve(__dirname,'../extension')+'/desk.html')
await p.waitForSelector('.track')
console.log(await p.evaluate(()=>!!window.documentPictureInPicture))
if(await p.isVisible('#float49')){
 if(process.env.SHOTS)await p.screenshot({path:'/tmp/desk49.png'})
 await p.click('#float49')
 await p.waitForTimeout(400)
 console.log(await p.evaluate(()=>[!!floating,document.querySelector('#error')?.textContent]))
 assert(await p.evaluate(()=>!!floating))
 {
   const sizes=await p.evaluate(()=>[floating.innerWidth,floating.document.body.scrollWidth])
   console.log(sizes)
   assert(sizes[1]<=sizes[0])
   await p.evaluate(()=>{
     const input=floating.document.querySelector('.track input')
     input.value=59;input.dispatchEvent(new Event("input"))
   })
   await p.waitForFunction(()=>states[1].vol===59)
   assert(await p.evaluate(()=>!!floating.document.querySelector('.track')))
   await p.evaluate(()=>floating.close())
   await p.waitForSelector('.track')
 }
}
}finally{await b.close()}
})()
