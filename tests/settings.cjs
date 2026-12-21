const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const src=name=>fs.readFileSync(__dirname+'/../extension/'+name+'.js','utf8')
const check=vm.runInNewContext(src('common')+'\n'+src('personal')+'\nvalidateSnapshot',{URL})
const data={app:'Pulse',schema:1,prefs:{},library:{},profiles:{'example.org':{vol:40,eq:Array(10).fill(0),mode:'flat'}},personal:{stars:['voice'],sites:{},color:'#ff8800',hidden:['ticks']}}
assert.equal(check(data).profiles['example.org'].vol,40)
for(const change of [x=>x.schema++,x=>x.personal.stars=['@missing'],x=>x.profiles['example.org'].eq[0]=13,x=>x.profiles['example.org'].vol=-1,x=>x.library=JSON.parse('{"__proto__":{}}'),x=>x.prefs.step=8]){
 const copy=structuredClone(data)
 change(copy)
 assert.throws(()=>check(copy),/invalid/)
}
console.log('Settings OK')
