function winter(canvas,openLetter) {
  const c=canvas.getContext('2d',{alpha:false}), rand=randomSource(234), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let w,h,ratio,back,scene=1,top,height,radius,angle=0,spin=0,drag,last=0,mode='tree',start=0,burstAge=0,skyTime=0
  const envelope=document.querySelector('#envelope')
  const sprite=(color,kind)=>{
    let s=surface(72,72)
    glow(s,36,36,36,color,kind?.27:.21);glow(s,36,36,14,color,.52)
    s.fillStyle=color;s.beginPath();s.arc(36,36,kind?4:6.3,0,tau);s.fill()
    if(kind){
      s.fillStyle='#ffffed'
      for(let i=0;i<4;i++){
        s.beginPath();s.moveTo(34,36);s.lineTo(36,0);s.lineTo(38,36);s.fill()
        s.translate(36,36);s.rotate(tau/4);s.translate(-36,-36)
      }
    }
    return s.canvas
  }
  const lights=['#ffac39','#ffe29a','#ffe9c3','#fff9ee','#ff862c','#ff4535','#a2e5ff'].map(col=>sprite(col))
  const glint=sprite('#fff2d2',1)
  const silver=['#b8ceff','#eff6ff','#d4deff','#91b2ff','#ffd989','#fff5d5'].map(col=>sprite(col))
  const champagne=['#ff9f3c','#ffcf85','#fff5e4','#a4d3ff','#ff986a','#fff4d7'].map(col=>sprite(col))
  const petals=['#ffb2d2','#fff3d0','#d9bfff','#b6caff','#ffba85','#fff4e4'].map(col=>sprite(col))
  const lagoon=['#68ffe7','#9feaff','#effffc','#75b7ff','#ffd271','#fff7dc'].map(col=>sprite(col))
  const palettes=[silver,champagne,champagne,petals,silver,lagoon]
  const dust=Array.from({length:340},()=>[rand(),rand(),rand(),rand()*tau])
  // Small sharp crystals in the distance, soft out-of-focus flakes close by.
  const snow=surface(64,64)
  const blur=snow.createRadialGradient(32,32,1,32,32,32)
  for(const [n,col] of [[0,'#fffffff9'],[.36,'#f2f7ffcb'],[.68,'#ebf4ff4a'],[1,'#e6efff00']])blur.addColorStop(n,col)
  snow.fillStyle=blur;snow.fillRect(0,0,64,64)
  const sparks=Array.from({length:84},(_,i)=>{
    const a=i*2.39996,r=Math.sqrt(rand())
    return [Math.cos(a)*r,Math.sin(a)*r,rand()]
  })
  function nightSky(t){
    for(let i=0;i<dust.length;i++){
      const [x,y,r,a]=dust[i]
      if(i<24){sparkle(x*w,y*h*.49,6+r*15,t*1.5+a);continue}
      if(i>170&&w<600)break
      const depth=r*r,sz=i<43?6+depth*14:1.25+depth*5.6
      const px=x*w+Math.sin(t*.49+a)*18+(depth*10)*Math.sin(t*.97+a*2)
      const py=((y+t*(.009+depth*.053))%1)*(h+32)-16
      c.globalAlpha=(i<43?.15:.65)*(.75+.23*Math.sin(a+t*1.35))
      c.drawImage(snow.canvas,px,py,sz,sz)
    }
    if(reduce)return
    const phase=(t+1.2)%9
    if(phase<1.45){
      const k=phase/1.45,x=w*(.42-.34*k),y=h*(.133+.162*k)
      const dx=Math.min(.15*w,140),dy=-dx*h/w*.476
      const tail=c.createLinearGradient(x,y,x+dx,y+dy)
      tail.addColorStop(0,'#ffefd3');tail.addColorStop(1,'#9cbfff00')
      c.globalAlpha=.85*Math.sin(Math.PI*k);c.strokeStyle=tail;c.lineWidth=1.25
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()
      c.drawImage(glint,x-11,y-11,22,22)
    }
    // Distant, staggered fireworks leave the center clear for the tree.
    if(mode!=='tree')return
    for(let j=0;j<2;j++){
      const u=((t+j*4.6+1.1)%9.2)/3.8
      if(u>1)continue
      const x=w*(j?.812:.20),y=h*(j?.29:.36)
      const r=Math.min(w*.15,h*.13)*(1-Math.exp(-u*4.2))
      for(const [dx,dy,v] of sparks){
        const s=(5+v*7)*(1-u*.42)
        c.globalAlpha=(1-u)**1.45*(.31+v*.67)
        c.drawImage(j?lights[6]:lights[1],x+r*dx-s/2,y+r*(dy+u*u*.56)-s/2,s,s)
      }
    }
  }
  const points=[]
  // Fade along individual curved boughs. Their ends tilt up, like a trail of sparks.
  for(let i=0;i<8100;i++){
    const trim=i>=6510,ornament=i>=8046
    const limb=Math.floor(i/38),v=.027+.96*(trim?Math.sqrt(rand()):((limb+1)/172)**.704)
    const u=((i%38+rand())/38)**.72
    let a=limb*2.399963+u*.67+(rand()-.5)*.07
    let r=(.012+v**1.15)*(.08+u*.98)*(.98+.12*Math.sin(limb*57))
    const tier=Math.round(v*9)/9
    const grouping=(.14+.31*v)*u
    let y=v+grouping*(tier-v)+(.012+.113*v)*(.35*Math.sin(u*3)-u**4*.37)+(rand()-.5)*(.022+.02*v)
    if(trim){
      const t=rand()**1.2
      a=v*tau*4.1+t*.34
      r=(v**1.12+.011)*(1.045+(rand()-.5)*.073)
      y=v-.02+t*.024+(rand()-.5)*.009
    }
    if(ornament){a=i*2.4;r=v**1.12*(.66+rand()*.4);y=v-.03}
    let color=ornament?4:trim?(rand()>.65?5:1):Math.floor(rand()*4)
    const size=ornament?15+rand()*14:3.15+rand()**3*(trim?5.8:12.4)
    const fire=i%9,ray=Math.floor(i/90),tail=(Math.floor(i/9)%10)/10
    const az=ray*2.39996+fire+rand()*.014,speed=(.23+.11*Math.sin(ray*8.49))*(1-tail*.47)
    points.push({a,r,y,color,size,ornament,p:rand()*tau,shine:rand()>.984,fire,tail,dx:Math.cos(az)*speed,dy:Math.sin(az)*speed})
  }
  const centers=Array.from({length:9},(_,i)=>[(i%3+.5+(rand()-.5)*.5)/3,.24+.18*Math.floor(i/3)+rand()*.09])
  function resize() {
    w=innerWidth;h=innerHeight;ratio=Math.min(2,devicePixelRatio)
    canvas.width=w*ratio;canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0)
    height=Math.min(h*(w<=950&&h>620?.495:.531),w*1.075)
    top=h*.768-height;radius=Math.min(height*.49,w*.385)
    envelope.style.top=top+height*.465+'px'
    envelope.style.left=w*.5+(scene===1||scene===2?-1:1)*Math.min(radius*1.03,w*.354)+'px'
    back=landscape(w,h,scene,ratio)
    if(document.querySelector('dialog').open)paintFrame(performance.now())
  }
  function sparkle(x,y,size,t){
    c.globalAlpha=.53+.28*Math.sin(t);c.drawImage(glint,x-size/2,y-size/2,size,size)
  }
  function star(x,y,size,t){
    c.save();c.translate(x,y);c.rotate(.13*Math.sin(t*.6));c.scale(size,size)
    c.globalAlpha=1
    glow(c,0,0,3,'#ffac39',.52)
    glow(c,0,0,1.24,'#fff4c8',.67)
    c.save();c.scale(3.9,.065);glow(c,0,0,1,'#fffce6',.82);c.restore()
    c.globalCompositeOperation='source-over'
    for(let j=0;j<2;j++){
      c.beginPath()
      for(let i=0;i<16;i++){
        const a=i*tau/16,r=(i%2?.23:i%4?.68:1)*(j?.77:1)
        c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
      }
      c.closePath();c.fillStyle=j?'#fffbe6':'#ffbf5a';c.fill()
      c.rotate(.09)
    }
    sparkle(0,0,1.8,t);c.restore()
  }
  function trails(cx,base,t,power){
    c.save();c.globalAlpha=power
    c.globalCompositeOperation='source-over'
    glow(c,cx,top+height*.64,radius*1.48,'#03112a',.78)
    glow(c,cx,top+height*.27,radius*.94,'#05162e',.47)
    c.globalCompositeOperation='lighter'
    c.translate(cx,base);c.scale(1,.123)
    const warm=scene===1||scene===2
    glow(c,0,0,radius*1.64,warm?'#ffb565':'#b7beff',.38)
    glow(c,0,0,radius*.93,warm?'#ffdf97':'#b7edff',.35)
    for(let i=0;i<1100;i++){
      const [x,y,r]=dust[i%dust.length],q=i*.27+t*.13,sz=1.5+r**2*6
      const distance=radius*(.48+Math.sqrt(x)*(.66+y*.56))
      c.globalAlpha=power*(.25+r*.62)
      c.drawImage(palettes[scene][i%5],Math.cos(q)*distance,Math.sin(q)*distance,sz,sz*6)
    }
    c.restore()
    // Gossamer arcs follow the same spin and depth as the particles.
    for(let arm=0;arm<97;arm++){
      const v=(arm+1)/97
      const a=arm*2.39996+angle
      const y0=top+height*(.57*v+.43*Math.round(v*9)/9)
      const r=(.024+v**1.12)*(.91+.13*Math.sin(arm*23))
      const tip=radius*Math.cos(a+.53)*r
      c.strokeStyle=arm%3&&scene!==1?'#d7e5ff':'#ffdc93'
      c.lineWidth=.67
      c.globalAlpha=power*(.063+.031*Math.sin(t*1.3+arm))
      for(let j=0;j<3;j++){
        c.beginPath()
        c.moveTo(cx,y0)
        c.quadraticCurveTo(cx+radius*r*Math.cos(a)*.68,y0+r*height*.087,cx+tip*(1+j*.022),y0+r*height*(.042*Math.sin(a)-.032+j*.013))
        c.stroke()
      }
    }
    c.lineWidth=.68
    for(let k=0;k<9;k++){
      c.beginPath()
      for(let i=0;i<=248;i++){
        const v=i/248,a=angle+tau*4.1*v+.04*k,r=(v**1.12+.011)*(1.048+.033*Math.cos(v*34+k))
        c.lineTo(cx+Math.cos(a)*radius*r,top+height*(v-.021+k*.003+.048*r*Math.sin(a)))
      }
      c.globalAlpha=power*(k===4?.28:.082)
      c.strokeStyle=k===4?'#fff3bb':scene===1?'#ffc062':'#e0edff';c.stroke()
    }
  }
  function transition(next){
    if(mode==='burst')burstAge=(performance.now()-start)/1000
    mode=next; start=performance.now()
    envelope.hidden=next!=='tree'
    canvas.setAttribute('aria-label',next==='tree'?'绽放烟花':'聚回圣诞树')
    document.querySelector('#hint').textContent=next==='burst'?'再次点击，星光聚成树':next==='letter'?'':'轻点放烟花  ·  左右滑动转一转'
  }
  function burst(on){
    if(mode==='letter'||mode===(on?'burst':'tree'))return
    transition(on?'burst':'tree')
  }
  function read(message){
    if(mode==='letter')return
    transition('letter')
    const m=surface(800,180)
    m.fillStyle='white';m.textAlign='center';m.textBaseline='middle';m.font='bold 110px Card, Common, Xiaolai, cursive'
    m.fillText(message,400,92,760)
    const pixels=m.getImageData(0,0,800,180).data, targets=[]
    for(let y=0;y<180;y+=2)for(let x=0;x<800;x+=2)if(pixels[(y*800+x)*4+3]>125)targets.push([x/800-.5,(y-90)/800])
    for(const p of points)p.dest=targets[Math.floor(rand()*targets.length)]||[0,0]
    const flying=envelope.firstElementChild.cloneNode(true)
    flying.classList.add('flying');flying.style.top=envelope.style.top;flying.style.left=envelope.style.left;document.body.append(flying)
    setTimeout(()=>{flying.remove();transition('tree');if(!document.querySelector('dialog').open){start=0;paintFrame(performance.now());openLetter()}},reduce?80:2600)
  }
  const mix=t=>t*t*(3-2*t)
  function paint(now){
    requestAnimationFrame(paint)
    if(document.querySelector('dialog').open||now-last<(reduce?90:1000/60-1))return
    paintFrame(now)
  }
  function paintFrame(now){
    let dt=Math.min(.08,(now-last)*.001);last=now
    if(!reduce)skyTime+=dt
    const t=skyTime,cx=w/2,age=(now-start)/1000,base=top+height
    if(!drag&&!reduce)angle+=dt*(.105+spin)
    spin*=.956
    c.globalAlpha=1;c.globalCompositeOperation='source-over'
    c.drawImage(back,0,0,w,h)
    c.globalCompositeOperation='lighter'
    nightSky(t)
    const palette=palettes[scene]
    const forming=mode==='tree', writing=mode==='letter',scale=height/420
    let f=reduce?1:mix(Math.min(1,age/(writing?1.24:1.06)))
    if(!start)f=1
    let power=forming?f:1-f
    if(power<1){
      c.globalCompositeOperation='source-over'
      c.globalAlpha=(1-power)*.48;c.fillStyle='#01091c';c.fillRect(0,0,w,h)
      c.globalCompositeOperation='lighter'
    }
    if(power>0)trails(cx,base,t,power)
    for(let i=0;i<points.length;i++){
      const p=points[i],a=p.a+angle,z=Math.sin(a)
      let x=cx+Math.cos(a)*radius*p.r,y=top+height*(p.y+.048*p.r*z)
      let size=p.size*scale,alpha=(.68+.29*Math.cos(p.p+t*2.54))*(.70+.30*z)
      let light=palette[p.color]
      if(power<1){
        const k=1-power
        let tx,ty
        if(writing){
          let span=Math.min(w*.94,h*1.3,890)
          tx=cx+span*p.dest[0];ty=h*.48+span*p.dest[1]
          size=size*power+(3+p.size*.27)*k;alpha=alpha*power+.61*k
          light=palette[i%4]
        }else{
          const phase=((reduce?1:forming?burstAge:age)+((p.fire*5)%9)*.29)%2.61
          const s=1-Math.exp(-phase*2.4),d=Math.min(w,h)*.69
          const [fx,fy]=centers[p.fire]
          tx=w*fx+p.dx*d*s;ty=h*fy+p.dy*d*s+phase**2*h*.027
          const brightness=Math.max(0,1-(phase/2.61)**1.7)
          alpha=alpha*power+k*brightness*(1-p.tail*.83)*(.81+.18*Math.sin(t*9+p.p))
          size=size*power+(7+scale*(9-7*p.tail))*k
          light=lights[[0,2,5,6,3,0,6,5,1][p.fire]]
        }
        x+=(tx-x)*k;y+=(ty-y)*k
      }
      if(p.ornament&&power>.2){
        alpha=(.65+.3*Math.sin(t*1.8+p.p))*(.78+.22*z)*power
        c.globalAlpha=alpha
        c.drawImage(lights[0],x-size*.96,y-size*.96,size*1.92,size*1.92)
        c.globalCompositeOperation='source-over'
        c.fillStyle=i%3===0?'#fff4c6':'#ffcb62';c.beginPath()
        for(let j=0;j<10;j++){
          const q=j*tau/10+p.a,r=size*(j%2?.085:.202)
          c.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r)
        }
        c.fill()
        c.globalCompositeOperation='lighter'
        light=glint;size*=.71
      }else if(p.shine&&power>.5){size*=1.7;light=glint}
      c.globalAlpha=alpha;c.drawImage(light,x-size*.5,y-size*.5,size,size)
    }
    if(power>.01)star(cx,top-4,Math.min(37,height*.065)*power,t*2)
  }
  canvas.onpointerdown=e=>{drag={x:e.clientX,at:e.clientX};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!drag)return
    const delta=(e.clientX-drag.x)/radius
    angle+=delta;spin=delta*8;drag.x=e.clientX
  }
  canvas.onpointerup=e=>{if(drag&&Math.abs(e.clientX-drag.at)<8)burst(mode==='tree');drag=null}
  canvas.onpointercancel=()=>drag=null
  canvas.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();burst(mode==='tree')}}
  window.addEventListener('resize',resize)
  resize();requestAnimationFrame(paint)
  return {burst,read,turn(delta){angle+=delta},setScene(n){scene=n;resize()},get scene(){return scene}}
}
