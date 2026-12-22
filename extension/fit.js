// P3 codes encode four choices, not user or device identifiers.
function pulseRecipe(d,c,t,p){
 const base=[
  [1,1,0,0,-1,0,0,1,1,0],
  [-3,-2,-1,0,0,1,2,1,0,-1],
  [-2,-1,0,0,0,1,1,1,0,0],
  [-2,-1,0,1,0,1,2,2,0,0]
 ][c]
 const amount=[.55,1,1.35][p]
 const shape=[[0,0,0,0,0,0,0,0,0,0],[2,2,1,0,0,0,0,0,0,0],[-1,-1,-1,0,0,1,1,1,0,-1]][t]
 const eq=base.map((n,i)=>Math.round((n+shape[i])*amount))
 const fx=[
   [0,21,12,8][c]+[0,0,25][t],
   [6,0,4,0][c]+[0,32,0][t]+(d===1?5:0),
   (d?4:16)+[9,0,5,14][c],
   (d?4:11)+(t===2?6:0),
   0
 ].map(n=>Math.round(n*amount))
 return {eq,fx,mode:'custom',amount:100,stable:false,kind:['music','speech','auto','auto'][c],speed:'normal',strength:2,balance:0,mono:false}
}
function readPulseCode(text){
 const m=String(text).trim().toUpperCase().match(/^(?:P3[- ]?)?([12])([1-4])([1-3])([1-3])$/)
 return m?m.slice(1).map(x=>Number(x)-1):null
}
function pulseCode(choices){return 'P3-'+choices.map(x=>x+1).join('')}
