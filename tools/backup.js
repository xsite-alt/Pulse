// Store original extension files in a portable ZIP. Only known file names are included.
function archivePulse(files){
 const local=[],central=[]
 let offset=0,count=0
 const block=n=>new DataView(new ArrayBuffer(n))
 const put=(d,k,v)=>d.setUint32(k,v,true)
 const short=(d,k,v)=>d.setUint16(k,v,true)
 const table=Uint32Array.from({length:256},(_,i)=>{
   for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0)
   return i
 })
 for(const [name,bytes] of Object.entries(files)){
   if(!bytes)continue
   const path=new TextEncoder().encode('Pulse/'+name)
   let crc=0xffffffff
   for(const byte of bytes)crc=table[(crc^byte)&255]^(crc>>>8)
   const l=block(30),c=block(46)
   put(l,0,0x04034b50);short(l,4,20);short(l,6,0x800);short(l,12,33)
   put(l,14,crc^0xffffffff);put(l,18,bytes.length);put(l,22,bytes.length);short(l,26,path.length)
   put(c,0,0x02014b50);short(c,4,20)
   new Uint8Array(c.buffer).set(new Uint8Array(l.buffer,4,26),6)
   put(c,42,offset)
   local.push(l.buffer,path,bytes);central.push(c.buffer,path)
   offset+=30+path.length+bytes.length;count++
 }
 const end=block(22)
 put(end,0,0x06054b50);short(end,8,count);short(end,10,count)
 put(end,12,central.reduce((n,item)=>n+item.byteLength,0));put(end,16,offset)
 return new Blob([...local,...central,end.buffer],{type:'application/zip'})
}
let backupUrl
function prepareBackup(files,version){
 if(backupUrl)URL.revokeObjectURL(backupUrl)
 backupUrl=null
 const a=$('backupZip')
 a.hidden=true
 if(!files||!Object.values(files).some(Boolean))return
 backupUrl=URL.createObjectURL(archivePulse(files))
 a.href=backupUrl
 a.download='Pulse-backup-'+(version||'recovery')+'.zip'
 a.hidden=false
}
