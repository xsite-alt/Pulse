function createWizard(root,en,onClose,onSave){
 const tr=(ru,eng)=>en?eng:ru
 const el=(tag,cls,text)=>{
   const node=document.createElement(tag)
   node.className=cls
   if(text!==undefined)node.textContent=text
   return node
 }
 const btn=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
 const questions=tr(['Как ты слушаешь звук?','Что включаешь чаще?','Что хочется подчеркнуть?','Сравни звучание','Твой пресет готов'],['How do you listen?','What do you play most?','What should stand out?','Compare the sound','Your preset is ready'])
 const options=tr([['Наушники','Колонки'],['Музыка','Видео и речь','Стримы','Игры'],['Баланс','Бас','Голос'],['Мягко','Средне','Ярко']],[['Headphones','Speakers'],['Music','Video and speech','Streams','Games'],['Balanced','Bass','Voice'],['Subtle','Medium','Strong']])
 const hints=tr([['Больше пространства между каналами','Умеренная ширина стерео'],['Мелодия и детали','Разборчивые диалоги','Голос и фон','Шаги и окружение'],['Ровное звучание','Больше низких частот','Яснее слова']], [['Wider stereo image','Subtle stereo widening'],['Melody and detail','Clear dialogue','Voice and background','Footsteps and ambience'],['Even tone','More low end','Clearer words']])
 const icons=['M4 16v-4a8 8 0 0 1 16 0v4M4 13h4v7H5l-1-1zM20 13h-4v7h3l1-1z','M5 3h14v18H5zM15.5 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M12 7h.1','M9 17V6l11-3v13M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M3 5h18v14H3zM10 9l5 3-5 3z','M3 10v4m5-8v12m4-15v18m4-15v12m5-8v4','M7 6h10q4 0 5 11-1 4-6-1H8q-6 5-6 1Q3 6 7 6M6 11h4m-2-2v4m8-3h.1m2 2h.1','M4 8h16M4 16h16M9 5v6M15 13v6','M3 12q4-13 9 0t9 0','M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM5 11a7 7 0 1 0 14 0M12 18v4']
 let choice=[0,0,0,1],step=0,audio=null,playing=false,bypass=false,section=0,volume=24
 const code=()=>pulseCode(choice),tone=()=>pulseRecipe(...choice)
 const q=sel=>root.querySelector(sel)
 function stop(){
   playing=false
   if(step===3&&q(".wListen"))paint()
   if(audio){audio.ctx.close().catch(()=>{});audio=null}
 }
 function updateAudio(){
   if(!audio)return
   const {ctx,rack,eq,dry,wet,out,nodes,begin}=audio
   const curve=tone()
   rack.apply(curve.fx)
   const set=(p,n)=>p.setTargetAtTime(n,ctx.currentTime,.018)
   eq.forEach((f,i)=>set(f.gain,curve.eq[i]))
   set(wet.gain,bypass?0:1);set(dry.gain,bypass?1:0)
   set(out.gain,volume/100)
   if(section!==audio.section){
     const start=ctx.currentTime+.02
     for(const n of nodes)n.stop(start)
     audio.nodes=begin(start)
     audio.section=section
   }
 }
 async function play(){
   if(!audio){
     const ctx=new AudioContext()
     const src=ctx.createGain(),rack=createPulseRack(ctx,src),dry=ctx.createGain(),wet=ctx.createGain(),out=ctx.createGain()
     out.gain.value=dry.gain.value=0
     src.connect(dry).connect(out)
     let tail=rack.output
     const eq=[31,62,125,250,500,1000,2000,4000,8000,16000].map((freq,i)=>{
       const f=ctx.createBiquadFilter();f.type=i===0?'lowshelf':i===9?'highshelf':'peaking'
       f.frequency.value=freq;f.Q.value=1.35;tail=tail.connect(f);return f
     })
     tail.connect(wet).connect(out);out.connect(ctx.destination)
     const buffers=compose(ctx)
     function begin(time){
       return buffers.map((buffer,i)=>{
         const n=ctx.createBufferSource(),g=ctx.createGain()
         n.buffer=buffer;n.loop=true;n.loopStart=section*4.8;n.loopEnd=n.loopStart+4.8
         g.gain.value=[[1,.45],[.42,1],[.8,.8]][section][i]
         n.connect(g).connect(src);n.start(time,n.loopStart)
         return n
       })
     }
     audio={ctx,eq,rack,dry,wet,out,nodes:begin(ctx.currentTime+.03),section,begin}
   }
   updateAudio()
   if(playing)await audio.ctx.suspend()
   else await audio.ctx.resume()
   if(!audio)return
   playing=!playing;paint()
 }
 function paint(){
   root.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.choice)===choice[step]))
   if(step!==3)return
   q('.wListen').textContent=playing?tr('Ⅱ Пауза','Ⅱ Pause'):tr('▶ Слушать','▶ Play')
   q('.wCompare').textContent=bypass?tr('Оригинал','Original'):'Pulse'
   q('.wCompare').setAttribute('aria-pressed',bypass)
   root.querySelectorAll('[data-clip]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.clip===section))
   q('.wBars').classList.toggle('live',playing)
   const t=tone()
   root.querySelectorAll('.wBars i').forEach((n,i)=>n.style.height=(14+Math.abs(Math.cos(i*.34))*40+(bypass?0:Math.abs(t.eq[i%10])*6))+'%')
 }
 function go(n){
   if(n!==3)stop()
   step=n;root.replaceChildren()
   const head=el('div','wHead')
   head.append(el('strong','','Pulse'),el('span','wStep',step===4?'✓':(step+1)+' / 4'),btn(step===4?tr('Закрыть','Close'):tr('Пропустить','Skip'),'wSkip',()=>{stop();onClose()}))
   const progress=el('div','wSteps')
   for(let i=0;i<4;i++)progress.append(el('i',i<=step?'done':''))
   root.append(head,progress,el('h2','',questions[step]))
   const msg=el('div','wMessage')
   msg.setAttribute('role','status')
   if(step<4){
     const list=el('div','wList'+(step===3?' inline':''))
     options[step].forEach((name,i)=>{
       const button=btn('','wOption',()=>{choice[step]=i;updateAudio();paint()})
       button.dataset.choice=i
       if(step!==3){
         const icon=el('div','wIcon')
         icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[[0,2,6][step]+i]+'"/></svg>'
         const label=el('div','')
         label.append(el('strong','',name),el('small','',hints[step][i]))
         button.append(icon,label)
       }else button.textContent=name
       list.append(button)
     })
     root.append(list)
     if(step===0){
       const form=el('form','wCodeForm'),input=el('input','')
       input.placeholder=tr('Код с телефона','Code from phone');input.maxLength=12
       input.setAttribute('aria-label',input.placeholder)
       const submit=el('button','wUse',tr('Применить','Use code'))
       form.append(input,submit)
       form.onsubmit=e=>{
         e.preventDefault()
         const v=readPulseCode(input.value)
         if(!v){msg.textContent=tr('Проверь код, например P3-1212.','Check the code, e.g. P3-1212.');return}
         choice=v;go(3)
       }
       root.append(form,el('small','',tr('Уже прошёл мастер на сайте? Введи код пресета или просто нажми «Дальше».','Already used the website? Enter your preset code or just tap Next.')))
     }
     if(step===3){
       const bars=el('div','wBars')
       for(let i=0;i<47;i++){const bar=el('i','');bar.style.animationDelay=-i*.137+'s';bars.append(bar)}
       const clips=el('div','wClips')
       tr(['Мелодия','Ритм','Вместе'],['Melody','Beat','Mix']).forEach((name,i)=>{
         const b=btn(name,'',()=>{section=i;updateAudio();paint()})
         b.dataset.clip=i;clips.append(b)
       })
       const controls=el('div','wActions')
       controls.append(btn('','wListen',async e=>{
         const b=e.currentTarget;b.disabled=true
         try{await play()}catch{stop();msg.textContent=tr('Звук недоступен. Можно сохранить без прослушивания.','Playback unavailable. You can still save.')}finally{b.disabled=false}
       }),btn('','wCompare',()=>{bypass=!bypass;updateAudio();paint()}))
       const row=el('label','wVolume',tr('Громкость','Volume')),range=el('input','')
       range.type='range';range.min=0;range.max=100;range.value=volume
       range.oninput=()=>{volume=+range.value;updateAudio()}
       row.append(range);root.append(bars,clips,controls,row,el('small','',tr('Нажми Pulse или «Оригинал», чтобы сравнить. Сохранится звук Pulse.','Tap Pulse or Original to compare. The Pulse version is saved.')))
     }
   }else{
     const label=el('div','wResult')
     label.append(el('small','',choice.map((v,i)=>options[i][v]).join(' · ')),el('strong','',code()))
     label.append(btn(tr('Скопировать код','Copy code'),'wCopy',async()=>{
       try{await navigator.clipboard.writeText(code());msg.textContent=tr('Код скопирован','Copied')}
       catch{msg.textContent=tr('Запиши код или сделай скриншот.','Write down the code or take a screenshot.')}
     }))
     root.append(label,el('p','',onSave?tr('Сохрани пресет и выбери его в эквалайзере нужной вкладки.','Save and select the preset in the equalizer of your tab.'):tr('На ПК открой Pulse → Настройки → Мастер звука и введи код. Можно просто сделать скриншот.','On your PC, open Pulse → Settings → Sound setup and enter this code. A screenshot works too.')))
   }
   const actions=el('div','wActions wBottom')
   if(step>0)actions.append(btn(tr('Назад','Back'),'wBack',()=>{bypass=false;go(step-1)}))
   const next=btn(step<3?tr('Дальше','Next'):step===3?tr('Получить пресет','Get preset'):onSave?tr('Сохранить в Pulse','Save in Pulse'):tr('Скачать JSON','Download JSON'),'wNext',async()=>{
     if(step<4){go(step+1);return}
     if(onSave){
       next.disabled=true
       try{const text=await onSave(code(),tone());if(text)msg.textContent=text;else next.disabled=false}
       catch{next.disabled=false;msg.textContent=tr('Не удалось сохранить пресет.','Could not save preset.')}
     }else{
       const a=el('a','')
       a.download='Pulse-'+code()+'.json'
       a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'Pulse preset',schema:1,name:'Pulse '+code(),tone:tone()})],{type:'application/json'}))
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
     }
   })
   actions.append(next);root.append(actions,msg);paint();root.scrollTop=0
 }
 go(0)
 window.addEventListener('pagehide',stop)
 return {stop}
}
