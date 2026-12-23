function preferences43(){
 const root=document.documentElement,p=config.prefs
 const make=(tag,cls,text)=>{
   const e=document.createElement(tag);e.className=cls
   if(text!=null)e.textContent=text
   return e
 }
 const nav=make('nav','rail'),main=document.querySelector('main'),grid=document.querySelector('.grid')
 const [starsBox,panel,sitesBox,backup]=grid.children
 const look=make('section','look'),sound=make('section','sound')
 main.prepend(nav)
 nav.append(document.querySelector('header'))
 const status=$('status');main.prepend(status)
 grid.prepend(look,sound)
 const keys=make('section','keys49');grid.append(keys)
 const panes=[[look,t('Оформление','Appearance'),'✦'],[sound,t('Звук','Sound'),'≋'],[panel,t('Панель','Panel'),'▣'],[starsBox,t('Избранное','Favorites'),'☆'],[sitesBox,t('Сайты','Sites'),'◎'],[backup,t('Перенос','Backup'),'⇅'],[keys,t('Управление','Controls'),'⌘']]
 function open(box){
   for(const [sec,name,,btn] of panes){
     sec.hidden=sec!==box;btn.setAttribute('aria-pressed',sec===box)
     if(sec===box)document.querySelector('h1').textContent=name
   }
 }
 for(const item of panes){
   const [sec,name,symbol]=item,b=make('button','',name)
   b.prepend(make('span','symbol',symbol))
   b.onclick=()=>open(sec);nav.append(b);item.push(b)
   sec.querySelector('h2')?.remove()
 }
 nav.append($('openWizard'))
 open(look)
 const themes=['Midnight','Graphite','Arctic','Lavender','OLED','Carbon','Silver','Frost','Aurora','Pearl','Sunset','Forest']
 const all=[]
 function render(){
   light=['light','arctic','frost','pearl'].includes(p.theme)||p.theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches
   root.classList.toggle('light',light);root.dataset.skin=p.theme;root.dataset.accent=p.accent
   root.classList.toggle('eco',p.eco||!p.fps)
   accent()
   if(p.accent==='purple'||p.accent==='mint'||p.accent==='silver')
     root.style.setProperty('--accent',({purple:['#ccacff','#693abb'],mint:['#76e6c1','#006855'],silver:['#d7e1ef','#405473']})[p.accent][+light])
   for(const [b,k,v] of all)b.setAttribute('aria-pressed',p[k]===v)
 }
 let writing=Promise.resolve()
 function option(k,v,text){
   const b=make('button','',text);all.push([b,k,v])
   b.onclick=()=>{
     p[k]=v;render()
     writing=writing.then(async()=>{
       const d=await chrome.storage.local.get('prefs')
       await chrome.storage.local.set({prefs:{...d.prefs,[k]:v}})
       note(t('Сохранено','Saved'))
       if(k==='lang')location.reload()
     }).catch(()=>note(t('Ошибка записи','Save failed')))
   }
   return b
 }
 function group(sec,key,name,values,labels=values){
   const row=make('div','setting'),strip=make('div','strip')
   row.append(make('b','',name),strip);sec.append(row)
   values.forEach((v,i)=>strip.append(option(key,v,labels[i])))
   return strip
 }
 group(look,'theme',t('Классика','Classic'),['auto','light','dark'],t(['Системная','Светлая','Тёмная'],['System','Light','Dark']))
 const gallery=make('div','gallery')
 look.append(gallery)
 themes.forEach((name,i)=>{
   const b=option('theme',name.toLowerCase(),name)
   const art=make('div','art')
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg')
   svg.setAttribute('viewBox','0 0 176 64')
   for(let j=0;j<9;j++){
     const path=document.createElementNS(ns,'path')
     let d=''
     for(let x=0;x<=176;x+=2){
       const a=x/176,y=32+Math.sin(a*Math.PI)*(Math.sin(a*(10+i%4)+j*.28+i)*15+(j-4)*2.7)
       d+=(x?'L':'M')+x+' '+y.toFixed(1)
     }
     path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('opacity',.25+j*.08)
     svg.append(path)
   }
   art.append(svg);b.prepend(art);gallery.append(b)
 })
 const colors=group(look,'accent',t('Акцент','Accent'),['blue','mint','purple','silver'],t(['Тема','Мята','Фиолетовый','Серебро'],['Theme','Mint','Purple','Silver']))
 colors.classList.add('colors')
 for(const [i,b] of [...colors.children].entries())b.style.setProperty('--dot',['#388dff','#30cfac','#af80fc','#adb6c6'][i])
 look.append($('color').closest('.row'))
 for(const id of ['resetColor','color'])$(id).addEventListener(id==='color'?'change':'click',render)
 group(look,'visual',t('Визуализация','Visualizer'),['ribbon','wave','bars','dots','line','off'],t(['Ленты','Волна','Спектр','Частицы','Линия','Выкл.'],['Ribbon','Wave','Bars','Dots','Line','Off']))
 group(look,'fps',t('Анимация волны','Wave motion'),[0,30,60],t(['Выкл.','30 FPS','60 FPS'],['Off','30 FPS','60 FPS']))
 group(look,'eco',t('Эко-режим','Eco mode'),[false,true],t(['Выкл.','Вкл.'],['Off','On']))
 group(sound,'curve',t('Регулировка','Volume curve'),['ear','linear'],t(['На слух','Линейная'],['Perceptual','Linear']))
 sound.append(make('p','',t('«На слух» даёт более заметное изменение громкости. В линейном режиме 200% удваивают амплитуду сигнала.','Perceptual mode makes volume changes more noticeable. Linear mode doubles amplitude at 200%.')))
 group(sound,'max',t('Максимум','Maximum'),[150,200,300,400,500,600],[150,200,300,400,500,600].map(x=>x+'%'))
 sound.append(make('p','',t('Начни со 100%. Увеличивай постепенно. На громких записях усиление может вызвать искажения.','Start at 100%. Raise gradually. Loud recordings may distort.')))
 group(sound,'limit',t('Ограничитель пиков','Limiter'),['on','boost','off'],t(['Всегда','Выше 100%','Выкл.'],['Always','Above 100%','Off']))
 group(sound,'fade',t('Плавное выключение','Mute fade'),[0,200,400,800,1500],[0,200,400,800,1500].map(n=>n+t(' мс',' ms')))
 group(sound,'step',t('Шаг колеса','Wheel step'),[1,2,5,10,25])
 group(sound,'duck',t('В игре оставить','Game volume'),[15,25,35,50,70],[15,25,35,50,70].map(n=>n+'%'))
 group(sound,'smart',t('Умная шкала','Smart slider'),[true,false],t(['Вкл.','Выкл.'],['On','Off']))
 group(panel,'width',t('Ширина панели, px','Popup width, px'),[400,440,480,520,560])
 group(panel,'lang',t('Язык','Language'),['ru','en'],['Русский','English'])
 panel.append(make('h3','',t('Порядок блоков','Block order')))
 const order=config.personal.order||['visual','volume','modes'],box=make('div','sort')
 panel.append(box)
 function sort(){
   box.replaceChildren()
   order.forEach((key,i)=>{
     const row=make('div','row')
     row.append(make('b','',({visual:t('Визуализация','Visualizer'),volume:t('Шкала громкости','Volume slider'),modes:t('Режимы','Modes')})[key]))
     for(const n of [-1,1]){
       const b=make('button','',n<0?'↑':'↓')
       b.title=n<0?t('Выше','Move up'):t('Ниже','Move down')
       b.disabled=!order[i+n]
       b.onclick=()=>{order.splice(i,1);order.splice(i+n,0,key);config.personal.order=order;sort();save()}
       row.append(b)
     }
     box.append(row)
   })
 }
 setupKeys49(keys,make);sort();render();pickers()
}
function setupKeys49(box,make){
 const labels={
  'pulse-mute':t('Выключить или вернуть звук','Mute or restore'),
  'pulse-dim':t('Тише в пять раз или вернуть','Dim or restore'),
  'pulse-up':t('Увеличить громкость микшера','Raise mixer volume'),
  'pulse-down':t('Уменьшить громкость микшера','Lower mixer volume')
 }
 const list=make('div',''),edit=make('button','',t('Изменить сочетания в Chrome ↗','Edit shortcuts in Chrome ↗'))
 box.append(make('h3','',t('Горячие клавиши','Keyboard shortcuts')),make('p','',t('Клавиши управляют общей громкостью подключённых вкладок обычного окна. Для игры выбери глобальное действие в Chrome.','Shortcuts affect connected tabs in regular windows. For gaming, set scope to Global in Chrome.')),list,edit)
 async function refreshKeys(){
   const cmds=await chrome.commands?.getAll()||[]
   list.replaceChildren()
   for(const [id,name] of Object.entries(labels)){
     const row=make('div','setting')
     row.append(make('b','',name),make('kbd','',cmds.find(x=>x.name===id)?.shortcut||t('Не назначено','Unassigned')))
     list.append(row)
   }
 }
 edit.onclick=()=>chrome.tabs.create({url:'chrome://extensions/shortcuts'})
 window.addEventListener('focus',refreshKeys)
 refreshKeys()
 const toggle=make('input',''),label=make('label','setting')
 toggle.type='checkbox';toggle.checked=true;toggle.disabled=true
 label.append(make('span','',t('Предложить оставить отзыв после удаления','Offer feedback after uninstall')),toggle)
 box.append(make('h3','',t('Обратная связь','Feedback')),label,make('p','',t('Откроется страница Pulse на GitHub Pages. Оценка и текст публикуются только после подтверждения в GitHub.','Opens Pulse on GitHub Pages. The rating and message are only published after confirmation on GitHub.')))
 chrome.storage.local.get('feedback49').then(d=>{toggle.checked=d.feedback49!==false;toggle.disabled=false})
 toggle.onchange=async()=>{
   try{await chrome.storage.local.set({feedback49:toggle.checked});note(t('Сохранено','Saved'))}
   catch{toggle.checked=!toggle.checked;note(t('Ошибка записи','Save failed'))}
 }
}
