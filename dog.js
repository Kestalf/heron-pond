(() => {
  'use strict';
  const canvas=document.querySelector('#dog-scene'),ctx=canvas.getContext('2d');
  const panel=document.querySelector('#dog-view'),status=document.querySelector('#dog-status'),pauseButton=document.querySelector('#dog-pause');
  const dog={x:0,y:0,dir:1,phase:0},bone={x:0,y:0};
  let w=0,h=0,u=13,cw=8,last=0,clock=0,mode='chase',flight=null,drag=null,wait=0,catches=0,prints=[],printAt=0;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function say(s){if(status.textContent!==s)status.textContent=s;}
  function limit(p){p.x=clamp(p.x,35,w-35);p.y=clamp(p.y,Math.max(h*.48,u*13+25),h-65);return p;}
  function resize(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const ow=w,oh=h;w=r.width;h=r.height;u=w<600?10:13;cw=u*.61;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!ow){dog.x=w*.3;dog.y=h*.7;bone.x=w*.75;bone.y=h*.7;}
    else{for(const p of [dog,bone]){p.x*=w/ow;p.y*=h/oh;}flight=null;prints=[];}
    limit(dog);limit(bone);draw();
  }
  function glyph(ch,x,y,color,alpha=1){ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);ctx.globalAlpha=1;}
  const swaps={'/':'\\','\\':'/','(':")",')':'(','<':'>','>':'<',"'":'`','`':"'"};
  function art(rows,x,y,color,mirror=false){rows.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]!==' ')glyph(mirror?(swaps[row[c]]||row[c]):row[c],x+(mirror?-c:c)*cw,y+r*u,color);});}
  function mouth(){return{x:dog.x+dog.dir*cw*20,y:dog.y-u*9.5};}
  function lift(){return flight?Math.sin(Math.PI*Math.min(1,flight.age/flight.duration))*Math.min(85,h*.2):0;}
  function drawDog(){
    const day=document.body.classList.contains('day');
    const white=day?'#34483d':'#e5e9db',patch=day?'#728075':'#789084';
    const running=mode==='chase',hop=running?Math.abs(Math.sin(dog.phase))*u*.35:0;
    const x=dog.x,y=dog.y-hop,dir=dog.dir;
    const a=(rows,px,py,color=white)=>art(rows,x+dir*px*cw,y+py*u,color,dir<0);
    // One connected outline keeps head, neck, chest and back in proportion.
    const body=[
      '                         .----.',
      '                       .\'  __  `-.',
      '                      /:: /  \\ o \\_',
      '            .-""""-._/:: /    |   @)',
      '        _.-\'  :::    \\::/    / .--\'',
      '      .\'    :::         `---\'  /',
      '     (        .----.          /',
      '      \\______/      \\________/'
    ];
    // Far legs are drawn first, then the outline and the two near legs.
    const stride=running?Math.sin(dog.phase)*2:0;
    function leg(hip,offset,color){
      for(let row=0;row<4;row++){
        const t=row/3,px=hip+offset*t;
        a([Math.abs(offset)<.3?'|':offset>0?'\\':'/'],px,-5+row,color);
      }
      a(['(__)'],hip+offset-.8,-1,color);
    }
    leg(-7,-stride,patch);leg(7,stride,patch);
    const wag=Math.sin(clock*(mode==='hold'?11:6));
    a(wag>0?['  .-~~-.'," / .--. `.",'( (    \\ \\',' \\_\\    `--']:[' .-~~~~-.',"( .----. `.",' \\_\\    \\ \\','         `--'],-23,-10,patch);
    a(body,-19,-13);
    leg(-11,stride,white);leg(5,-stride,white);
    // Rounded crown, folded dark ear and a white muzzle read as a dog in profile.
    a([': :', '::'], -5,-9,patch);
  }
  function draw(){
    if(!w||panel.hidden)return;
    const day=document.body.classList.contains('day'),grass=day?'#6c8556':'#718565',ivory=day?'#82734e':'#dfcc96';
    ctx.clearRect(0,0,w,h);ctx.font=`${u}px "Courier New",monospace`;ctx.textBaseline='middle';
    for(let y=70;y<h-45;y+=u*2)for(let x=22;x<w-20;x+=cw*4){const n=Math.sin(x*12.98+y*78.23)*43758.54,s=n-Math.floor(n);if(s>.74)glyph(s>.94?'v':'.',x,y,grass,.2);}
    for(const p of prints)glyph(p.side?':':'.',p.x,p.y,grass,Math.max(0,1-(clock-p.time)/3)*.5);
    glyph('._ _ _ _ _ _ _ _.',dog.x-cw*8,dog.y+u*.3,grass,.25);
    drawDog();
    const b=mode==='hold'?mouth():bone;
    if(mode!=='hold')glyph('( _ _ )',b.x-cw*3,b.y+u*.4,grass,.28);
    if(mode==='hold'){
      art(['o-.     .-o','  =======',"o-'     `-o"],b.x-cw*5,b.y-u,ivory);
    }else{
      const roll=flight&&Math.floor(flight.age*12)%2;
      art(roll?['(o) (o)',' \\   /','  ===',' /   \\','(o) (o)']:['(o)         (o)',' \\===========/',' /===========\\','(o)         (o)'],b.x-cw*(roll?3:7),b.y-u*1.5-lift(),ivory);
    }
    if(mode==='hold')glyph('гав!',dog.x-cw*2,dog.y-u*15,ivory,.75);
    canvas.dataset.state=paused?'paused':drag?'dragging':flight?'throwing':mode;
    canvas.dataset.catches=String(catches);
  }
  function toss(point){
    if(paused){paused=false;syncPause();}
    const from=mode==='hold'?mouth():{...bone},to=limit({...point});
    flight={from,to,age:0,duration:clamp(Math.hypot(to.x-from.x,to.y-from.y)/650,.35,.9)};
    mode='chase';wait=0;say('Колли мчится за косточкой!');
  }
  function randomToss(){toss({x:dog.x<w*.5?w*.8:w*.2,y:h*(.55+Math.random()*.23)});}
  function update(dt){
    clock+=dt;prints=prints.filter(p=>clock-p.time<3);
    if(flight){const f=flight;f.age+=dt;const t=Math.min(1,f.age/f.duration),ease=1-(1-t)**2;bone.x=f.from.x+(f.to.x-f.from.x)*ease;bone.y=f.from.y+(f.to.y-f.from.y)*ease;if(t>=1)flight=null;}
    if(mode==='hold'){wait+=dt;if(wait>3.5&&!drag)randomToss();return;}
    const end=flight?flight.to:bone;
    const side=end.x>=w*.5?1:-1;
    const tx=clamp(end.x-side*cw*20,cw*23,w-cw*23),ty=end.y+u*5;
    const dy=clamp(ty,u*14,h-55)-dog.y,dx=tx-dog.x,dist=Math.hypot(dx,dy),step=Math.min(dist,dt*(w<600?200:290));
    dog.dir=side;
    if(dist>1){dog.x+=dx/dist*step;dog.y+=dy/dist*step;dog.phase+=dt*14;
      if(clock-printAt>.13){prints.push({x:dog.x,y:dog.y,time:clock,side:Math.floor(dog.phase)%2});printAt=clock;}}
    if(dist<3&&!flight&&!drag){mode='hold';wait=0;catches++;document.querySelector('#bone-count').textContent=String(catches);say('Поймал! Хвостом виляет — бросайте ещё');}
  }
  function syncPause(){pauseButton.textContent=paused?'Продолжить':'Пауза';pauseButton.setAttribute('aria-pressed',String(paused));last=0;say(paused?'Перерыв на полянке':'Колли готов играть');draw();}
  function release(){if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);drag=null;canvas.style.cursor='crosshair';}
  function pos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();canvas.focus({preventScroll:true});
    const p=pos(e),b=mode==='hold'?mouth():bone;
    if(Math.hypot(p.x-b.x,p.y-(b.y-u-lift()))<u*5){
      if(paused){paused=false;syncPause();}bone.x=b.x;bone.y=b.y;drag={id:e.pointerId,ox:b.x-p.x,oy:b.y-p.y};mode='chase';flight=null;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';say('Косточка у вас — колли следит за ней');
    }else toss(p);
    draw();
  });
  canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const p=pos(e);limit(Object.assign(bone,{x:p.x+drag.ox,y:p.y+drag.oy}));draw();});
  canvas.addEventListener('pointerup',e=>{if(drag&&drag.id===e.pointerId){const dest={...bone};release();toss(dest);}});
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='crosshair';});
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-40],ArrowDown:[0,40]};
    if(keys[e.key]){e.preventDefault();const p=flight?flight.to:mode==='hold'?mouth():bone,d=keys[e.key];toss({x:p.x+d[0],y:p.y+d[1]});}
    if(e.code==='Space'){e.preventDefault();release();paused=!paused;syncPause();}
  });
  pauseButton.addEventListener('click',()=>{release();paused=!paused;syncPause();});
  document.querySelector('#throw-bone').addEventListener('click',randomToss);
  window.addEventListener('scenechange',()=>{release();if(!panel.hidden)resize();last=0;});
  new ResizeObserver(()=>{if(!panel.hidden)resize();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)release();});
  function tick(now){const dt=last?Math.min((now-last)/1000,.04):0;last=now;if(!panel.hidden&&!document.hidden){if(!paused)update(dt);draw();}requestAnimationFrame(tick);}
  syncPause();if(!panel.hidden)resize();requestAnimationFrame(tick);
})();
