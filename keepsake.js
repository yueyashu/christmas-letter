// Original photos stay on this device. Only the flattened picture travels with the card.
const inkPalette=[['胭脂红','#c33946'],['松绿','#126655'],['暖金','#edaa34'],['海蓝','#3465bc'],['墨色','#263449'],['雪白','#ffffff']]
function artControls(){
 return `<div class="artBar">
   <input type="file" id="choosePhoto" accept="image/*" hidden>
   <button type="button" class="artTool" id="photo">${icon('Image')}<span>添加照片</span></button>
   <button type="button" class="artTool" id="draw">${icon('PenLine')}<span>涂鸦</span></button>
   <button type="button" id="removeArt" hidden>移除插图</button>
 </div><div class="miniArt" hidden><img alt="信中插图"></div>`
}
function loadPicture(url){
 return new Promise((resolve,reject)=>{
   const img=new Image()
   img.onload=()=>resolve(img)
   img.onerror=()=>reject(Error('无法打开这张照片，请换成 JPG 或 PNG'))
   img.src=url
 })
}
async function choosePicture(file){
 if(!file||file.size>32*1024*1024)throw Error('请选择 32 MB 以内的照片')
 if(!/^image\/(jpeg|jpg|pjpeg|png|gif|webp|avif|heif|heic|bmp)$/i.test(file.type)&&!(file.type===''&&/\.(jpe?g|png|heic|webp)$/i.test(file.name)))throw Error('请选择照片文件')
 const url=URL.createObjectURL(file)
 try{
   const img=await loadPicture(url)
   const ratio=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight))
   const c=surface(Math.max(1,Math.round(img.naturalWidth*ratio)),Math.max(1,Math.round(img.naturalHeight*ratio)))
   c.fillStyle='#fff7e7';c.fillRect(0,0,c.canvas.width,c.canvas.height)
   c.drawImage(img,0,0,c.canvas.width,c.canvas.height)
   return c.canvas.toDataURL('image/jpeg',.88)
 }finally{URL.revokeObjectURL(url)}
}
function setupArt(draft,save,back){
 const bar=$('.artBar'),input=$('#choosePhoto'),box=$('.miniArt')
 function refresh(){
   const has=!!draft.art
   box.hidden=!has
   $('#removeArt').hidden=!has
   $('#photo span').textContent=has?'更换照片':'添加照片'
   $('#draw span').textContent=has?'编辑涂鸦':'涂鸦'
   if(has)box.querySelector('img').src=draft.art
   else box.querySelector('img').removeAttribute('src')
 }
 function apply(data){
   for(const k of ['art','photo','strokes'])delete draft[k]
   if(data)Object.assign(draft,data)
   save()
 }
 $('#removeArt').onclick=()=>{apply(null);refresh()}
 $('#photo').onclick=()=>input.click()
 input.onchange=async()=>{
   const file=input.files[0]
   input.value=''
   if(!file)return
   $('#photo').disabled=true
   try{
     const photo=await choosePicture(file)
     if(bar.isConnected&&panel.open)openSketch(photo,[],back,apply)
   }catch(e){if(bar.isConnected)$('.error').textContent=e.message}
   finally{if(bar.isConnected)$('#photo').disabled=false}
 }
 $('#draw').onclick=()=>openSketch(draft.photo,draft.strokes||[],back,apply)
 refresh()
}
async function openSketch(photo,original,back,apply){
 const slide=$('.artBar')
 let base
 try{if(photo)base=await loadPicture(photo)}catch(e){if(slide.isConnected)$('.error').textContent=e.message;return}
 if(!slide.isConnected||!panel.open)return
 modal(photo?'为照片画几笔':'画一张小卡片',`<div class="drawing">
   <div class="sketch"><canvas id="ink" aria-label="手写涂鸦画布"></canvas></div>
   <div class="pens">${inkPalette.map(([title,color],i)=>'<button class="pen" aria-label="'+title+'" title="'+title+'" style="background:'+color+'" aria-pressed="'+(i===0)+'"></button>').join('')}
     <button class="rubber" aria-pressed="false">橡皮</button></div>
   <div class="inkSettings"><label>笔触 <input aria-label="画笔粗细" id="size" type="range" min="3" max="48" value="12"></label>
     <button id="undo">撤销</button><button id="redo">重做</button><button id="clearInk">清空</button></div>
   <div class="actions"><button class="outline" id="cancelInk">取消</button>
   <button class="gold" id="keepInk">${icon('Check')}放入信中</button></div>
 </div>`,true,'sketching')
 const canvas=$('#ink'),ctx=canvas.getContext('2d')
 canvas.width=base?.naturalWidth||960;canvas.height=base?.naturalHeight||624
 const w=canvas.width,h=canvas.height
 const overlay=surface(w,h)
 canvas.style.aspectRatio=w+'/'+h
 const pens=Array.from(document.querySelectorAll('.pen,.rubber'))
 let strokes=original.slice(),redo=[],pen=0,active=null,pointer=null
 pens.forEach((button,i)=>button.onclick=()=>{
   pen=i;pens.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
 })
 function drawStroke(stroke,from=0){
   const {color,size,points}=stroke
   overlay.globalCompositeOperation=color?'source-over':'destination-out'
   overlay.lineWidth=size;overlay.lineJoin='round';overlay.lineCap='round'
   overlay.strokeStyle=color||'#000'
   overlay.beginPath()
   overlay.moveTo(...points[from])
   if(points.length===1)overlay.lineTo(points[0][0]+.01,points[0][1])
   else for(let i=from+1;i<points.length;i++)overlay.lineTo(...points[i])
   overlay.stroke()
 }
 function paint(){
   ctx.fillStyle='#fff7e7';ctx.fillRect(0,0,w,h)
   if(base)ctx.drawImage(base,0,0)
   ctx.drawImage(overlay.canvas,0,0)
   $('#undo').disabled=!strokes.length
   $('#redo').disabled=!redo.length
   $('#clearInk').disabled=!strokes.length
   $('#keepInk').disabled=!base&&!strokes.length
 }
 function replay(){
   overlay.clearRect(0,0,w,h)
   for(const s of strokes)drawStroke(s)
   paint()
 }
 function point(e){
   const rect=canvas.getBoundingClientRect()
   return [Math.round((e.clientX-rect.left)*w/rect.width),Math.round((e.clientY-rect.top)*h/rect.height)]
 }
 canvas.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return
   canvas.setPointerCapture(e.pointerId);pointer=e.pointerId
   const color=inkPalette[pen]?.[1]||null
   const size=Number($('#size').value)*Math.max(w,h)/960*(color?1:2.6)
   active={color,size,points:[point(e)]}
   strokes.push(active);redo=[]
   drawStroke(active);paint()
 }
 canvas.onpointermove=e=>{
   if(pointer!==e.pointerId)return
   const p=active.points,start=p.length-1
   const events=e.getCoalescedEvents?.()
   for(const event of events?.length?events:[e]){
     const next=point(event),prev=p[p.length-1]
     if(next[0]!==prev[0]||next[1]!==prev[1])p.push(next)
   }
   if(start<p.length-1){drawStroke(active,start);paint()}
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(pointer===e.pointerId){pointer=null;active=null;replay()}
 }
 $('#undo').onclick=()=>{if(pointer===null&&strokes.length){redo.push([strokes.pop()]);replay()}}
 $('#redo').onclick=()=>{if(pointer===null&&redo.length){strokes.push(...redo.pop());replay()}}
 $('#clearInk').onclick=()=>{if(pointer===null&&strokes.length){redo.push(strokes);strokes=[];replay()}}
 $('#cancelInk').onclick=back
 $('#keepInk').onclick=()=>{
   if(!base&&!overlay.getImageData(0,0,w,h).data.some((v,i)=>i%4===3&&v)){
     $('.error').textContent='画几笔再放入信中吧';return
   }
   const art=strokes.length?canvas.toDataURL(base?'image/jpeg':'image/png',.9):photo
   apply({art,photo:photo||'',strokes});back()
 }
 replay()
}

