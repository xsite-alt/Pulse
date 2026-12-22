const labels={
 'youtube.com':'YouTube','youtu.be':'YouTube','music.youtube.com':'YouTube Music','twitch.tv':'Twitch','spotify.com':'Spotify','chatgpt.com':'ChatGPT','discord.com':'Discord','netflix.com':'Netflix','soundcloud.com':'SoundCloud','tiktok.com':'TikTok','primevideo.com':'Prime Video','apple.com':'Apple','music.apple.com':'Apple Music','instagram.com':'Instagram','x.com':'X','google.com':'Google','meet.google.com':'Google Meet','facebook.com':'Facebook','telegram.org':'Telegram','reddit.com':'Reddit','github.com':'GitHub','vimeo.com':'Vimeo','max.com':'Max','megogo.net':'MEGOGO','kick.com':'Kick','disneyplus.com':'Disney+'
}
function brand(h){
 const parts=h.toLowerCase().replace(/^www\./,'').split('.')
 for(let k=0;k<parts.length-1;k++){
   const key=parts.slice(k).join('.')
   if(Object.hasOwn(labels,key))return labels[key]
 }
 const suffix=/^(co|com|org|net|gov)$/.test(parts.at(-2))&&parts.length>2
 const root=parts.at(suffix?-3:-2)||parts[0]||'Pulse'
 return root.replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase())
}
function icon(el,t){
 el.textContent=brand(host(t.url))[0]
 if(!chrome.runtime.getURL||!/^https?:/.test(t.url))return
 const img=new Image()
 img.alt=''
 img.onload=()=>el.replaceChildren(img)
 img.src=chrome.runtime.getURL('_favicon/')+'?pageUrl='+encodeURIComponent(t.url)+'&size=32'
}
const extraEQ={
 acoustic:[1,1,0,-1,-1,1,2,2,1,1],soft:[1,1,0,0,0,0,-1,-2,-3,-3],detail:[-2,-1,-1,0,0,1,2,2,1,0],
 music:[4,3,1,-1,-2,0,1,2,3,1],movie:[5,4,1,-2,-2,1,3,2,0,-1],
 games:[-5,-4,-2,0,1,3,5,3,1,-1],podcast:[-9,-7,-4,-2,0,2,4,1,-3,-5],
 electronic:[5,4,2,-2,-3,-1,1,3,4,2],hiphop:[6,5,1,-2,-1,2,3,0,-1,-2],
 chill:[2,3,2,1,0,-1,-2,-3,-4,-5],studio:[-1,0,0,-1,0,1,2,1,0,-1]
}
const moreEN={'Стабилизация':'Stabilize','Звук':'Sound','Баланс':'Balance','Центр':'Center','Сохранить':'Save','Применить':'Apply','Удалить':'Delete','Акцент':'Accent','Голубой':'Blue','Фиолетовый':'Violet','Мятный':'Mint','Серебристый':'Silver','Визуализация':'Visualizer','Волна':'Wave','Спектр':'Spectrum','Частицы':'Particles','Минимализм':'Minimal','Эко-режим':'Eco mode'}
let library,renderPicker
function soundPanel(){
 $('#stable').title=tr('Усиливает тихие фрагменты и приглушает громкие','Raises quiet passages and softens loud ones')
 $('#stable').onclick=()=>change({stable:!s.stable})
 $('#balance').oninput=e=>change({balance:+e.target.value})
 $('#center').onclick=()=>change({balance:0})
 $('#presetName').placeholder=tr('Название пресета','Preset name')
 Object.entries(extraEQ).slice(3,7).forEach(([mode,eq],i)=>{
   const b=button(tr(['Музыка','Кино','Игры','Подкаст'][i],['Music','Movies','Games','Podcast'][i]),()=>change({mode,eq,amount:100}))
   b.dataset.mode=mode
   $('#extra').append(b)
 })
 const picker=$('#myEQ')
 function render(name){
   const names=Object.keys(library)
   picker.replaceChildren(...names.map(n=>new Option(n,n)))
   if(name)picker.value=name
   if(!names.length)picker.add(new Option(tr('Нет пресетов','No presets'),''))
   picker.disabled=$('#applyEQ').disabled=$('#removeEQ').disabled=!names.length
 }
 $('#storeEQ').onclick=async()=>{
   const name=$('#presetName').value.trim()
   if(!goodName(name)){$('#presetName').focus();return}
   library[name]=toneOf(s)
   renderStars()
   await chrome.storage.local.set({library})
   $('#presetName').value=''
   render(name)
 }
 renderPicker=render
 $('#applyEQ').onclick=()=>change(toneOf(library[picker.value]))
 $('#removeEQ').onclick=async()=>{
   personal.stars=personal.stars.filter(k=>k!=='@'+picker.value)
   delete library[picker.value]
   await chrome.storage.local.set({personal});renderStars()
   await chrome.storage.local.set({library});render()
 }
 render()
}
