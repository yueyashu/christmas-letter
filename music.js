function playSoundtrack(track){
 if(!track?.getAttribute('src'))return
 const triggers=['WeixinJSBridgeReady','click','touchend','keydown','pointerup','visibilitychange']
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 track.muted=false
 const hint=document.getElementById('hint'),original=hint.textContent
 let message=original,started=false
 function show(text){
   if(hint.textContent===message)hint.textContent=message=text
 }
 const timer=setTimeout(()=>show('背景音乐加载中…'),650)
 function disarm(){
   clearTimeout(timer)
   show(original)
   started=true
   for(const event of triggers)document.removeEventListener(event,attempt,true)
 }
 function attempt(){
   if(started||document.hidden)return
   track.play().then(disarm,err=>{
     if(started||err.name==='AbortError')return
     clearTimeout(timer)
     if(err.name==='NotAllowedError')show('轻触画面听音乐  ·  点信封拆信')
     else{
       disarm()
       show('音乐未能加载，点右上角「？」重试')
       setTimeout(()=>show(original),4000)
     }
   })
 }
 for(const event of triggers)document.addEventListener(event,attempt,true)
 attempt()
}
function startMusic(){
 const track=document.getElementById('soundtrack')
 // Older QR codes only carry the song inside the compressed letter.
 if(!track.hasAttribute('src')){
   let song
   if(location.hash){
     try{song=readPayload(location.hash).song}catch{return}
   }
   track.src='./song-0'+(song||randomSong())+'.m4a'
 }
 playSoundtrack(track)
}
startMusic()