// Budget for the whole URL including the host, message, and QR error correction.
function illustratedLink(data,base,picture){
 if(!picture)return letterURL(data,base)
 let smallest=''
 for(const side of [256,192,152,128,104,88,72,60,48,36]){
   const ratio=Math.min(1,side/Math.max(picture.width,picture.height))
   const c=surface(Math.max(1,Math.round(picture.width*ratio)),Math.max(1,Math.round(picture.height*ratio)))
   c.imageSmoothingQuality='high'
   c.drawImage(picture,0,0,c.canvas.width,c.canvas.height)
   for(const quality of [.66,.38,.19]){
     let art=c.canvas.toDataURL('image/webp',quality)
     if(!art.startsWith('data:image/webp;'))art=c.canvas.toDataURL('image/jpeg',quality)
     const link=letterURL({...data,art},base)
     if(link.length<=1820)return link
     if(!smallest||link.length<smallest.length)smallest=link
   }
   if(side<=104&&smallest.length<=2220)return smallest
 }
 return smallest
}
function imageFile(src){
 const bytes=Uint8Array.from(atob(src.split(',')[1]),ch=>ch.charCodeAt(0))
 return new File([bytes],'圣诞来信.png',{type:'image/png'})
}
function setupSave(img,save){
 const mobile=/iPhone|iPod|iPad|Android|MicroMessenger/i.test(navigator.userAgent)||navigator.maxTouchPoints>1
 let file,canShare=false
 if(mobile&&navigator.share&&navigator.canShare)try{
   file=imageFile(img.src)
   canShare=navigator.canShare({files:[file]})
 }catch{}
 const note=$('#shareNote')
 function zoom(){
   const panel=$('#panel')
   panel.classList.toggle('enlarged')
   if(panel.classList.contains('enlarged')){
     save.textContent='返回'
     note.textContent='长按上方贺卡，选择「保存图片」或「添加到照片」'
   }else{
     save.textContent=mobile?'保存到相册':'保存贺卡'
     note.textContent=hint
   }
 }
 const hint=note.textContent
 img.onclick=zoom
 save.textContent=mobile?'保存到相册':'保存贺卡'
 save.onclick=async()=>{
   if($('#panel').classList.contains('enlarged'))return zoom()
   if(mobile){
     if(!canShare)return zoom()
     try{await navigator.share({files:[file]})}
     catch(err){if(err.name!=='AbortError'&&img.isConnected)zoom()}
   }else{
     const a=document.createElement('a')
     a.href=img.src;a.download='圣诞来信.png'
     document.body.append(a);a.click();a.remove()
   }
 }
 save.disabled=false
}
