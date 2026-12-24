const panel=$('#panel'),content=$('#content')
let noteTimer
function notify(text){
 $('#toast').textContent=text;clearTimeout(noteTimer)
 noteTimer=setTimeout(()=>$('#toast').textContent='',3800)
}
function modal(title,html,wide=false,style=''){
 panel.classList.remove('read','sharing','gesture-help');panel.classList.toggle('wide',wide)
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
$('#help').onclick=()=>modal('怎么玩',`<p><strong>轻触</strong>点击树身放烟花，再点一次聚回树。左右拖动可以旋转。</p>
 <p><strong>手势</strong>开启摄像头后，张开手掌放烟花，握拳让粒子聚回树。</p>
 <p><strong>来信</strong>点树旁的信封拆信。写信前可以切换场景，对方打开链接就能看到你选的风景。</p>
 <p><strong>送信</strong>写好信，保存贺卡发给朋友。微信长按识别二维码就能拆信，每个人都能免费制作。</p>`)
$('#gesture').onclick=()=>{
 if(hands.active)return hands.stop()
 modal('手势控制','<p>简易模式下，手掌放在画面中央。张开五指放烟花，握拳聚回圣诞树。完整模型就绪后，左右移动食指还能旋转树。</p><p>摄像头画面只在本机识别。微信无法开启时，可从右上角选择在浏览器打开。</p><p id="loadHands">开启后加载完整模型，首次约 10 MB</p><div class="actions"><button class="gold" id="allow">'+icon('Camera')+'开启摄像头</button></div>',false,'gesture-help')
 // No camera access until the second tap. On data saver wait to fetch as well.
 if(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&!navigator.connection?.saveData)hands.prepare()
 panel.addEventListener('close',()=>{if(!hands.active)hands.stop()},{once:true})
 $('#allow').onclick=()=>{hands.start();closePanel()}
}
let audio,loop
$('#audio').onclick=async()=>{
 const btn=$('#audio')
 if(audio){clearInterval(loop);audio.close();audio=null;btn.classList.remove('active');btn.setAttribute('aria-label','播放音乐');return}
 audio=new AudioContext()
 const melody=[67,72,72,74,72,71,69,69,69,74,74,76,74,72,71,67,67,76,76,77,76,74,72,69,67,69,74,71,72,0,0,0]
 let pos=0
 function play(){
   const n=melody[pos++%melody.length]
   if(!n)return
   for(const k of [1,2,3]){
     const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
     tone.frequency.value=440*2**((n-69)/12)*k
     gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.082/k**2,now+.012)
     gain.gain.exponentialRampToValueAtTime(.00001,now+1.36)
     tone.connect(gain).connect(audio.destination);tone.start(now);tone.stop(now+1.4)
   }
 }
 play();loop=setInterval(play,415);btn.classList.add('active');btn.setAttribute('aria-label','关闭音乐')
}
function stylePaper(p){
 const el=$('.paper'),[,base,tone,accent]=papers[p.paper]
 for(const [name,val] of Object.entries({base,tone,accent}))el.style.setProperty('--'+name,val)
 Object.assign(el.style,{fontFamily:fonts[p.font][1],letterSpacing:['.02em','.08em','.13em','.055em','.04em','0'][p.font],webkitTextStroke:p.font===2?'.55px':p.font===5?'.28px':'0',fontStyle:p.font===4?'italic':'normal',fontWeight:p.bold?700:400,textAlign:p.center?'center':'left'})
}
function editor(){
 modal('写一封信',`<div class="paper"><input aria-label="收信人" maxlength="24" id="to" placeholder="亲爱的…"><textarea id="body" aria-label="正文" maxlength="1000" placeholder="把想对 Ta 说的话写在这里…"></textarea><input id="from" class="signature" maxlength="24" aria-label="署名" placeholder="你的署名"></div>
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
 update()
 function validate(fn){if(!draft.body.trim()){$('.error').textContent='请写下信的正文';$('#body').focus();return}fn()}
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
 if(preview){$('#edit').onclick=editor;$('#send').onclick=prepare}
 else {
   $('#done').onclick=closePanel
   if(incoming){
     const write=document.createElement('button')
     write.className='outline';write.textContent='我也写一封';write.onclick=editor
     $('.actions').append(write)
   }
 }
}
function prepare(){
 const data={...draft,scene:tree.scene}
 const base=new URL('./',location.href).href
 const link=letterURL(data,base)
 const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.protocol==='file:'
 const tooLong=link.length>2900
 modal('分享圣诞来信',`<div class="poster"></div><p id="shareNote"></p>
   <input class="full" id="link" aria-label="来信链接" readonly>
   <div class="actions"><button class="outline" id="edit">修改</button><button id="copy" class="outline">复制链接</button>
   ${tooLong?'':'<button class="gold" id="save" disabled>保存贺卡</button>'}</div>`)
 panel.classList.add('sharing')
 $('#edit').onclick=editor
 $('#link').value=link
 $('#copy').onclick=e=>copy(link,e.currentTarget)
 $('#shareNote').textContent=local?'这是本机预览，朋友无法访问。请从正式网址制作贺卡。':'把图片发到微信，朋友长按识别二维码就能读信。拿到图片或链接的人都可以阅读。'
 if(tooLong){$('.error').textContent='这封信超出单个二维码的容量，可复制完整链接或缩短正文再生成贺卡。';return}
 if(link.length>1300)$('.error').textContent='这封信较长，建议发送原图并附上链接。'
 const img=new Image();img.alt='圣诞来信二维码贺卡';$('.poster').append(img)
 const save=$('#save')
 // A slow font download should never block saving a perfectly scannable card.
 const fontsReady=Promise.all(['Vibes','Card','Common','Xiaolai'].map((font,i)=>{
   if(!document.fonts||i===3&&document.fonts.check('40px Card,Common',data.to+data.from))return null
   return document.fonts.load('40px '+font,i===0?'Merry Christmas':'圣诞来信'+data.to+data.from)
 })).catch(()=>{})
 const fallback=setTimeout(render,1400)
 fontsReady.then(()=>{clearTimeout(fallback);render()})
 function render(){
   if(!img.isConnected)return
   try{
     img.src=drawPoster(link,data,local)
     save.disabled=false
     save.onclick=()=>{
       const a=document.createElement('a')
       a.href=img.src;a.download='圣诞来信.png'
       document.body.append(a);a.click();a.remove()
       $('#shareNote').textContent=local?'仅供本机预览，朋友无法访问。':'如果没有开始下载，请长按上方图片保存或直接转发。'
     }
   }catch{
     if(!save.disabled)return
     img.remove();save.remove()
     $('.error').textContent='图片生成失败，可以复制链接，或缩短正文重试。'
   }
 }
}
$('#write').onclick=editor
$('#envelope').onclick=()=>tree.read(Array.from(incoming?.to||'圣诞快乐').slice(0,7).join(''))
function init(){
 draft=recall('draft')||draft
 if(!location.hash)return
 try{
   incoming=readPayload(location.hash)
   changeScene(incoming.scene)
   $('#dedication').textContent=incoming.to?'致 '+Array.from(incoming.to).slice(0,12).join(''):'有一封圣诞来信等你打开'
   $('#write').innerHTML=icon('Feather')+'我也写一封'
 }catch{
   $('#envelope').hidden=true
   modal('没能拆开这封信','<p>链接不完整或使用了旧版格式，请让朋友重新发送。也可以直接制作自己的圣诞树。</p><div class="actions"><button id="create" class="gold">自己制作</button></div>')
   $('#create').onclick=()=>location.replace(new URL('./',location.href))
 }
}
addEventListener('hashchange',()=>location.reload())
init()
