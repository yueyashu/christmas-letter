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
 const asset=name=>new URL(name,vendor).href
 let stream,model,timer,busy=false,last='',streak=0,version=0,loading,position=null
 function label(text,active=false){
   button.querySelector('span').textContent=text;button.classList.toggle('active',active)
 }
 function stop(){
   version++;clearTimeout(timer)
   if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()})
   stream=null;video.srcObject=null;camera.hidden=true;busy=false;last='';streak=0;position=null
   label('开启手势')
 }
 function process(run){
   if(run!==version||!stream)return
   try{
     if(video.readyState>=2&&!$('dialog').open&&!document.hidden){
       const result=model.detectForVideo(video,performance.now())
       const points=result.landmarks[0]
       const hand=points?classify(result.worldLandmarks?.[0]||points):''
       streak=last===hand?streak+1:1;last=hand
       signal.textContent=!points?'请将手放入画面':hand==='open'?'张手 · 烟花':hand==='fist'?'握拳 · 聚合':'挥动手指转动树'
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
 async function loadModel(){
   if(!window.Vision)await new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src=asset('vision_bundle.js')
     s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('手势脚本加载失败'))};document.head.append(s)
   })
   const files=await Vision.FilesetResolver.forVisionTasks(vendor.href.slice(0,-1))
   return Vision.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:asset('hand.task')},runningMode:'VIDEO',numHands:1})
 }
 function failure(e,stage){
   if(e.name==='NotAllowedError'||e.name==='SecurityError')return '未获摄像头权限，请在浏览器设置中允许，或点按树身'
   if(e.name==='NotFoundError')return '未找到摄像头，请改用点按操作'
   if(e.name==='NotReadableError')return '摄像头可能被占用，关闭其他相机应用后重试'
   return stage==='model'?'手势模型加载失败，请检查网络，或换系统浏览器打开':'无法启动相机，请用系统浏览器打开或点按树身'
 }
 async function start(){
   if(busy||stream)return stop()
   if(!window.isSecureContext)return notify('摄像头需要 HTTPS 安全网址，请使用正式链接')
   if(!navigator.mediaDevices?.getUserMedia)return notify('当前浏览器不支持摄像头，请从右上角选择浏览器打开')
   const run=++version
   busy=true;label('授权中…',true)
   let stage='camera'
   try{
     const capture=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}},audio:false})
     if(run!==version){capture.getTracks().forEach(t=>t.stop());return}
     stream=capture
     stream.getVideoTracks()[0].onended=()=>{if(run===version)stop()}
     camera.hidden=false;signal.textContent='正在开启摄像头'
     video.muted=true;video.playsInline=true;video.srcObject=stream
     await video.play()
     if(run!==version)return
     stage='model';label('取消加载',true)
     signal.textContent='加载手势模型中…'
     if(!model){
       if(!loading)loading=loadModel().finally(()=>{loading=null})
       const result=await loading
       if(run!==version){
         if(!busy&&result!==model)result.close()
         return
       }
       model=result
     }
     if(document.hidden)return stop()
     busy=false;label('关闭手势',true);process(run)
   }catch(e){
     if(run!==version)return
     stop();notify(failure(e,stage))
   }
 }
 addEventListener('pagehide',stop)
 // Some permission sheets temporarily hide the document while getUserMedia is pending.
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stop()})
 return {start,stop,get active(){return busy||!!stream}}
}
