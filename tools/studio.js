let studio,playing=false,bypass=false,customURL='',frame28=0,starting=false
const fileAudio=new Audio()
fileAudio.loop=true
const fxNames=english?['Voice clarity','Bass','Stereo width','Soft highs','Night mode']:['Чёткость речи','Бас','Ширина стерео','Мягкие ВЧ','Ночной режим']
fxNames.push(...(english?['Dialogue','Headphone space']:['Диалоги','Пространство']))
function currentTone(){
 const values=Array.from($('rack').querySelectorAll('input'),x=>+x.value)
 const idx=[...$('kinds').children].findIndex(b=>b.getAttribute('aria-pressed')==='true')
 return {mode:'custom',amount:100,eq:Array.from($('eqDemo').children,x=>+x.value),
   fx:values.slice(0,5),dialog:values[5],space:values[6],
   stable:$('normalize').getAttribute('aria-pressed')==='true',kind:['auto','music','speech'][idx]||'auto',speed:'normal',strength:2}
}
fxNames.forEach((name,i)=>{
 const row=document.createElement('label')
 row.innerHTML='<span></span><input type="range" min="0" max="100" value="0"><b>0%</b>'
 row.firstChild.textContent=name
 row.children[1].oninput=e=>row.lastChild.textContent=e.target.value+'%'
 $('rack').append(row)
})
$('flatFx').onclick=()=>{for(const el of $('rack').querySelectorAll('input')){el.value=0;el.dispatchEvent(new Event('input'))}}
async function setupStudio(){
 const ctx=new AudioContext(),source=ctx.createGain()
 const stems=compose(ctx).map(b=>{
   const node=ctx.createBufferSource(),gain=ctx.createGain()
   node.buffer=b;node.loop=true;node.connect(gain).connect(source)
   return {node,gain}
 })
 const local=ctx.createMediaElementSource(fileAudio)
 local.connect(source)
 const rack=createPulseRack(ctx,source)
 let tail=rack.output
 const bands=frequencies.map((hz,i)=>{
   const f=ctx.createBiquadFilter()
   f.type=i===0?'lowshelf':i===9?'highshelf':'peaking'
   f.frequency.value=+hz;f.Q.value=1.35;tail=tail.connect(f);return f
 })
 let agc
 const url='data:text/javascript;base64,'+bundle['level.js']
 try{
   await ctx.audioWorklet.addModule(url)
   agc=new AudioWorkletNode(ctx,'pulse-level',{outputChannelCount:[2]})
 }catch(err){console.warn(err.name,err.message)
   $('normalize').disabled=true
   $('normalize').setAttribute('aria-pressed','false');$('levels').classList.remove('on')
   $('audioNote').textContent=english?'Stabilization unavailable here. Try desktop Chrome.':'Стабилизация недоступна. Попробуй настольный Chrome.'
 }
 const wet=ctx.createGain(),dry=ctx.createGain(),night=ctx.createDynamicsCompressor(),master=ctx.createGain()
 const guard=ctx.createWaveShaper()
 guard.curve=Float32Array.from({length:4097},(_,i)=>{
   const x=i/2048-1
   return Math.abs(x)<=.84?x:Math.sign(x)*(.84+.13*Math.tanh((Math.abs(x)-.84)/.13))
 })
 master.gain.value=0;dry.gain.value=0
 const analyzer=ctx.createAnalyser();analyzer.fftSize=256
 source.connect(dry).connect(guard);wet.connect(guard)
 guard.connect(master).connect(analyzer).connect(ctx.destination)
 studio={ctx,stems,rack,bands,tail,agc,wet,dry,night,master,analyzer}
 applyStudio()
 const startAt=ctx.currentTime+.06
 stems.forEach(s=>s.node.start(startAt))
}
function applyStudio(){
 $('gainLabel').textContent=$('demoGain').value+'%'
 if(!studio)return
 const {ctx,stems,rack,bands,tail,agc,wet,dry,night,master}=studio
 const tone=currentTone(),set=(p,v)=>p.setTargetAtTime(v,ctx.currentTime,.016)
 set(master.gain,+$('demoGain').value/100)
 const bus=+$('demoBus').value/100
 const dim=$('focusDemo').getAttribute('aria-pressed')==='true'
 stems[0].gain.gain.setTargetAtTime(customURL?0:bus*+$('melody').value/100*(dim?.3:1),ctx.currentTime,dim?.06:.18)
 set(stems[1].gain.gain,customURL||$('solo').getAttribute('aria-pressed')==='true'?0:bus*+$('beat').value/100)
 rack.apply(tone.fx,tone.dialog,tone.space)
 bands.forEach((f,i)=>set(f.gain,tone.eq[i]))
 set(dry.gain,bypass?1:0);set(wet.gain,bypass?0:1)
 const nightAmount=tone.fx[4]
 const key=String(tone.stable)+'/'+!!nightAmount
 if(studio.key!==key){
   tail.disconnect();agc?.disconnect();night.disconnect()
   let end=tail
   if(tone.stable&&agc)end=end.connect(agc)
   if(nightAmount)end=end.connect(night)
   end.connect(wet);studio.key=key
 }
 if(nightAmount)for(const [k,v] of Object.entries(nightParameters(nightAmount)))set(night[k],v)
 if(tone.stable)agc?.port.postMessage({kind:tone.kind,strength:2,speed:'normal'})
}
function paintMeter(){
 cancelAnimationFrame(frame28)
 if(!playing||document.hidden||$('meter').offsetWidth===0)return
 const a=studio.analyzer,data=new Uint8Array(a.frequencyBinCount),c=$('meter').getContext('2d')
 let last=0
 function draw(now){
   if(!playing||document.hidden)return
   frame28=requestAnimationFrame(draw)
   if(now-last<55)return
   last=now;a.getByteFrequencyData(data)
   c.clearRect(0,0,400,72);c.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--blue')
   for(let i=0;i<50;i++){
     const h=3+data[Math.floor((i/50)**2*120)]*.24
     c.beginPath();c.roundRect(i*8,36-h/2,4,h,2);c.fill()
   }
 }
 draw(0)
}
function pauseStudio(){
 playing=false;fileAudio.pause()
 studio?.ctx.suspend().catch(()=>{})
 $('play').textContent=english?'▶ Play':'▶ Слушать'
 $('meter').getContext('2d').clearRect(0,0,400,72)
 cancelAnimationFrame(frame28)
}
$('play').onclick=async()=>{
 if(playing){pauseStudio();return}
 if(starting)return
 starting=true;$('play').disabled=true
 try{
   if(!studio)await setupStudio()
   if($('home').hidden){pauseStudio();return}
   await studio.ctx.resume()
   if(customURL)await fileAudio.play()
   playing=true;$('play').textContent=english?'Ⅱ Pause':'Ⅱ Пауза';paintMeter()
 }catch{pauseStudio();$('audioNote').textContent=english?'Cannot play this track. Try MP3 or WAV.':'Не удалось запустить звук. Попробуй MP3 или WAV.'}
 finally{starting=false;$('play').disabled=false}
}
$('compare').onclick=()=>{
 bypass=!bypass
 $('compare').textContent=bypass?(english?'A/B · Original':'A/B · Исходный'):'A/B · Pulse'
 $('compare').setAttribute('aria-pressed',bypass)
}
$('solo').onclick=()=>{
 const on=$('solo').getAttribute('aria-pressed')!=='true'
 $('solo').setAttribute('aria-pressed',on)
 $('solo').textContent=on?(english?'Restore beat':'Вернуть ритм'):(english?'Solo melody':'Соло мелодии')
}
$('focusDemo').onclick=async()=>{
 const dim=$('focusDemo').getAttribute('aria-pressed')!=='true'
 $('focusDemo').setAttribute('aria-pressed',dim)
 $('focusDemo').textContent=dim?(english?'Restore melody':'Вернуть мелодию'):(english?'Lower melody to 30%':'Приглушить мелодию до 30%')
 if(!playing)$('play').click()
 applyStudio()
}
function track(file){
 $('mixMemory').hidden=!!file
 $('focusDemo').hidden=!!file
 pauseStudio()
 if(customURL)URL.revokeObjectURL(customURL)
 customURL=file?URL.createObjectURL(file):''
 fileAudio.removeAttribute('src')
 if(file)fileAudio.src=customURL
 fileAudio.load()
 $('return').hidden=!file
 $('track').textContent=file?file.name:'Pulse · Night Drive'
 for(const el of $('stems').querySelectorAll('input,button'))el.disabled=!!file
 $('audioNote').textContent=file?(english?'Local file · demo stems disabled':'Локальный файл · микшер демотрека выключен'):''
 applyStudio()
}
$('return').onclick=()=>track(null)
$('loadFile').onclick=()=>$('local').click()
$('local').onchange=e=>{if(e.target.files[0])track(e.target.files[0]);e.target.value=''}
$('features').addEventListener('input',applyStudio)
$('features').addEventListener('click',applyStudio)
window.addEventListener('hashchange',()=>{if(location.hash==='#update')pauseStudio()})
window.addEventListener('pagehide',pauseStudio)
document.addEventListener('visibilitychange',paintMeter)
const quick=document.createElement('div')
quick.id='quick'
for(const button of $('skins').children){
 const sample=button.cloneNode(true)
 sample.title=button.textContent;sample.setAttribute('aria-label',button.textContent);sample.onclick=()=>button.click()
 quick.append(sample)
}
$('demo').append(quick)
const palettes=[
 ['#080f20','#111e37','#213b64','#8abfff','#a6bbd8','#f4f7ff'],
 ['#161719','#232427','#394047','#e2e6ed','#babdc6','#f4f7ff'],
 ['#ecf5f8','#fcfeff','#d6eef8','#076588','#486175','#162237'],
 ['#150f21','#241d35','#47315e','#d2b1ff','#c0adcf','#f4f7ff'],
 ['#101113','#1b1d21','#283748','#a6d6ff','#acb1bd','#f6f7f9'],
 ['#1b2028','#2b323d','#424e60','#e0ebfa','#bdc7d6','#f6f8fc'],
 ['#e9eff6','#fcfdff','#dbeaff','#095aba','#49617c','#15263a'],
 ['#000','#090909','#13312c','#8eead7','#b4bcb9','#f4f7ff']
,['#181b3a','#222544','#363566','#7beed8','#c2beec','#fff'],
 ['#fff1f6','#fffaff','#f7dfea','#ac265c','#674054','#291022'],
 ['#2e162b','#431f36','#653446','#ffb775','#ebbdac','#fff6ea'],
 ['#051e19','#0e2e27','#165043','#89ecb0','#acd5c6','#f1fff5']
]
switcher('skins',(i,label)=>{
 const el=$('demo');el.dataset.skin=label
 ;[...quick.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 ;['bg','panel','tint','blue','dim','ink'].forEach((k,j)=>el.style.setProperty('--'+k,palettes[i][j]))
 el.style.setProperty('--wash',palettes[i][2])
 $('service').title=label
 if(document.activeElement?.parentElement===$('skins')){
   $('splash').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
})
$('detect').onclick=()=>setTimeout(()=>{
 const v=$('detect').dataset.version
 $('detected').textContent=v?(english?'Installed · ':'Установлено · ')+v:(english?'No response. For older versions, check the folder below.':'Нет ответа. Для старых версий проверь папку ниже.')
},80)

let savedMix
$('captureMix').onclick=()=>{
 savedMix=[$('melody').value,$('beat').value]
 $('recallMix').disabled=false
 $('mixValues').textContent=(english?'Saved · ':'Сохранено · ')+savedMix.join('% / ')+'%'
}
$('recallMix').onclick=()=>{
 if(!savedMix)return
 $('melody').value=savedMix[0]
 $('beat').value=savedMix[1]
 applyStudio()
 $('mixValues').textContent=(english?'Applied · ':'Применено · ')+savedMix.join('% / ')+'%'
}
