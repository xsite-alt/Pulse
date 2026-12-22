const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/../extension/visual.js','utf8')
const ctx={prefs:undefined,personal:undefined,siteView:undefined}
vm.runInNewContext(src,ctx)
for(const patch of [{},{prefs:{visual:'wave'}},{personal:{hidden:[]}}]){
 Object.assign(ctx,patch)
 assert.doesNotThrow(()=>ctx.wave())
}
console.log('Early wave calls ignored')
