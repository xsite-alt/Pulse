const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const ctx={URL}
vm.runInNewContext(['common','personal','fit'].map(n=>fs.readFileSync(__dirname+'/../extension/'+n+'.js','utf8')).join('\n'),ctx)
const seen=new Set()
for(let d=0;d<2;d++)for(let c=0;c<4;c++)for(let t=0;t<3;t++)for(let p=0;p<3;p++){
 const choice=[d,c,t,p],code=ctx.pulseCode(choice),tone=ctx.pulseRecipe(...choice)
 seen.add(code)
 assert.deepEqual([...ctx.readPulseCode(code)],choice)
 assert.deepEqual([...ctx.readPulseCode(code.slice(3))],choice)
 ctx.validateSnapshot({app:'Pulse',schema:1,prefs:{},profiles:{},personal:{color:'',sites:{},hidden:[],stars:['@Pulse '+code]},library:{['Pulse '+code]:tone}})
}
assert.equal(seen.size,72)
for(const invalid of ['P3-1110','P3-1541','3111','11111','','P2-1111'])assert.equal(ctx.readPulseCode(invalid),null)
console.log('72 setup codes and preset imports OK')
