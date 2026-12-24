// Only these release-pinned files can become executable URLs. Version each
// cache entry separately so an interrupted download never loses its siblings.
const handFiles=[
 ['vision_bundle.js',156424,'245ac2d460ffe5aacc2d84fcb86a615bda69f98fb30eda9e69c14b108dc04da6'],
 ['vision_wasm_internal.js',336883,'6923fb81cd329cc178bf6431810b075a5318ed82d4727ed0c14b99b4657159bb'],
 ['vision_wasm_internal.wasm',14754812,'f576c8eb51efd419e700b13c5802cfb9df1d150e1ada442a73eb1194bb2683e3'],
 ['hand.task',7819105,'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1']
]
async function downloadHandFile(url,size,signal,progress,refresh){
 const abort=new AbortController()
 let timeout
 const cancel=()=>abort.abort()
 const reset=()=>{clearTimeout(timeout);timeout=setTimeout(cancel,20000)}
 signal.addEventListener('abort',cancel,{once:true})
 try{
   signal.throwIfAborted?.()
   reset()
   const response=await fetch(url,{signal:abort.signal,cache:refresh?'reload':'force-cache',priority:'high'})
   if(!response.ok)throw Error('HTTP '+response.status)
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
async function loadHandFiles(vendor,signal,report){
 let cache
 try{cache=await caches.open('christmas-letter-hand-v1')}catch{}
 const total=handFiles.reduce((n,f)=>n+f[1],0)
 const bytes=handFiles.map(()=>0)
 return Promise.all(handFiles.map(async([name,size,hash],i)=>{
   const url=new URL(name,vendor).href,key=url+'?v='+hash
   function update(n){
     bytes[i]=n
     report(Math.min(99,Math.floor(100*bytes.reduce((a,b)=>a+b,0)/total)))
   }
   async function valid(data){
     if(data.length!==size)return false
     const digest=await crypto.subtle.digest('SHA-256',data)
     return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===hash
   }
   if(cache)try{
     const hit=await cache.match(key)
     if(hit){
       const data=new Uint8Array(await hit.arrayBuffer())
       if(await valid(data)){update(size);return data}
       await cache.delete(key)
     }
   }catch{}
   for(let attempt=0;attempt<2;attempt++){
     if(signal.aborted)throw Error('取消')
     try{
       const data=await downloadHandFile(url,size,signal,update,attempt>0)
       if(!await valid(data))throw Error('文件版本不符')
       update(size)
       if(cache)cache.put(key,new Response(data)).catch(()=>{})
       return data
     }catch(e){
       if(signal.aborted||attempt===1)throw e
       update(0)
     }
   }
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
   if(loading)return loading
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
 addEventListener('pagehide',stop)
 // Some permission sheets temporarily hide the document while getUserMedia is pending.
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stop()})
 return {start,stop,prepare,get active(){return busy||!!stream}}
}
