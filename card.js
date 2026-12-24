// The letter travels with the fragment. No sender data is stored on the host.
function letterURL(data,base){
 const {to,body,from,paper,font,scene,bold,center}=data
 const payload=[to.trim(),body.trim(),from.trim(),paper,font,scene,!!bold,!!center]
 if(data.song||data.art)payload.push(data.song||1,data.art||'')
 const raw=JSON.stringify(payload)
 const zipped=fflate.zlibSync(new TextEncoder().encode(raw),{level:9})
 const tag=btoa(String.fromCharCode(...zipped)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return base+'#x1='+tag
}
function readPayload(hash){
 if(!/^#x1=[\w-]{4,7000}$/.test(hash))throw Error('这封信的链接不完整，请重新扫码。')
 const bytes=Uint8Array.from(atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const out=fflate.unzlibSync(bytes,{out:new Uint8Array(8192)})
 // Check the zlib checksum, including truncated QR images and incomplete pasted links.
 let a=1,b=0
 for(const x of out){a=(a+x)%65521;b=(b+a)%65521}
 if(new DataView(bytes.buffer).getUint32(bytes.length-4)!==65536*b+a)throw Error('内容不完整')
 const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out))
 const [to,body,from,paper,font,scene,bold,center,song,art]=data
 const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 if(!Array.isArray(data)||![8,10].includes(data.length)||![to,body,from].every(s=>typeof s==='string')||
   (!body.trim()&&!art)||body.length>1000||to.length>24||from.length>24||!index(paper,7)||!index(font,6)||!index(scene,6)||
   typeof bold!=='boolean'||typeof center!=='boolean')throw Error('信件格式错误')
 const letter={to,body,from,paper,font,scene,bold,center}
 if(data.length===10){
   if(!Number.isInteger(song)||song<1||song>8||typeof art!=='string'||art.length>4400||
      (art&&!/^data:image\/(?:webp|jpeg);base64,[a-zA-Z0-9+/]+={0,2}$/.test(art)))throw Error('插图或配乐格式错误')
   letter.song=song
   if(art)letter.art=art
 }
 return letter
}
function drawPoster(link,data,local,picture){
 const qr=new QRCode(0,link.length>2270?1:0)
 qr.addData(link);qr.make()
 const count=qr.getModuleCount()
 // Integer pixels per module and a white quiet zone on all four sides.
 const step=Math.max(5,Math.floor((link.length>800?1110:860)/(count+8))),side=(count+8)*step
 const qrSpace=Math.max(0,side-860)
 const extra=qrSpace+(picture?484:0)
 const c=surface(1320,1880+extra)
 const fill=c.createLinearGradient(0,0,530,1880+extra)
 fill.addColorStop(0,'#071226');fill.addColorStop(.48,'#11284b');fill.addColorStop(1,'#060e20')
 c.fillStyle=fill;c.fillRect(0,0,1320,1880+extra)
 glow(c,660,320,620,'#869bc3',.2)
 glow(c,660,380,350,'#ffbc60',.11)
 const rng=randomSource(1987)
 for(let i=0;i<410;i++){
   const x=62+rng()*1196,y=65+rng()*(1750+extra)
   c.fillStyle=i%3?'#dce9ff':'#ffe6ad'
   c.globalAlpha=.16+rng()*.58;c.beginPath();c.arc(x,y,rng()*2.6+.34,0,tau);c.fill()
 }
 c.globalAlpha=1
 for(const n of [42,60]){
   c.beginPath();c.roundRect(n,n,1320-2*n,1880+extra-2*n,52)
   c.lineWidth=n===42?2:1;c.strokeStyle=n===42?'#dfbb7abb':'#d9c19155';c.stroke()
 }
 function star(x,y,r){
   glow(c,x,y,r*2.42,'#ffbb65',.36)
   c.fillStyle='#ffdfa0';c.beginPath()
   for(let i=0;i<16;i++){
     const q=i*tau/16,v=r*(i%2?.18:i%4?.62:1)
     c.lineTo(x+Math.cos(q)*v,y+Math.sin(q)*v)
   }
   c.closePath();c.fill()
 }
 star(660,149,59);star(597,144,12);star(721,138,16);star(164,299,15);star(1156,299,15)
 function line(value,y,size,color,family='Card,Common,Xiaolai,cursive',max=1110){
   c.textBaseline='middle';c.textAlign='center';c.fillStyle=color
   c.font=size+'px '+family
   if(c.measureText(value).width>max)c.font=Math.floor(size*max/c.measureText(value).width)+'px '+family
   c.fillText(value,660,y,max)
 }
 line('Merry Christmas',305,135,'#ffebbf','Vibes,Pen,cursive',940)
 line('To  '+(data.to.trim()||'亲爱的你'),451,59,'#fffbf2')
 line('✧   '+scenes[data.scene]+'   ·   一封圣诞来信   ✧',539,36,'#d0dcee')
 if(picture){
   const scale=Math.min(992/picture.width,400/picture.height)
   const w=Math.round(picture.width*scale),h=Math.round(picture.height*scale)
   c.save();c.translate(660,820)
   c.fillStyle='#fff6df';c.fillRect(-w/2-12,-h/2-12,w+24,h+24)
   c.drawImage(picture,-w/2,-h/2,w,h)
   c.restore()
 }
 c.translate(0,extra-qrSpace/2)
 const left=Math.floor((1320-side)/2),top=Math.floor(1022-side/2)
 c.fillStyle='#fff';c.beginPath();c.roundRect(left-16,top-16,side+32,side+32,42);c.fill()
 c.fillStyle='#081326'
 for(let i=0;i<count;i++)for(let j=0;j<count;j++)if(qr.isDark(i,j))c.fillRect(left+(j+4)*step,top+(i+4)*step,step,step)
 c.translate(0,qrSpace/2)
 line(local?'本机预览 · 请勿转发':'微信长按或扫码，拆开你的圣诞来信',1530,46,'#ffdfa7')
 line(local?'发布后在正式网址制作贺卡':'圣诞来信  ·  '+new URL(link).hostname,1608,36,'#c3d2ea')
 star(375,1730,11);star(945,1730,11)
 line('From  '+(data.from.trim()||'想念你的人'),1730,44,'#ffefd0',undefined,520)
 return c.canvas.toDataURL('image/png')
}
