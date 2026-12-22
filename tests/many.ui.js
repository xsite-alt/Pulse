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
 for(let i=3;i<=12;i++){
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
assert.equal(await p.locator('.track').count(),12)
await p.fill('#filter','Spotify')
await p.waitForTimeout(320)
assert.equal(await p.locator('.track').count(),1)
await p.fill('#filter','')
await p.waitForTimeout(320)
await p.click('#scenes')
await p.fill('#sceneName','Вечер')
await p.click('#doScene')
await p.evaluate(()=>{states[1].vol=11;openTabs[11].url=openTabs[10].url;refresh()})
await p.waitForTimeout(350)
await p.click('#scenes')
assert.equal(await p.locator('#preview .row').count(),10)
await p.click('#doScene')
await p.waitForTimeout(300)
assert.equal(await p.evaluate(()=>states[1].vol),40)
await p.click('#revert')
await p.waitForTimeout(300)
assert.equal(await p.evaluate(()=>states[1].vol),11)
await p.evaluate(()=>{states[1].vol=40;openTabs[11].url='https://tab12.test/';refresh()})
await p.waitForTimeout(300)
await p.locator('.track input').last().press('ArrowRight')
await p.waitForTimeout(350)
assert.equal(await p.evaluate(()=>states[12].vol),121)
await p.evaluate(()=>scrollTo(0,0))
await p.click('#compact')
await p.locator('.pin').nth(1).click()
await p.waitForTimeout(350)
assert.equal(await p.locator('.caption b').first().textContent(),'Twitch')
await p.locator('.pin').first().click()
await p.click('#compact')
await p.waitForTimeout(350)
await p.locator('.grip').first().dragTo(p.locator('main section').nth(1))
await p.waitForTimeout(400)
assert.equal(await p.locator('.caption b').first().textContent(),'Twitch')
await p.locator('.grip').first().dragTo(p.locator('main section').nth(1))
await p.waitForTimeout(400)
await p.locator('.track input').first().press('ArrowRight')
await p.waitForTimeout(200)
assert.equal(await p.evaluate(()=>states[1].vol),41)
await p.getByText('Соло',{exact:true}).first().click()
await p.click('summary')
await p.waitForSelector('#quiet section')
assert.equal(await p.locator('#quiet section').count(),11)
await p.getByText('Включить',{exact:true}).first().click()
await p.waitForTimeout(300)
assert.equal(await p.locator('#quiet section').count(),10)
await p.click('#undoSolo')
await p.waitForTimeout(350)
assert.equal(await p.locator('main section').count(),12)
await p.evaluate(()=>signal[1]=0)
await p.waitForTimeout(1300)
assert.equal(await p.locator('main section').count(),11)
await p.evaluate(()=>{signal[1]=.32;openTabs.splice(9);refresh()})
await p.waitForTimeout(600)
assert.equal(await p.locator('.track').count(),9)
assert.equal(await p.evaluate(()=>states[1].vol),41)
await p.goto('file://'+require('path').resolve(__dirname,'../extension')+'/popup.html')
await p.waitForSelector('.mixRow input')
assert.equal(await p.locator('.mixRow input').count(),12)
const last=p.locator('.mixRow input').last()
await last.scrollIntoViewIfNeeded()
assert(await last.evaluate(el=>{const m=document.querySelector('#mix');return m.scrollTop>0&&el.getBoundingClientRect().bottom<=m.getBoundingClientRect().bottom+1}))
await last.press('ArrowRight')
assert.equal(await p.evaluate(()=>states[12].vol),121)
console.log('12 sources, drag, pin, solo, mute, pause, resume, close and last slider OK')
}finally{await b.close()}
})()
