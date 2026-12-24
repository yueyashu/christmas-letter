// Only these release-pinned files can become executable URLs. Version each
// cache entry separately so an interrupted download never loses its siblings.
const handFiles=[
 ['vision_bundle.js',156424,'245ac2d460ffe5aacc2d84fcb86a615bda69f98fb30eda9e69c14b108dc04da6'],
 ['vision_wasm_internal.js',336883,'6923fb81cd329cc178bf6431810b075a5318ed82d4727ed0c14b99b4657159bb'],
 ['vision_wasm_internal.wasm',14754812,'f576c8eb51efd419e700b13c5802cfb9df1d150e1ada442a73eb1194bb2683e3'],
 ['hand.task',7819105,'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1']
]
// One MiB blocks let a slow request switch routes without losing the other blocks.
const blockSize=1024*1024
const modelBlocks=[
 '481a1c7d49ae6082c3657f70db34324960e840ad0c0915d865c92dcf389c3390',
 '48fe1349b5d871f21f79268b1b0187cde02ae17bf83dc81681465d4edf637376',
 '02003745bfec6e1d15fda690aa16fad032e35918244b3e1ac02e19cc7f440da1',
 '61e6e8cffe9fde3f7e6f78abbc802f216e52f1962d48ee79c2b5049715398b93',
 'ae0c8ab964f91206d178fce13a059f7bdaf8fed2b6a760a5eafbeabe2989a9eb',
 'b1546156df957ed488ef90cf51d39528b52ed721923513742cc7a4b356a794b9',
 '26f5268f4b23459b2351b613eb5d762cc734a6d023761587b409b5324c20e386',
 '694766d1a4472672c2b2f9901bea00b1e30c30d2709a826cf3c59b20c81185a3'
]
async function verified(bytes,size,hash){
 if(bytes.length!==size)throw Error('资源不完整')
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('文件版本不符')
 return bytes
}
async function cachedBytes(cache,key,size,hash){
 if(!cache)return
 try{
   const hit=await cache.match(key)
   if(hit)return await verified(new Uint8Array(await hit.arrayBuffer()),size,hash)
 }catch{await cache.delete(key).catch(()=>{})}
}
async function downloadHandFile(url,size,signal,progress,range,refresh){
 const abort=new AbortController()
 let timeout
 const cancel=()=>abort.abort()
 const reset=()=>{clearTimeout(timeout);timeout=setTimeout(cancel,15000)}
 signal.addEventListener('abort',cancel,{once:true})
 try{
   if(signal.aborted)throw Error('取消')
   reset()
   const response=await fetch(url,{
     signal:abort.signal,cache:range?'no-store':refresh?'reload':'force-cache',priority:'high',
     credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
     headers:range?{Range:range}:{}
   })
   if(response.status!==(range?206:200)){cancel();throw Error('HTTP '+response.status)}
   if(!response.body?.getReader)return new Uint8Array(await response.arrayBuffer())
   const reader=response.body.getReader(),data=new Uint8Array(size)
   let offset=0
   while(true){
     const {value,done}=await reader.read()
     if(done)break
     if(offset+value.length>size){cancel();throw Error('文件过大')}
     data.set(value,offset);offset+=value.length
     progress(offset);reset()
   }
   if(offset!==size)throw Error('资源不完整')
   return data
 }finally{
   clearTimeout(timeout)
   signal.removeEventListener('abort',cancel)
 }
}
// Start the backup only on failure or low throughput. Never accept an unverified winner.
function fastest(sources,signal,progress,delay,size=0){
 return new Promise((resolve,reject)=>{
   const group=new AbortController()
   let next=0,pending=0,best=0,timer
   function finish(){
     clearTimeout(timer)
     signal.removeEventListener('abort',cancel)
     group.abort()
   }
   function cancel(){finish();reject(Error('取消'))}
   function update(n){
     if(!group.signal.aborted&&n>best){best=n;progress(n)}
   }
   function launch(){
     if(group.signal.aborted||next===sources.length)return
     const source=sources[next++]
     pending++
     source(group.signal,update).then(data=>{
       finish();resolve(data)
     },err=>{
       pending--
       if(group.signal.aborted)return
       if(next<sources.length){clearTimeout(timer);launch()}
       else if(!pending){finish();reject(err)}
     })
   }
   if(signal.aborted)return cancel()
   signal.addEventListener('abort',cancel,{once:true})
   if(delay&&!navigator.connection?.saveData){
     let previous=0
     function check(){
       // Start a backup if at this rate more than 8 seconds remain.
       // Streaming WASM can still be far too slow even with steady progress.
       const received=best-previous
       if(received<delay*130||(size-best)*delay>received*8000)return launch()
       previous=best
       timer=setTimeout(check,delay)
     }
     timer=setTimeout(check,delay)
   }
   launch()
 })
}
function sourceFor(url,size,hash,range,refresh=false){
 return async (signal,progress)=>verified(await downloadHandFile(url,size,signal,progress,range,refresh),size,hash)
}
async function loadBlocks(size,cache,key,signal,progress){
 const data=new Uint8Array(size),counts=modelBlocks.map(()=>0)
 const raw='https://raw.githubusercontent.com/yueyashu/christmas-letter/main/vendor/hand.task'
 const edge='https://fastly.jsdelivr.net/gh/yueyashu/christmas-letter@main/vendor/hand.task'
 let preferred
 async function load(i){
   const hash=modelBlocks[i]
   const start=i*blockSize,length=Math.min(blockSize,size-start)
   const range='bytes='+start+'-'+(start+length-1)
   const partKey=key+'&block='+i
   function update(n){counts[i]=n;progress(counts.reduce((a,b)=>a+b,0))}
   let block=await cachedBytes(cache,partKey,length,hash)
   if(!block){
     const primary=preferred||(i%2?edge:raw)
     const routes=[primary,primary===raw?edge:raw]
     const sources=routes.map(path=>async(s,p)=>{
       const bytes=await sourceFor(path,length,hash,range)(s,p)
       if(!s.aborted)preferred=path
       return bytes
     })
     block=await fastest(sources,signal,update,2200)
     if(cache)cache.put(partKey,new Response(block)).catch(()=>{})
   }
   data.set(block,start);update(length)
 }
 let index=0
 async function worker(){
   while(index<modelBlocks.length&&!signal.aborted)await load(index++)
 }
 await Promise.all(Array.from({length:6},worker))
 return data
}
async function loadHandFiles(vendor,signal,report){
 let cache
 try{cache=await caches.open('christmas-letter-hand-v1')}catch{}
 const total=handFiles.reduce((n,f)=>n+f[1],0)
 const bytes=handFiles.map(()=>0)
 const online=vendor.href==='https://yueyashu.github.io/christmas-letter/vendor/'
 const mirror='https://registry.npmmirror.com/@mediapipe/tasks-vision/1.4.0/files/'
 return Promise.all(handFiles.map(async([name,size,hash],i)=>{
   const url=new URL(name,vendor).href,key=url+'?v='+hash
   function update(n){
     bytes[i]=n
     report(Math.min(99,Math.floor(100*bytes.reduce((a,b)=>a+b,0)/total)))
   }
   const hit=await cachedBytes(cache,key,size,hash)
   if(hit){update(size);return hit}
   const origin=sourceFor(url,size,hash)
   let sources=[origin,sourceFor(url,size,hash,null,true)],delay=0
   if(online&&name==='hand.task'){
     sources=[
       async(s,p)=>verified(await loadBlocks(size,cache,key,s,p),size,hash),
       sourceFor('https://cdn.jsdelivr.net/gh/yueyashu/christmas-letter@main/vendor/hand.task',size,hash),
       origin
     ]
     delay=3000
   }else if(online){
     sources=[sourceFor(mirror+(name==='vision_bundle.js'?'':'wasm/')+name,size,hash),origin]
     delay=2400
   }
   const data=await fastest(sources,signal,update,delay,size)
   update(size)
   if(cache)cache.put(key,new Response(data)).then(()=>{
     if(online&&name==='hand.task')return Promise.all(modelBlocks.map((_,j)=>cache.delete(key+'&block='+j)))
   }).catch(()=>{})
   return data
 }))
}
async function createHandModel([bundle,loader,wasm,model]){
 const urls=[]
 function source(bytes,type='text/javascript'){
   const url=URL.createObjectURL(new Blob([bytes],{type}))
   urls.push(url)
   return url
 }
 try{
   if(!window.Vision)await new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src=source(bundle)
     s.onload=()=>{s.remove();resolve()};s.onerror=()=>{s.remove();reject(Error('手势脚本加载失败'))}
     document.head.append(s)
   })
   const files={wasmLoaderPath:source(loader),wasmBinaryPath:source(wasm,'application/wasm')}
   return await Vision.HandLandmarker.createFromOptions(files,{
     baseOptions:{modelAssetBuffer:model},runningMode:'VIDEO',numHands:1
   })
 }finally{urls.forEach(url=>URL.revokeObjectURL(url))}
}
// During a cold download, look for three separated fingers above or below
// a compact palm. Sample the centre of the preview, with no fixed skin colour.
function quickHands(){
 const side=96,mid=side/2
 const frame=document.createElement('canvas')
 frame.width=frame.height=side
 const ctx=frame.getContext('2d',{willReadFrequently:true})
 const mask=new Uint8Array(side*side)
 let lastOpen=null,opened=0
 return (video,now)=>{
   const w=video.videoWidth,h=video.videoHeight,d=Math.min(w,h)
   if(!d)return ''
   ctx.drawImage(video,(w-d)/2,(h-d)/2,d,d,0,0,side,side)
   const rgb=ctx.getImageData(0,0,side,side).data
   let red=0,green=0,blue=0
   for(let y=mid-5;y<mid+5;y++)for(let x=mid-5;x<mid+5;x++){
     const k=4*(y*side+x)
     red+=rgb[k];green+=rgb[k+1];blue+=rgb[k+2]
   }
   red/=100;green/=100;blue/=100
   if(green<15||green>240)return ''
   for(let i=0;i<mask.length;i++){
     const r=rgb[i*4]-red,g=rgb[i*4+1]-green,b=rgb[i*4+2]-blue
     mask[i]=Math.abs(r-g)+Math.abs(b-g)<43&&Math.abs(g)<92?1:0
   }
   let palm=0,solid=0,split=0,emptyTop=0,emptyBottom=0
   for(let y=0;y<side;y++){
     const row=y*side
     let fingers=0,count=0,width=0,widest=0
     for(let x=0;x<=side;x++){
       if(x<side&&(mask[row+x]||(x>0&&x<side-1&&mask[row+x-1]&&mask[row+x+1]))){
         width++;count++
       }else if(width){
         if(width>=3&&width<=15)fingers++
         widest=Math.max(widest,width)
         width=0
       }
     }
     if(y<mid-10||y>mid+10){
       if(fingers>=3&&fingers<=5&&count>=12&&count<=72&&widest<23)split++
       if(count<8){if(y<mid)emptyTop++;else emptyBottom++}
     }else{
       if(widest>=15&&widest<=70&&count-widest<12&&mask[row+mid])solid++
       palm+=count
     }
   }
   if(solid<8||palm>1420)return ''
   if(split>=5){
     lastOpen=[red,green,blue];opened=now
     return 'open'
   }
   // Only accept a fist following a similar open palm. A face or blank wall
   // cannot independently fire the close gesture.
   if(lastOpen&&now-opened<15000&&split<2&&solid>=13&&Math.max(emptyTop,emptyBottom)>=7&&
      Math.abs(red-green-lastOpen[0]+lastOpen[1])+Math.abs(blue-green-lastOpen[2]+lastOpen[1])<55)return 'fist'
   return ''
 }
}
function classify(hand){
 const dist=(a,b)=>Math.hypot(hand[a].x-hand[b].x,hand[a].y-hand[b].y,hand[a].z-hand[b].z)
 const extended=[8,12,16,20].filter(i=>dist(i,0)>dist(i-2,0)*1.15&&dist(i,i-3)>dist(i-2,i-3)*1.5).length
 if(extended>=3)return 'open'
 if(extended===0&&[8,12,16,20].every(i=>dist(i,0)<dist(i-2,0)*1.2))return 'fist'
 return ''
}
function trackHands(onGesture,notify,turn){
 const camera=$('#camera'),video=$('video'),button=$('#gesture'),signal=$('#signal')
 const vendor=new URL('./vendor/',document.baseURI)
 let controller,loadStatus,quick
 let stream,model,timer,busy=false,last='',streak=0,version=0,loading,position=null
 function label(text,active=false){
   button.querySelector('span').textContent=text;button.classList.toggle('active',active)
 }
 function stop(){
   version++;clearTimeout(timer)
   controller?.abort();controller=null;loading=null
   if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()})
   stream=null;quick=null;video.srcObject=null;camera.hidden=true;busy=false;last='';streak=0;position=null
   label('开启手势')
 }
 function process(run){
   if(run!==version||!stream)return
   try{
     if(video.readyState>=2&&!$('dialog').open&&!document.hidden){
       const now=performance.now()
       const result=model?.detectForVideo(video,now)
       const points=result?.landmarks[0]
       let hand=''
       if(model){
         if(points)hand=classify(result.worldLandmarks?.[0]||points)
         signal.textContent=!points?'请将手放入画面':hand==='open'?'张手 · 烟花':hand==='fist'?'握拳 · 聚合':'挥动手指转动树'
       }else{
         quick??=quickHands()
         hand=quick(video,now)
         const tip=hand==='open'?'张手 · 烟花':hand==='fist'?'握拳 · 聚合':'请将手掌放在中央'
         signal.textContent=tip+'\n'+loadStatus
       }
       streak=last===hand?streak+1:1;last=hand
       if(hand&&streak===3)onGesture(hand==='open')
       if(points&&hand===''){
         const x=points[9].x,delta=position===null?0:position-x
         if(Math.abs(delta)>.009&&Math.abs(delta)<.22)turn(delta*4)
         position=x
       }else position=null
     }
     timer=setTimeout(()=>process(run),95)
   }catch{stop();notify('识别中断，请重试或轻点树身')}
 }
 function prepare(){
   if(model){
     const hint=$('#loadHands')
     if(hint)hint.textContent='手势已就绪'
     return Promise.resolve(model)
   }
   if(loading){
     const hint=$('#loadHands')
     if(hint)hint.textContent=loadStatus
     return loading
   }
   const request=controller=new AbortController()
   const status=text=>{
     if(controller!==request)return
     loadStatus=text
     const hint=$('#loadHands')
     if(hint)hint.textContent=text
   }
   status('准备手势识别…')
   let previous=-1
   loading=loadHandFiles(vendor,request.signal,n=>{
     if(n===previous)return
     previous=n;status('完整模型 '+n+'%')
   }).then(async data=>{
     if(request.signal.aborted)return
     status('正在启动识别…')
     const result=await createHandModel(data)
     if(request.signal.aborted){result.close();return}
     model=result;quick=null;last='';streak=0;status('手势已就绪')
     return result
   }).catch(()=>{
     if(!request.signal.aborted){
       status('简易模式 · 可重试')
       request.abort()
     }
     return null
   }).finally(()=>{
     if(controller===request){controller=null;loading=null}
   })
   return loading
 }
 function failure(e){
   if(e.name==='NotAllowedError'||e.name==='SecurityError')return '未获摄像头权限，请在浏览器设置中允许，或点按树身'
   if(e.name==='NotFoundError')return '未找到摄像头，请改用点按操作'
   if(e.name==='NotReadableError')return '摄像头可能被占用，关闭其他相机应用后重试'
   return '无法启动相机，请用系统浏览器打开或点按树身'
 }
 async function start(){
   if(busy||stream)return stop()
   if(!window.isSecureContext)return notify('摄像头需要 HTTPS 安全网址，请使用正式链接')
   if(!navigator.mediaDevices?.getUserMedia)return notify('当前浏览器不支持摄像头，请从右上角选择浏览器打开')
   const run=++version
   busy=true;label('授权中…',true)
   prepare()
   try{
     const capture=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}},audio:false})
     if(run!==version){capture.getTracks().forEach(t=>t.stop());return}
     stream=capture
     stream.getVideoTracks()[0].onended=()=>{if(run===version)stop()}
     camera.hidden=false;signal.textContent='正在开启摄像头'
     video.muted=true;video.playsInline=true;video.srcObject=stream
     await video.play()
     if(run!==version)return
     if(document.hidden)return stop()
     busy=false;label('关闭手势',true);process(run)
   }catch(e){
     if(run!==version)return
     stop();notify(failure(e))
   }
 }
 // Warm only the public tree on desktop or known Wi-Fi. No camera prompt,
 // letter links, metered mobile networks or hidden tabs during warmup.
 if(vendor.href==='https://yueyashu.github.io/christmas-letter/vendor/'&&!location.hash){
   const connection=navigator.connection
   const wifi=connection?.type==='wifi'||/NetType\/WIFI/i.test(navigator.userAgent)
   const desktop=matchMedia('(hover: hover) and (pointer: fine)').matches
   if((wifi||desktop)&&navigator.mediaDevices?.getUserMedia){
     const initialVersion=version
     function warm(retries){
       if(version!==initialVersion||loading||model||document.hidden||location.hash||connection?.saveData||
          connection?.type==='cellular'||/^(slow-2g|2g|3g)$/.test(connection?.effectiveType))return
       // Leave the connection to the soundtrack until the first audio buffer is ready.
       const track=$('#soundtrack')
       if(retries&&track&&!track.error&&track.readyState<3){
         setTimeout(()=>warm(retries-1),750)
         return
       }
       prepare()
     }
     setTimeout(()=>warm(6),1500)
   }
 }
 addEventListener('pagehide',stop)
 // Some permission sheets temporarily hide the document while getUserMedia is pending.
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stop()})
 return {start,stop,prepare,get active(){return busy||!!stream}}
}
