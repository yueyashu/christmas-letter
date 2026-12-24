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
   const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
   const c=surface(Math.max(1,Math.round(img.naturalWidth*ratio)),Math.max(1,Math.round(img.naturalHeight*ratio)))
   c.fillStyle='#fff7e7';c.fillRect(0,0,c.canvas.width,c.canvas.height)
   c.imageSmoothingQuality='high'
   c.drawImage(img,0,0,c.canvas.width,c.canvas.height)
   return c.canvas.toDataURL('image/jpeg',.94)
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
   const art=strokes.length?canvas.toDataURL(base?'image/jpeg':'image/png',.94):photo
   apply({art,photo:photo||'',strokes});back()
 }
 replay()
}

// A QR holds only a few kilobytes. Prefer the largest legible thumbnail
// within the actual link budget, retaining medium error correction when possible.
function illustratedLink(data,base,picture){
 if(!picture)return letterURL(data,base)
 let smallest=''
 for(const side of [640,480,384,320,256,224,192,176,160,144,128,112,96,84,72,60,48,36]){
   const ratio=Math.min(1,side/Math.max(picture.width,picture.height))
   const c=surface(Math.max(1,Math.round(picture.width*ratio)),Math.max(1,Math.round(picture.height*ratio)))
   c.imageSmoothingQuality='high'
   c.drawImage(picture,0,0,c.canvas.width,c.canvas.height)
   for(const quality of [.84,.63,.46,.32,.24]){
     let art=c.canvas.toDataURL('image/webp',quality)
     if(!art.startsWith('data:image/webp;'))art=c.canvas.toDataURL('image/jpeg',quality)
     if(art.length>4200){if(quality===.84&&art.length>25000)break;continue}
     const link=letterURL({...data,art},base)
     if(link.length<=2260)return link
     if(!smallest||link.length<smallest.length)smallest=link
   }
   if(side<=128&&smallest&&smallest.length<=2840)return smallest
 }
 return smallest
}
function imageFile(src,filename){
 const bytes=Uint8Array.from(atob(src.split(',')[1]),ch=>ch.charCodeAt(0))
 return new File([bytes],filename,{type:'image/png'})
}
function setupSave(img,save,filename='圣诞来信.png'){
 const mobile=/iPhone|iPod|iPad|Android|MicroMessenger/i.test(navigator.userAgent)||navigator.maxTouchPoints>1
 let file,canShare=false
 if(mobile&&navigator.share&&navigator.canShare)try{
   file=imageFile(img.src,filename)
   canShare=navigator.canShare({files:[file]})
 }catch{}
 const note=$('#shareNote'),label=mobile?'保存到相册':save.textContent
 function zoom(){
   const panel=$('#panel')
   panel.classList.toggle('enlarged')
   if(panel.classList.contains('enlarged')){
     save.textContent='返回'
     note.textContent='长按上方图片，选择「保存图片」或「添加到照片」'
   }else{
     save.textContent=label
     note.textContent=hint
   }
 }
 const hint=note.textContent
 img.onclick=zoom
 save.textContent=label
 save.onclick=async()=>{
   if($('#panel').classList.contains('enlarged'))return zoom()
   if(mobile){
     if(!canShare)return zoom()
     try{await navigator.share({files:[file]})}
     catch(err){if(err.name!=='AbortError'&&img.isConnected)zoom()}
   }else{
     const a=document.createElement('a')
     a.href=img.src;a.download=filename
     document.body.append(a);a.click();a.remove()
   }
 }
 save.disabled=false
}

function letterPicture(data){
 const frame=document.createElement('figure')
 frame.className='artFrame'
 frame.innerHTML='<button type="button" aria-label="放大查看插图"><img class="letterArt" alt="随信插图"></button><small></small>'
 const img=frame.querySelector('img'),caption=frame.querySelector('small')
 img.src=data.art
 frame.querySelector('button').onclick=()=>{
   const box=document.createElement('dialog')
   box.className='lightbox'
   box.setAttribute('aria-label','查看插图')
   box.innerHTML='<div class="photoView"><img alt="随信插图"></div><button type="button" class="circle closePhoto" aria-label="返回信件">'+icon('X')+'</button>'
   const view=box.querySelector('.photoView'),full=view.querySelector('img')
   full.src=img.src
   full.onclick=e=>{
     const rect=full.getBoundingClientRect()
     if(view.classList.toggle('zoomed')){
       view.scrollLeft=(e.clientX-rect.left)/rect.width*full.clientWidth-view.clientWidth/2
       view.scrollTop=(e.clientY-rect.top)/rect.height*full.clientHeight-view.clientHeight/2
     }
   }
   view.onclick=e=>{if(e.target===view)box.close()}
   box.querySelector('button').onclick=()=>box.close()
   box.onclose=()=>box.remove()
   document.body.append(box)
   box.showModal()
 }
 caption.textContent='轻点放大'
 return frame
}

