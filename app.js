const panel=$('#panel'),content=$('#content')
let noteTimer
function notify(text){
 $('#toast').textContent=text;clearTimeout(noteTimer)
 noteTimer=setTimeout(()=>$('#toast').textContent='',3800)
}
const writeButton=$('#write')
function restoreReply(){
 if(writeButton.parentElement===panel)$('.tools').append(writeButton)
}
panel.addEventListener('close',restoreReply)
function modal(title,html,wide=false,style=''){
 restoreReply()
 panel.classList.remove('read','sharing','gesture-help','sketching','enlarged');panel.classList.toggle('wide',wide)
 if(style)panel.classList.add(style)
 content.innerHTML='<h2></h2>'+html+'<div role="alert" class="error"></div>'
 $('h2').textContent=title;panel.scrollTop=0
 if(!panel.open)panel.showModal()
}
function closePanel(){panel.close()}
$('.close').onclick=closePanel
panel.onclick=e=>{
 const box=panel.getBoundingClientRect()
 if(e.target===panel&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))closePanel()
}
const tree=winter($('#world'),()=>showLetter(incoming||example,false))
const hands=trackHands(tree.burst,notify,tree.turn)
const papers=[
 ['米色','#fff6e4','#344563','#ad6348'],['雪日便笺','#eff6fb','#2d4863','#7394b7'],
 ['牛皮纸明信片','#d4ae7a','#502f1b','#945b30'],['象牙烫金','#fffaf0','#583d22','#ce993b'],
 ['黑金','#19191c','#f9e9bd','#d1a65b'],['玫瑰蜡封','#fae0dd','#70273a','#b7536a'],['烛光红酒','#591627','#ffebc4','#dcad72']
]
const fonts=[
 ['奶糖手写','var(--hand)'],['冬日随笔','var(--ink)'],['软糖涂鸦','var(--hand)'],
 ['星光花体','Vibes, var(--hand)'],['倾斜手记','var(--ink)'],['圆珠笔记','var(--hand)']
]
const example={to:'亲爱的你，',body:'见字如面。\n\n把今晚的星光藏进这棵树里，等你来点亮。愿这个冬天，有人陪你看雪，也有人记得给你留一盏灯。\n\n圣诞快乐！',from:'远方的朋友',font:1,paper:0}
let incoming=null,draft={to:'',from:'',body:'',font:0,paper:0,bold:false,center:false}
function remember(key,val){
 try{sessionStorage.setItem('xmas.'+key,JSON.stringify(val))}catch{}
}
function recall(key){
 try{return JSON.parse(sessionStorage.getItem('xmas.'+key))}catch{return null}
}
function changeScene(i){
 tree.setScene(i);$('#scene span').textContent=scenes[i]
}
$('#scene').onclick=()=>{
 modal('选择场景','<div class="sceneGrid"></div>')
 scenes.forEach((name,i)=>{
   const b=document.createElement('button'),label=document.createElement('span')
   b.classList.toggle('chosen',i===tree.scene);label.textContent=name
   b.append(landscape(330,169,i),label);$('.sceneGrid').append(b)
   b.onclick=()=>{changeScene(i);closePanel()}
 })
}
$('#help').onclick=()=>{
 modal('怎么玩',`<p><strong>轻触</strong>点击树身放烟花，再点一次聚回树。左右拖动可以旋转。</p>
 <p><strong>手势</strong>开启摄像头后，张开手掌放烟花，握拳让粒子聚回树。</p>
 <p><strong>来信</strong>点树旁的信封拆信。写信前可以切换场景，对方打开链接就能看到你选的风景。</p>
 <p><strong>送信</strong>写好信，保存贺卡发给朋友。微信长按识别二维码就能拆信，每个人都能免费制作。</p>
 <div class="actions"><button class="outline" id="musicToggle"></button></div>`)
 const music=$('#soundtrack'),toggle=$('#musicToggle')
 const update=()=>{toggle.textContent=music.paused?'播放背景音乐':'暂停背景音乐'}
 update()
 toggle.onclick=async()=>{
   if(music.paused){
     try{await music.play()}catch{notify('请检查媒体音量或网络连接')}
   }else music.pause()
   update()
 }
}
$('#gesture').onclick=()=>{
 if(hands.active)return hands.stop()
 modal('手势控制','<p>简易模式下，手掌放在画面中央。张开五指放烟花，握拳聚回圣诞树。完整模型就绪后，左右移动食指还能旋转树。</p><p>摄像头画面只在本机识别。微信无法开启时，可从右上角选择在浏览器打开。</p><p id="loadHands">开启后加载完整模型，首次约 10 MB</p><div class="actions"><button class="gold" id="allow">'+icon('Camera')+'开启摄像头</button></div>',false,'gesture-help')
 // No camera access until the second tap. On data saver wait to fetch as well.
 if(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&!navigator.connection?.saveData)hands.prepare()
 panel.addEventListener('close',()=>{if(!hands.active)hands.stop()},{once:true})
 $('#allow').onclick=()=>{hands.start();closePanel()}
}
function randomSong(){
 return 1+Math.floor(Math.random()*8)
}
function playSoundtrack(track){
 if(!track?.getAttribute('src'))return
 const triggers=['WeixinJSBridgeReady','click','touchend','keydown','pointerup']
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 track.muted=false
 const hint=$('#hint'),original=hint.textContent
 const prompt='轻触画面听音乐  ·  点信封拆信'
 let started=false
 function disarm(){
   if(hint.textContent===prompt)hint.textContent=original
   started=true
   for(const event of triggers)document.removeEventListener(event,attempt,true)
 }
 function attempt(){
   if(started||document.hidden)return
   track.play().then(disarm,err=>{
     if(!started&&err.name==='NotAllowedError'&&hint.textContent===original)hint.textContent=prompt
     if(err.name!=='NotAllowedError'&&err.name!=='AbortError')disarm()
   })
 }
 for(const event of triggers)document.addEventListener(event,attempt,true)
 if(document.hidden)document.addEventListener('visibilitychange',attempt,{once:true})
 else attempt()
}
function startMusic(){
 const track=$('#soundtrack')
 const song=incoming?.song||randomSong()
 track.src='./song-0'+song+'.m4a'
 playSoundtrack(track)
}
function stylePaper(p){
 const el=$('.paper'),[,base,tone,accent]=papers[p.paper]
 for(const [name,val] of Object.entries({base,tone,accent}))el.style.setProperty('--'+name,val)
 Object.assign(el.style,{fontFamily:fonts[p.font][1],letterSpacing:['.02em','.08em','.13em','.055em','.04em','0'][p.font],webkitTextStroke:p.font===2?'.55px':p.font===5?'.28px':'0',fontStyle:p.font===4?'italic':'normal',fontWeight:p.bold?700:400,textAlign:p.center?'center':'left'})
}
function editor(){
 modal('写一封信',`<div class="paper"><input aria-label="收信人" maxlength="24" id="to" placeholder="亲爱的…"><textarea id="body" aria-label="正文" maxlength="1000" placeholder="把想对 Ta 说的话写在这里…"></textarea><input id="from" class="signature" maxlength="24" aria-label="署名" placeholder="你的署名"></div>
 ${artControls()}
 <div class="palette">${papers.map(([name,color])=>'<button type="button" title="'+name+'" aria-label="'+name+'" class="swatch" style="background:'+color+'"></button>').join('')}<span id="paperName"></span></div>
 <div class="format"><select aria-label="字体" id="font">${fonts.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
 <button id="bold" class="circle" aria-label="加粗">${icon('Bold')}</button><button class="circle" id="center" aria-label="居中">${icon('AlignCenter')}</button><small id="counter" class="muted"></small></div>
 <div class="actions"><button class="outline" id="preview">${icon('Eye')}预览</button><button class="gold" id="next">${icon('Send')}生成贺卡</button></div>`,true)
 function update(){
   stylePaper(draft)
   $('#paperName').textContent=papers[draft.paper][0]
   document.querySelectorAll('.swatch').forEach((el,i)=>el.classList.toggle('chosen',draft.paper===i))
   for(const field of ['bold','center'])$('#'+field).classList.toggle('active',draft[field])
   $('#counter').textContent=draft.body.length+' / 1000'
   remember('draft',draft)
 }
 for(const field of ['to','body','from','font']){
   const input=$('#'+field)
   input.value=draft[field];input.oninput=()=>{draft[field]=field==='font'?+input.value:input.value;update()}
 }
 for(const field of ['bold','center'])$('#'+field).onclick=()=>{draft[field]=!draft[field];update()}
 document.querySelectorAll('.swatch').forEach((el,i)=>el.onclick=()=>{draft.paper=i;update()})
 setupArt(draft,()=>remember('draft',draft),editor)
 update()
 function validate(fn){if(!draft.body.trim()&&!draft.art){$('.error').textContent='请写下祝福，或添加照片和涂鸦';$('#body').focus();return}fn()}
 $('#preview').onclick=()=>validate(()=>showLetter(draft,true))
 $('#next').onclick=()=>validate(prepare)
}
function showLetter(data,preview){
 modal(preview?'信件预览':incoming?'一封给你的信':'圣诞来信',`<article class="paper"><div class="ornament">Merry Christmas</div><div id="salute"></div><div class="message"></div><div class="signature"></div></article>
 <div class="actions">${preview?'<button class="outline" id="edit">返回修改</button><button id="send" class="gold">生成贺卡</button>':'<button id="done" class="gold">收好这封信</button>'}</div>`,true)
 panel.classList.add('read')
 const stamp=landscape(155,176,preview?tree.scene:(data.scene??1))
 stamp.className='stamp'
 const edge=document.createElement('div');edge.className='postmark';edge.append(stamp);$('.paper').append(edge)
 const heart=document.createElement('div');heart.className='heart';heart.textContent='♡'
 $('.paper').append(heart)
 stylePaper(data)
 $('#salute').textContent=data.to;$('.message').textContent=data.body;$('.signature').textContent=data.from
 if(data.art){
   const photo=new Image()
   photo.className='letterArt';photo.alt='随信插图';photo.src=data.art
   $('.message').after(photo)
   if(!data.body.trim())$('.message').hidden=true
 }
 if(preview){$('#edit').onclick=editor;$('#send').onclick=prepare}
 else {
   $('#done').onclick=closePanel
   if(incoming)panel.append(writeButton)
 }
}
async function prepare(){
 const data={...draft,scene:tree.scene,song:randomSong()}
 const base=new URL('./',location.href).href
 const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.protocol==='file:'
 modal('分享圣诞来信',`<div class="poster"></div>
   ${data.art?'<label class="cover"><input type="checkbox" id="cover" checked>封面展示清晰插图 · 信内为压缩小图</label>':''}
   <p id="shareNote"></p>
   <input class="full" id="link" aria-label="来信链接" readonly>
   <div class="actions"><button class="outline" id="edit">修改</button><button id="copy" class="outline" disabled>复制链接</button>
   <button class="gold" id="save" disabled>保存贺卡</button></div>`,false,'sharing')
 $('#edit').onclick=editor
 const poster=$('.poster'),save=$('#save'),note=$('#shareNote')
 note.textContent='正在准备贺卡…'
 try{
   const picture=data.art?await loadPicture(data.art):null
   if(!poster.isConnected)return
   const link=illustratedLink(data,base,picture)
   if(!link||link.length>7000)throw Error('请缩短正文，或换一张简单的图片')
   readPayload(new URL(link).hash)
   $('#link').value=link
   $('#copy').disabled=false
   $('#copy').onclick=e=>copy(link,e.currentTarget)
   if(link.length>2900){
     save.hidden=true
     if($('.cover'))$('.cover').hidden=true
     note.textContent='图片和正文超出一张二维码的容量，可复制链接或缩短正文。'
     return
   }
   const fonts=['Vibes','Card','Common','Xiaolai'].map((font,i)=>{
     if(!document.fonts||i===3&&document.fonts.check('40px Card,Common',data.to+data.from))return null
     return document.fonts.load('40px '+font,i===0?'Merry Christmas':'圣诞来信'+data.to+data.from)
   })
   await Promise.race([Promise.all(fonts).catch(()=>{}),new Promise(ok=>setTimeout(ok,1200))])
   if(!poster.isConnected)return
   const img=new Image();img.alt='圣诞来信二维码贺卡';poster.append(img)
   note.textContent=local?'仅供本机预览，转发请用正式网址制作。':
     /MicroMessenger/i.test(navigator.userAgent)?'长按图片保存到相册，发送时请勾选原图。':
     /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1?'在分享菜单选择「存储图像」，也可长按贺卡保存。':'点击图片放大，发给朋友时请选择原图。'
   function render(){
     img.src=drawPoster(link,data,local,$('#cover')?.checked?picture:null)
     setupSave(img,save)
   }
   if(picture)$('#cover').onchange=render
   render()
 }catch(e){
   if(!poster.isConnected)return
   note.textContent=''
   save.hidden=true
   $('.error').textContent='贺卡生成失败，请修改后重试。'+e.message
 }
}
writeButton.onclick=editor
$('#envelope').onclick=()=>tree.read(Array.from(incoming?.to||'圣诞快乐').slice(0,7).join(''))
function init(){
 draft=recall('draft')||draft
 if(!location.hash)return
 try{
   incoming=readPayload(location.hash)
   changeScene(incoming.scene)
   $('#dedication').textContent=incoming.to?'致 '+Array.from(incoming.to).slice(0,12).join(''):'有一封圣诞来信等你打开'
   writeButton.id='reply'
   writeButton.className='reply'
   writeButton.innerHTML=icon('Feather')+'我也写一封'
   $('.tools').append(writeButton)
   $('nav').classList.add('receiving')
 }catch{
   $('#envelope').hidden=true
   modal('没能拆开这封信','<p>链接不完整或使用了旧版格式，请让朋友重新发送。也可以直接制作自己的圣诞树。</p><div class="actions"><button id="create" class="gold">自己制作</button></div>')
   $('#create').onclick=()=>location.replace(new URL('./',location.href))
 }
}
addEventListener('hashchange',()=>location.reload())
init()
startMusic()
