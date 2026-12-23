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
const saved=structuredClone(data)
const entry=saved.profiles['example.org']
entry.variants={Evening:{...entry,vol:20,kind:'music',speed:'slow',amount:65}}
entry.last='Evening'
saved.personal.sites['example.org']={step:5,panel:'eq',cap:100}
assert.equal(check(saved).profiles['example.org'].variants.Evening.amount,65)
for(const patch of [{amount:101},{speed:'instant'},{kind:'other'},{vol:-1}]){
 const invalid=structuredClone(saved)
 Object.assign(invalid.profiles['example.org'].variants.Evening,patch)
 assert.throws(()=>check(invalid),/invalid/)
}
const tone=saved.profiles['example.org'].variants.Evening
assert.equal(check(saved).profiles['example.org'].variants.Evening.dialog,0)
Object.assign(tone,{space:55,dialog:45})
assert.equal(check(saved).profiles['example.org'].variants.Evening.space,55)
for(const p of [{dialog:-1},{dialog:101},{space:'50'},{space:120}]){
 const copy=structuredClone(saved)
 Object.assign(copy.profiles['example.org'].variants.Evening,p)
 assert.throws(()=>check(copy),/invalid/)
}
