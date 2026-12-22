const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=n=>fs.readFileSync(__dirname+'/../extension/'+n+'.js','utf8')
const {check,night,defaults}=vm.runInNewContext(src('common')+'\n'+src('personal')+'\n'+src('rack')+'\n;({check:validateSnapshot,night:nightParameters,defaults:initial()})',{URL})
const data={app:'Pulse',schema:1,prefs:{},profiles:{},personal:{stars:[],color:'',hidden:[],sites:{}},library:{demo:{mode:'custom',eq:Array(10).fill(0)}}}
assert.deepEqual([...check(data).library.demo.fx],[0,0,0,0,0])
for(const theme of ['midnight','carbon','silver','frost','graphite','arctic','lavender','oled']){
 data.prefs.theme=theme
 data.library.demo.fx=[0,34,67,100,45]
 const output=check(data)
 assert.equal(output.prefs.theme,theme)
 assert.deepEqual([...output.library.demo.fx],data.library.demo.fx)
}
for(const bad of [[0],[0,0,0,0,101],[0,0,-1,0,0],['0',0,0,0,0]]){
 data.library.demo.fx=bad
 assert.throws(()=>check(data),/invalid/)
}
assert(night(100).ratio>night(30).ratio)
assert(night(100).threshold<night(30).threshold)
console.log('Preset migration, ranges, themes and compression OK')
