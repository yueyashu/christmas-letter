// All scenery is painted once per viewport, with the snow and lights animated separately.
const scenes = ['星光森林','雪原小屋','巴黎','东京','纽约','海边']
const skies = [
  ['#071431','#1b325f','#d7acb6','#b8d7ff','#243b67'],
  ['#100e24','#45354c','#ba7665','#eed1b3','#292239'],
  ['#100e24','#282245','#ad6577','#e2ad96','#241a31'],
  ['#100a26','#372659','#935a9d','#f29aaa','#231736'],
  ['#060c21','#133653','#4a748b','#f0b77a','#13213a'],
  ['#040e21','#07304b','#198796','#8dd6cf','#031c31']
]
const tau = Math.PI*2
function randomSource(s) {
  return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
function surface(w,h,ratio=1) {
  const canvas=document.createElement('canvas')
  canvas.width=w*ratio; canvas.height=h*ratio
  const ctx=canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  return ctx
}
function glow(c,x,y,r,color,power=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.save();c.globalAlpha*=power;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function paintedScene(w,h,id,ratio) {
  const c=surface(w,h,ratio), rand=randomSource(1716+id)
  const [night,mid,edge,ice,ink]=skies[id], base=h*.745, u=Math.min(w/920,h/750)
  function fill(top,bottom,stops) {
    let g=c.createLinearGradient(0,top,0,bottom)
    stops.forEach(([p,col])=>g.addColorStop(p,col))
    c.fillStyle=g;c.fillRect(0,top,w,bottom-top)
  }
  function poly(color,...points){
    c.fillStyle=color;c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();c.fill()
  }
  function line(color,size,...points){
    c.strokeStyle=color;c.lineWidth=size;c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  fill(0,h,[[0,night],[.38,mid],[.579,id===0?'#53689a':mid],[.713,edge],[1,night]])
  glow(c,w*.51,h*.62,h*.51,ice,.064)
  // Seeded, multi-scale clouds keep the Milky Way soft at both phone and desktop sizes.
  const grid=Float32Array.from({length:65536},rand)
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    let u=x-i,v=y-j
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    const k=(256*j+i)&65535
    return (grid[k]*(1-u)+grid[(k+1)&65535]*u)*(1-v)+(grid[(k+256)&65535]*(1-u)+grid[(k+257)&65535]*u)*v
  }
  const nebula=surface(Math.ceil(Math.min(900,w)),Math.ceil(Math.min(650,base)))
  const nw=nebula.canvas.width,nh=nebula.canvas.height
  const img=nebula.createImageData(nw,nh)
  for(let j=0;j<nh;j++)for(let i=0;i<nw;i++){
    const x=i/nw,y=j/nh,xx=x*w/h*6,yy=y*6
    let a=0
    for(let k=1;k<80;k*=2)a+=(noise(xx*k,yy*k)-.5)/k**.69
    const d=y-.64+.76*x+.055*Math.sin(x*7)+.09*a
    const opacity=Math.exp(-d*d*22)*Math.max(0,.32+a)*.50
    const index=4*(j*nw+i)
    img.data.set([143+a*44,170+a*20,255,opacity*177],index)
  }
  nebula.putImageData(img,0,0)
  c.globalCompositeOperation='lighter';c.drawImage(nebula.canvas,0,0,w,base)
  for(let i=0;i<w*h/240;i++){
    const t=rand(),x=t*w,y=i%2?rand()*base:base*(.64-.76*t-.055*Math.sin(t*7)+(rand()+rand()-1)*.26)
    const a=rand()**6
    c.fillStyle=rand()>.15?'#c3d6ff':'#ffe3ad';c.globalAlpha=(.18+rand()*.7)*Math.min(1,2-y/base*2)
    c.beginPath();c.arc(x,y,.23+a*.88,0,tau);c.fill()
    if(a>.8)glow(c,x,y,4+rand()*7,'#91aff7',.32)
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  if(id<2){
    const mx=w*(w/h<.86?.145:.211),my=h*.275,mr=Math.min(w*.033,h*.023)
    glow(c,mx,my,mr*5.6,'#ffeac0',.18)
    c.save();c.translate(mx,my);c.rotate(-.55)
    c.fillStyle='#ffefc8';c.shadowBlur=14;c.shadowColor='#ffda88'
    c.beginPath();c.arc(0,0,mr,1.21,5.073);c.arc(mr*.62,0,mr*.971,4.435,1.848,true);c.fill();c.restore()
  }
  // Branches have independent droop, needle tufts and snow caps.
  function pine(x,y,size,col,snow){
    c.fillStyle=col;c.fillRect(x-size*.013,y-size*.97,size*.026,size*.98)
    for(let j=0;j<22;j++){
      let v=(j+1)/24, a=y-size*(1-v*.9)
      for(let side of [-1,1]){
        const len=side*(v+.06)*size*(.1+rand()*.139),tip=a+Math.abs(len)*(.32+rand()*.52)
        poly(col,x,a-size*.061,x+len,tip,x+len*.8,tip,x+len*.9,tip+size*.02,x+len*.25,a+size*.044,x,a+size*.02)
        if(size>42){
          for(let k=1;k<9;k++){
            const t=k/10,tx=x+len*t,ty=a+(tip-a)*t
            poly(col,tx,ty-size*.02,tx+len*.22,ty+rand()*size*.05,tx,ty+size*.033)
          }
          if(rand()<.8)poly(snow,x,a-size*.05,x+len*.57,(a+tip)*.5-size*.025,x+len,tip,x+len*.51,(a+tip)*.5)
        }
      }
    }
  }
  if(id>=2 && id<=4){
    const x=w*.77,top=h*.36,span=(base-top),s=span/260
    for(let layer=0;layer<3;layer++){
      let col=[ink+'77',ink,'#080e22'][layer]
      for(let i=0;i<w;){
        let bw=10+rand()*29, height=h*(.016+rand()*(id===4?.185:.072))*(1.5-layer*.32)
        c.fillStyle=col;c.fillRect(i,base-height,bw,height+10)
        if(id===2)poly(col,i,base-height,i+bw*.18,base-height-7,i+bw*.81,base-height-7,i+bw,base-height)
        for(let k=i+3;k<i+bw-2;k+=5)for(let j=base-height+4;j<base;j+=7)if(rand()<.37){
          c.fillStyle=rand()>.2?'#ffc37aab':'#c1e6ffbb'; c.fillRect(k,j,2,3)
        }
        i+=bw+1
      }
    }
    c.save();c.translate(x,top);c.scale(s,s)
    if(id===4){
      for(let [y,wd] of [[0,1],[38,4],[65,11],[81,17],[101,21],[128,29]]){
        c.fillStyle='#182438';c.fillRect(-wd,y,wd*2,260-y)
        for(let k=1-wd;k<wd;k+=5)line('#ffd69d',1,k,y,k,y+25)
      }
    }else{
      let color=id===2?'#ffc373':'#ff6c39'
      for(let side of [-1,1]){
        let last=0
        for(let i=0;i<26;i++){
          let v=i/25,wd=side*(1+5*v+v**3*62),y=10*i
          line(color,2,last,y,wd,y+10);line(color,1,wd*.68,y+10,last,y)
          line(color,1,last*.68,y,wd,y+10,wd*.68,y+10)
          if(i<19)line(color,.65,last,y,-wd,y+10)
          last=wd
        }
      }
      for(let [y,b] of [[49,5],[136,18],[192,37]]){c.fillStyle='#ffc470';c.fillRect(-b,y,b*2,5);glow(c,0,y,30,color,.44)}
      glow(c,0,5,13,color,.9)
    }
    c.restore()
  }
  if(id===5){
    let x=w*.76,y=h*.5
    glow(c,x,y,h*.2,'#c0f8fb',.6)
    c.fillStyle='#fffde6';c.beginPath();c.arc(x,y,h*.038,0,tau);c.fill()
    for(let side of [0,w])poly(ink,side,base,side,h*.65,side+(side?-1:1)*w*.25,base)
  }
  fill(base,h,[[0,ice],[.078,edge],[.33,ink],[1,night]])
  if(id>=2){
    for(let i=0;i<w*2;i++){
      let y=rand()**2
      c.fillStyle=rand()>.5?'#fedbaa66':'#cbefff55'
      c.fillRect((id===5?.76+(rand()+rand()-1)*(.025+y*.14):rand())*w,base+y*h*.25,rand()*14,rand()*1.3)
    }
  }else {
    // Snow drifts follow continuous curves; the same contours anchor the tree line.
    const hills=[
      [.698,.048,1.4,'#7688b4','#445988'],
      [.722,.042,4.1,'#485e8a','#324777'],
      [.742,.028,2.5,'#344c78','#243d68'],
      [.755,.028,0,'#8399c9','#456197'],
      [.795,.028,4.7,'#708ec4','#364f83'],
      [.85,.052,1.8,'#809ed3','#233969']
    ]
    for(const [n,[y,amp,phase,light,dark]] of hills.entries()){
      const ground=x=>h*(y+amp*(.48*Math.sin(x/w*7.5+phase)-1.5*(x/w-.5)**2+.21*Math.cos(x/w*16+phase)))
      const g=c.createLinearGradient(0,h*(y-amp),0,(y+.11)*h)
      g.addColorStop(0,light);g.addColorStop(1,dark)
      c.fillStyle=g;c.beginPath();c.moveTo(0,h)
      for(let x=0;x<=w+2;x+=2)c.lineTo(x,ground(x))
      c.lineTo(w,h);c.fill()
      if(n<3){
        for(let x=-8;x<w+12;x+=.6+rand()*2.8){
          const v=Math.abs(x/w-.5)*2
          let size=h*(.007+(.013+.019*v)*rand()**2)*(.63+n*.32)
          pine(x,ground(x)+3,size,light,light)
        }
        if(n===1)for(let j=0;j<w/21;j++){
          let x=rand()*w,ty=ground(x)-rand()*7
          glow(c,x,ty,7,'#ffb958',.42)
          c.fillStyle='#ffdf9c';c.fillRect(x,ty,1+rand()*1.9,1.6)
        }
      }
    }
    for(let i=0;i<w*h/75;i++){
      c.fillStyle=rand()>.5?'#d4eaff36':'#0f1f4817'
      c.fillRect(rand()*w,h*(.76+.24*rand()),rand()*2.5,.84)
    }
    if(id===1)for(let side of [0,1])for(let i=0;i<8;i++){
      const p=rand()*.115,x=side?w-w*p:w*p
      pine(x,h*(.78+rand()*.04),h*(.045+(.12-p)*rand()*1.8),'#152445','#acbbde88')
    }
  }
  if(id===1){
    const x=w*.212, y=base+16,s=Math.min(w/590,h/520)
    c.save();c.translate(x,y);c.scale(s,s)
    c.fillStyle='#37202a';c.fillRect(-67,-49,125,50);c.fillRect(24,-89,11,32)
    poly('#4d2b23',-67,-48,-31,-95,8,-48,8,0,-67,0)
    poly('#aaa1af',-31,-94,31,-94,74,-44,6,-44)
    line('#fde4ce',6,-75,-43,-31,-95,33,-95,74,-45)
    line('#ffdbb1',4,-31,-95,7,-45,74,-45)
    for(let a of [-41,15,40]){
      c.fillStyle='#ffb455';c.fillRect(a,-34,16,19)
      line('#652818',2,a+8,-34,a+8,-15);line('#652818',2,a,-25,a+16,-25)
      glow(c,a+7,-23,38,'#ff971e',.49)
    }
    c.restore()
  }
  fill(base-h*.035,h,[[0,night+'00'],[.35,night+'22'],[.79,night+'a4'],[1,night+'cc']])
  let v=c.createRadialGradient(w/2,h*.5,0,w/2,h*.5,Math.hypot(w,h)*.59)
  v.addColorStop(.36,night+'00');v.addColorStop(1,night+'8a');c.fillStyle=v;c.fillRect(0,0,w,h)
  return c.canvas
}

// Share just two downloads between the stage, scene picker and postage stamps.
// A canvas already in use can be refreshed in place without restarting the tree.
const nightPhotos=new Map()
function landscape(w,h,id,ratio=1){
  const name=id<2?'midwinter':'skyline'
  if(!nightPhotos.has(name)){
    const img=new Image()
    img.decoding='async'
    img.src='./'+name+'.webp'
    nightPhotos.set(name,img)
    img.addEventListener('error',()=>nightPhotos.delete(name),{once:true})
  }
  const img=nightPhotos.get(name),ready=img.complete&&img.naturalWidth
  const canvas=ready?surface(w,h,ratio).canvas:paintedScene(w,h,id,ratio)
  const paint=()=>paintNight(canvas.getContext('2d'),img,w,h,id)
  if(ready)paint()
  else img.addEventListener('load',paint,{once:true})
  return canvas
}
function paintNight(c,img,w,h,id){
  const cabin=id===1,forest=id===0,city=id>=2
  const rand=randomSource(791+id)
  const sw=city?img.naturalWidth/2:img.naturalWidth
  const sh=city?Math.floor(img.naturalHeight/2):img.naturalHeight
  const sx=city&&id%2?sw:0,sy=id>3?sh+1:0
  // Anchor each skyline's landmark away from the tree. Extend dark sky and
  // foreground on portrait displays instead of scaling the photo out of frame.
  const dw=Math.max(w,h*(city?.85:forest?1.24:1.03))
  const dh=Math.min(h,dw*sh/sw)
  const anchor=[.20,.798,.89,.218,.46,.145][id]
  const target=[.18,.906,.842,.145,.275,.158][id]
  const left=Math.min(0,Math.max(w-dw,target*w-anchor*dw))
  const top=(h-dh)*(city?.56:.515)
  c.save()
  c.fillStyle='#04132c';c.fillRect(0,0,w,h)
  c.imageSmoothingQuality='high'
  if(forest){
    // Reflect only the treeline and snow, keeping the forest free of cabins.
    const half=w*.55
    c.drawImage(img,0,0,sw*half/dw,sh,0,top,half,dh)
    c.save();c.translate(w,0);c.scale(-1,1)
    c.drawImage(img,0,0,sw*(w-half)/dw,sh,0,top,w-half+.5,dh);c.restore()
  }else{
    c.drawImage(img,sx+2,sy+2,sw-4,sh-4,left,top,dw,dh)
    // Extend just the foreground below the horizon on tall screens.
    if(top>0){
      const seam=.82
      const ground=top+dh*seam
      c.drawImage(img,sx+2,sy+2+(sh-4)*seam,sw-4,(sh-4)*(1-seam),left,ground,dw,h-ground)
    }
  }
  function shade(y0,y1,stops){
    const g=c.createLinearGradient(0,y0,0,y1)
    for(const [v,col] of stops)g.addColorStop(v,col)
    c.fillStyle=g;c.fillRect(0,y0,w,y1-y0)
  }
  const sky=forest?'#040e28':'#041029'
  const feather=Math.min(1,top/h*7)
  if(top>0){
    shade(0,top+dh*(city?.19:.32),[[0,sky],[top/(top+dh*(city?.19:.32)),'#04132c'],[1,'#04132c00']])
    if(forest)shade(top+dh*.8,h,[[0,'#04132c00'],[dh*.2/(h-top-dh*.8),'#04132c'],[1,'#04132c']])
    for(let i=0;i<w*h/560;i++){
      const x=rand()*w,y=rand()*(top+dh*.2)
      c.globalAlpha=feather*rand()*.75
      c.fillStyle=i%4?'#bcdcff':'#ffdfa2';c.beginPath();c.arc(x,y,.22+rand()**4*.9,0,tau);c.fill()
    }
    c.globalAlpha=1
  }
  if(forest){
    c.fillStyle='#06123255';c.fillRect(0,0,w,h)
    c.globalCompositeOperation='screen'
    for(let j=0;j<2;j++)for(let x=0;x<w;x+=1){
      const a=x/w*6.28+j*.55,y=h*(.31+.09*Math.sin(a)+.05*Math.cos(a*2.5)+j*.053)
      const g=c.createLinearGradient(x,y-h*.24,x,y+h*.04)
      const col=j?'#988bff':'#49ffc9'
      g.addColorStop(0,col+'00');g.addColorStop(.8,col);g.addColorStop(1,col+'00')
      c.fillStyle=g;c.globalAlpha=(.135+.025*Math.sin(a*23)+.02*rand())*(.8+.2*Math.sin(a*4));c.fillRect(x,y-h*.24,1,h*.28)
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1
  }
  if(city){c.fillStyle='#04133345';c.fillRect(0,0,w,h)}
  if(cabin)glow(c,left+dw*.808,top+dh*.586,dh*.155,'#ffb044',.115)
  // Keep the warm pools on the snow visible outside the central light cone.
  const v=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.59)
  v.addColorStop(.37,'#020a1900');v.addColorStop(1,'#010819a9')
  c.fillStyle=v;c.fillRect(0,0,w,h)
  shade(0,h,[[0,'#01071872'],[.27,'#010c2000'],[.68,'#020e2605'],[.8,'#030e2544'],[1,'#020914dc']])
  c.restore()
}
