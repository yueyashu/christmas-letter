// Native audio keeps the playback session on phones. Never open a second player.
function startMusic(){
 const track=document.getElementById('soundtrack')
 const button=document.getElementById('musicToggle')
 const listen=document.getElementById('listen')
 const hint=document.getElementById('hint'),original=hint.textContent
 const manualPause=startupMusic?.()
 if(!track.hasAttribute('src')){
   let song
   if(location.hash){
     try{song=readPayload(location.hash).song}catch{button.hidden=true;return}
   }
   track.src='./song-0'+(song||randomSong())+'.m4a'
 }
 const url=track.src
 const triggers=['WeixinJSBridgeReady','touchend','pointerup','click','keydown']
 let paused=!!manualPause,started=false,attempt=0,message=original
 let timer,watchdog,warming,transfer,blobURL,retried=false
 function show(text){
   if(hint.textContent===message)hint.textContent=message=text
 }
 function state(name,label,prompt=''){
   clearTimeout(timer)
   clearTimeout(watchdog)
   button.dataset.state=name
   button.title=label
   button.setAttribute('aria-label',label)
   listen.hidden=!prompt
   if(prompt)listen.querySelector('span').textContent=prompt
   show(original)
 }
 function blocked(){
   state('paused','播放音乐','轻点开启音乐')
   // Some mobile browsers fetch only metadata until a tap. Prepare the same
   // recording while idle, and never replace an active or user-paused stream.
   if(warming||blobURL||started||track.readyState>=2||navigator.connection?.saveData)return
   warming=setTimeout(async()=>{
     if(paused||started||!track.paused||track.readyState>=2)return
     try{
       transfer=new AbortController()
       const response=await fetch(url,{priority:'high',signal:transfer.signal})
       if(response.status!==200||!response.headers.get('Content-Type')?.startsWith('audio/'))return
       const blob=await response.blob()
       if(!blob.size||started||paused||!track.paused||track.readyState>=2||button.dataset.state!=='paused')return
       blobURL=URL.createObjectURL(blob)
       track.src=blobURL
       track.load()
     }catch{} // Leave the native URL in place for the first tap.
     finally{transfer=null}
   },200)
 }
 function playing(){
   if(track.paused||paused||track.currentTime<=0||track.readyState<2)return
   if(!started)transfer?.abort()
   started=true
   if(button.dataset.state!=='playing')state('playing','暂停音乐')
 }
 function failed(){
   if(!paused)state('error','重新加载音乐','音乐未加载，点此重试')
 }
 function loading(){
   state('loading','正在加载音乐，点击暂停')
   const at=track.currentTime
   timer=setTimeout(()=>show('背景音乐加载中…'),650)
   watchdog=setTimeout(()=>{
     if(paused||document.hidden)return
     if(track.currentTime>at&&!track.paused){playing();return}
     if(track.paused){blocked();return}
     if(!retried&&!started&&track.readyState<2){
       retried=true
       play(true)
     }else state('loading','重新播放音乐','轻点播放音乐')
   },3500)
 }
 async function play(reset=false){
   const current=++attempt
   paused=false
   try{
     try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
     track.muted=false
     if(track.error||reset){
       if(blobURL){
         track.src=url
         URL.revokeObjectURL(blobURL)
         blobURL=null
       }
       track.load()
     }
     loading()
     await track.play()
     if(current===attempt)playing()
   }catch(err){
     if(current!==attempt||paused)return
     if(err.name==='NotAllowedError'||err.name==='AbortError')blocked()
     else failed()
   }
 }
 function auto(event){
   if(paused||document.hidden||button.contains(event.target)||listen.contains(event.target))return
   if(!started&&(track.paused||track.error||track.currentTime===0))play()
 }
 function toggle(){
   if(track.paused||track.error||!listen.hidden){play(!listen.hidden&&!track.paused);return}
   paused=true
   transfer?.abort()
   ++attempt
   track.pause()
   state('paused','播放音乐')
 }
 button.onclick=toggle
 listen.onclick=()=>play(!track.paused)
 for(const event of triggers)document.addEventListener(event,auto,true)
 track.addEventListener('playing',playing)
 track.addEventListener('timeupdate',playing)
 track.addEventListener('pause',()=>{
   if(track.paused&&!paused&&!track.error&&!document.hidden)blocked()
 })
 track.addEventListener('waiting',()=>{
   if(!paused&&!track.paused)loading()
 })
 track.addEventListener('error',failed)
 window.addEventListener('online',()=>{
   if(!document.hidden&&!paused&&track.error)play(true)
 })
 function foreground(){
   if(document.hidden||paused)return
   if(track.paused||track.error||!started)play()
   else playing()
 }
 document.addEventListener('visibilitychange',foreground)
 window.addEventListener('pageshow',e=>{if(e.persisted)foreground()})
 if(paused||document.hidden)state('paused','播放音乐')
 else if(track.paused||track.error)play()
 else if(track.currentTime>0&&track.readyState>=2)playing()
 else loading()
}
startMusic()