// Separate, local-only letter for sending as an original image when offline.
async function savePaper(data){
 const src=await loadPicture(data.art)
 const [,base,tone,accent]=papers[data.paper]
 // The QR dialog has no .paper element. Resolve the selected CSS font in either dialog.
 const sample=document.createElement('span')
 sample.style.fontFamily=fonts[data.font][1]
 sample.hidden=true
 panel.append(sample)
 const family=getComputedStyle(sample).fontFamily
 sample.remove()
 const weight=data.bold?'700':'400'
 const wrap=(ctx,text,max)=>{
   const lines=[]
   for(const para of text.split('\n')){
     let row=''
     for(const ch of para){
       if(ctx.measureText(row+ch).width>max&&row){lines.push(row);row=''}
       row+=ch
     }
     lines.push(row)
   }
   return lines
 }
 const font=(data.font===4?'italic ':'')+weight+' 59px '+family
 const metrics=surface(1,1)
 metrics.font=font
 const lines=data.body.trim()?wrap(metrics,data.body.trim().replace(/\n{4,}/g,'\n\n\n'),1500):[]
 const scale=Math.min(1,1600/src.width,1600/src.height)
 const w=Math.round(src.width*scale),h=Math.round(src.height*scale)
 const total=780+lines.length*98+h
 if(total>15000)throw Error('信纸太长，请减少换行后再保存')
 const ratio=Math.min(1,7550/total)
 const c=surface(Math.round(1920*ratio),Math.round(total*ratio))
 c.scale(ratio,ratio)
 c.fillStyle=base;c.fillRect(0,0,1920,total)
 c.strokeStyle=accent
 for(const pad of [40,56]){
   c.lineWidth=pad===40?4:1.5
   c.strokeRect(pad,pad,1920-2*pad,total-2*pad)
 }
 c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=accent;c.font='italic 112px Pen, cursive'
 c.fillText('Merry Christmas',960,186,1500)
 c.fillStyle=tone;c.font=font;c.textAlign=data.center?'center':'left'
 const x=data.center?960:192
 if(data.to.trim())c.fillText(data.to.trim(),x,356,1500)
 let y=476
 for(const line of lines){c.fillText(line,x,y,1500);y+=98}
 c.fillStyle='#fffaf0';c.shadowBlur=26;c.shadowColor='#14162936'
 c.fillRect(944-w/2,y-16,w+32,h+32)
 c.shadowBlur=0;c.drawImage(src,960-w/2,y,w,h)
 c.fillStyle=tone;c.textAlign='right';c.fillText(data.from.trim(),1728,total-175,1500)
 c.textAlign='center';c.fillStyle=accent;c.font='64px serif';c.fillText('♡',960,total-108)
 const image=c.canvas.toDataURL('image/png')
 if(image.length<32)throw Error('图片生成失败，请缩短正文')
 return image
}
async function paperPreview(data,button,back=()=>showLetter(data,true)){
 button.disabled=true
 try{
   const image=await savePaper(data)
   if(!button.isConnected||!panel.open)return
   modal('高清信纸','<div class="poster"><img alt="高清信纸"></div><p id="shareNote">长按保存信纸，微信发送时请勾选「原图」。</p><div class="actions"><button class="outline" id="edit">返回</button><button class="gold" id="save">保存信纸</button></div>',false,'sharing')
   const img=$('.poster img')
   img.src=image
   $('#edit').onclick=back
   setupSave(img,$('#save'),'高清信纸.png')
 }catch(e){if(button.isConnected)$('.error').textContent=e.message}
 finally{button.disabled=false}
}
