function winter(canvas,openLetter) {
  const c=canvas.getContext('2d',{alpha:false}), rand=randomSource(234), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let w,h,ratio,back,scene=0,top,height,radius,angle=0,spin=0,drag,last=0,mode='tree',start=0,burstAge=0,skyTime=0
  const envelope=document.querySelector('#envelope')
  const sprite=(color,kind)=>{
    let s=surface(72,72)
    glow(s,36,36,36,color,kind?.29:.19);glow(s,36,36,14,color,.52)
    s.fillStyle=color;s.beginPath();s.arc(36,36,kind?4:6,0,tau);s.fill()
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
  const glint=sprite('#fff2d2',1),flake=sprite('#d5e4ff')
  const silver=['#b8ceff','#eff6ff','#d4deff','#91b2ff','#ffd989','#fff5d5'].map(col=>sprite(col))
  const dust=Array.from({length:340},()=>[rand(),rand(),rand(),rand()*tau])
  const frost=surface(110,110)
  frost.translate(55,55);frost.lineCap='round';frost.strokeStyle='#d9e8ff';frost.lineWidth=3
  for(let arm=0;arm<6;arm++){
    frost.beginPath();frost.moveTo(0,0);frost.lineTo(0,-47)
    for(let k of [28,35]){frost.moveTo(-9,1-k-8);frost.lineTo(0,-k);frost.lineTo(9,1-k-8)}
    frost.moveTo(-9,-15);frost.lineTo(0,-23);frost.lineTo(9,-15)
    frost.stroke();frost.rotate(tau/6)
  }
  const points=[]
  // Fade along individual curved boughs. Their ends tilt up, like a trail of sparks.
  for(let i=0;i<8100;i++){
    const trim=i>=6510,ornament=i>=8058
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
    const size=ornament?13+rand()*16:2.55+rand()**3*(trim?6:10.8)
    const fire=i%9,ray=Math.floor(i/90),tail=(Math.floor(i/9)%10)/10
    const az=ray*2.39996+fire+rand()*.014,speed=(.23+.11*Math.sin(ray*8.49))*(1-tail*.47)
    points.push({a,r,y,color,size,ornament,p:rand()*tau,shine:rand()>.984,fire,tail,dx:Math.cos(az)*speed,dy:Math.sin(az)*speed})
  }
  const centers=Array.from({length:9},(_,i)=>[(i%3+.5+(rand()-.5)*.5)/3,.24+.18*Math.floor(i/3)+rand()*.09])
  function resize() {
    w=innerWidth;h=innerHeight;ratio=Math.min(2,devicePixelRatio)
    canvas.width=w*ratio;canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0)
    height=Math.min(h*(w<=950&&h>620?.516:.558),w*1.055)
    top=h*.771-height;radius=Math.min(height*.492,w*.427)
    envelope.style.top=top+height*.465+'px'
    envelope.style.left=w*.5+Math.min(radius*1.09,w*.365)+'px'
    back=landscape(w,h,scene,ratio)
    if(document.querySelector('dialog').open)paintFrame(performance.now())
  }
  function sparkle(x,y,size,t){
    c.globalAlpha=.53+.28*Math.sin(t);c.drawImage(glint,x-size/2,y-size/2,size,size)
  }
  function star(x,y,size,t){
    c.save();c.translate(x,y);c.rotate(.13*Math.sin(t*.6));c.scale(size,size)
    c.globalAlpha=1
    glow(c,0,0,2.65,'#ffae30',.45)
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
    glow(c,cx,top+height*.64,radius*1.56,'#0c1d4c',.79)
    glow(c,cx,top+height*.27,radius*.81,'#0c1d4c',.52)
    c.globalCompositeOperation='lighter'
    c.translate(cx,base);c.scale(1,.123)
    glow(c,0,0,radius*1.55,'#b7beff',.2)
    for(let i=0;i<1100;i++){
      const [x,y,r]=dust[i%dust.length],q=i*.27+t*.13,sz=1.5+r**2*6
      const distance=radius*(.48+Math.sqrt(x)*(.66+y*.56))
      c.globalAlpha=power*(.25+r*.62)
      c.drawImage(silver[i%5],Math.cos(q)*distance,Math.sin(q)*distance,sz,sz*6)
    }
    c.restore()
    // Gossamer arcs follow the same spin and depth as the particles.
    for(let arm=0;arm<97;arm++){
      const v=(arm+1)/97
      const a=arm*2.39996+angle
      const y0=top+height*(.57*v+.43*Math.round(v*9)/9)
      const r=(.024+v**1.12)*(.91+.13*Math.sin(arm*23))
      const tip=radius*Math.cos(a+.53)*r
      c.strokeStyle=arm%3?'#d7e5ff':'#ffedb9'
      c.lineWidth=.67
      c.globalAlpha=power*(.146+.066*Math.sin(t*1.3+arm))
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
      c.strokeStyle=k===4?'#ffda8a':'#e0edff';c.stroke()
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
    for(let i=0;i<dust.length;i++){
      const [x,y,r,a]=dust[i]
      if(i<24){sparkle(x*w,y*h*.62,8+r*19,t*1.5+a);continue}
      const px=x*w+Math.sin(t*.49+a)*21,py=((y+t*(.005+r*r*.046))%1)*h
      if(i<38){
        c.save();c.translate(px,py);c.rotate(t*.12+a)
        const z=12+r*Math.min(39,w*.056)
        c.globalAlpha=.15+r*.18;c.drawImage(frost.canvas,-z/2,-z/2,z,z);c.restore();continue
      }
      if(i<68){
        const z=14+r*r*39;c.globalAlpha=.15*r
        c.drawImage(flake,px,py,z,z);continue
      }
      c.globalAlpha=.27+r*.51
      let size=2+r**3*13
      c.drawImage(flake,px,py,size,size)
    }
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
      let size=p.size*scale,alpha=(.68+.29*Math.cos(p.p+t*2.54))*(.69+.31*z)
      let light=silver[p.color]
      if(power<1){
        const k=1-power
        let tx,ty
        if(writing){
          let span=Math.min(w*.94,h*1.3,890)
          tx=cx+span*p.dest[0];ty=h*.48+span*p.dest[1]
          size=size*power+(3+p.size*.27)*k;alpha=alpha*power+.61*k
          light=silver[i%4]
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
        c.fillStyle='#ffdf91';c.beginPath()
        for(let j=0;j<10;j++){
          const q=j*tau/10+p.a,r=size*(j%2?.085:.202)
          c.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r)
        }
        c.fill()
        c.globalCompositeOperation='lighter'
        light=glint;size*=.71
      }else if(p.shine&&power>.5){size*=2.24;light=glint}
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
