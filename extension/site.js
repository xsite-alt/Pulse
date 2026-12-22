// Enable the local Chrome page only after a real user click on our site.
for(const openButton of document.querySelectorAll('#chromePage,#quickOpen'))
if(openButton&&window.top===window){
 openButton.hidden=false
 openButton.addEventListener('click',async e=>{
   if(!e.isTrusted)return
   const ok=await chrome.runtime.sendMessage({op:'extensions'}).catch(()=>false)
   if(!ok)openButton.textContent='Открой chrome://extensions вручную'
 })
}
const check=document.getElementById('detect')
if(check&&window.top===window){
 check.addEventListener('click',e=>{
   if(e.isTrusted)check.dataset.version=chrome.runtime.getManifest().version
 })
}
