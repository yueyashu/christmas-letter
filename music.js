// Keep the button in sync with the player, including system pauses and buffering.
function playSoundtrack(track,button){
 const hint=document.getElementById('hint'),original=hint.textContent
 const triggers=['WeixinJSBridgeReady','click','touchend','keydown','pointerup','visibilitychange']
 let message=original,timer,attempt=0
 function show(text){
   if(hint.textContent===message)hint.textContent=message=text
 }
 function state(name,label){
   button.dataset.state=name
   button.title=label
   button.setAttribute('aria-label',label)
   clearTimeout(timer)
   show(original)
   if(name==='loading')timer=setTimeout(()=>show('背景音乐加载中…'),650)
   if(name==='error')show('音乐加载失败，点音符重试')
 }
 function stopAuto(){
   for(const event of triggers)document.removeEventListener(event,auto,true)
 }
 function playing(){
   if(track.paused)return
   stopAuto()
   state('playing','暂停音乐')
 }
 function failed(){
   stopAuto()
   state('error','重新加载音乐')
 }
 async function play(){
   const current=++attempt
   try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
   track.muted=false
   if(track.error)track.load()
   state('loading','正在加载音乐，点击暂停')
   try{
     await track.play()
     if(current===attempt)playing()
   }catch(err){
     if(current!==attempt||err.name==='AbortError')return
     if(err.name==='NotAllowedError'){
       state('paused','播放音乐')
       show('轻触画面听音乐  ·  点信封拆信')
     }else failed()
   }
 }
 function auto(event){
   // A tap on the button must never trigger both autoplay and the toggle.
   if(document.hidden||button.contains(event.target))return
   play()
 }
 button.onclick=()=>{
   stopAuto()
   if(track.paused||track.error)play()
   else{
     ++attempt
     track.pause()
     state('paused','播放音乐')
   }
 }
 track.addEventListener('playing',playing)
 track.addEventListener('pause',()=>{
   if(track.paused&&!track.error)state('paused','播放音乐')
 })
 track.addEventListener('waiting',()=>{
   if(!track.paused)state('loading','正在加载音乐，点击暂停')
 })
 track.addEventListener('error',failed)
 for(const event of triggers)document.addEventListener(event,auto,true)
 if(!document.hidden)play()
 else state('paused','播放音乐')
}
function startMusic(){
 const track=document.getElementById('soundtrack')
 const button=document.getElementById('musicToggle')
 // Older QR codes only carry the song inside the compressed letter.
 if(!track.hasAttribute('src')){
   let song
   if(location.hash){
     try{song=readPayload(location.hash).song}catch{button.hidden=true;return}
   }
   track.src='./song-0'+(song||randomSong())+'.m4a'
 }
 playSoundtrack(track,button)
}
startMusic()
