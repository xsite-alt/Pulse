// Используем исходные select как модель. Длинные варианты открываются в отдельной панели.
function pickers(){
 const eng=document.documentElement.lang==='en'
 const dialog=document.createElement('dialog')
 dialog.className='chooser'
 const close=document.createElement('button')
 close.textContent='×';close.title=eng?'Close':'Закрыть';close.onclick=()=>dialog.close()
 const title=document.createElement('strong'),list=document.createElement('div')
 title.id='choiceTitle';dialog.setAttribute('aria-labelledby',title.id)
 dialog.append(close,title,list);document.body.append(dialog)
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
 for(const sel of document.querySelectorAll('select')){
   const btn=document.createElement('button')
   const label=sel.labels?.[0]?.firstChild?.textContent||sel.getAttribute('aria-label')||sel.title||(eng?'Choose':'Выбери вариант')
   btn.className='picker';btn.type='button';btn.setAttribute('aria-haspopup','dialog')
   sel.hidden=true;sel.after(btn)
   const sync=()=>{
     const text=sel.selectedOptions[0]?.textContent||'—'
     btn.textContent=text;btn.title=label+' · '+text;btn.setAttribute('aria-label',btn.title)
     btn.disabled=sel.disabled||!sel.options.length
   }
   sel.addEventListener('change',sync)
   new MutationObserver(sync).observe(sel,{attributes:true,childList:true,subtree:true,characterData:true})
   // Программная смена значения при загрузке профиля не создаёт событие change.
   const prop=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value')
   Object.defineProperty(sel,'value',{get:prop.get,set(v){prop.set.call(this,v);sync()}})
   btn.onclick=e=>{
     e.preventDefault()
     title.textContent=label
     list.replaceChildren()
     for(const opt of sel.options){
       if(opt.hidden||opt.disabled)continue
       const item=document.createElement('button')
       item.textContent=opt.textContent
       item.setAttribute('aria-pressed',opt.selected)
       item.onclick=()=>{dialog.close();sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}))}
       list.append(item)
     }
     dialog.showModal()
     list.querySelector('[aria-pressed=true]')?.focus()
   }
   sync()
 }
}
