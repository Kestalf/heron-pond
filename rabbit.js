(() => {
  'use strict';
  const canvas=document.querySelector('#rabbit-scene'),ctx=canvas.getContext('2d');
  const panel=document.querySelector('#rabbit-view'),status=document.querySelector('#rabbit-status');
  const pauseButton=document.querySelector('#rabbit-pause');
  const bunny={x:0,y:0,phase:0}, plots=[];
  let w=0,h=0,u=13,cw=8,last=0,time=0,mode='seek',timer=0,target=null,eaten=0;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function say(s){if(status.textContent!==s)status.textContent=s;}
  function resize(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const oldW=w,oldH=h;w=r.width;h=r.height;u=w<600?11:14;cw=u*.61;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!oldW){
      bunny.x=w*.3;bunny.y=h*.65;
      const columns=clamp(Math.floor(w/180),2,5);
      for(let row=0;row<2;row++)for(let col=0;col<columns;col++)plots.push({nx:(col+.5)/columns,ny:row? .8:.57,growth:1,cooldown:0});
    }else{bunny.x*=w/oldW;bunny.y*=h/oldH;}
    for(const p of plots){p.x=clamp(p.nx*w,30,w-30);p.y=clamp(p.ny*h,180,h-67);}
    draw();
  }
  function glyph(ch,x,y,color,alpha=1){ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);ctx.globalAlpha=1;}
  function art(rows,x,y,color){rows.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]!==' ')glyph(row[c],x+c*cw,y+r*u,color);});}
  function carrot(x,y,growth=1,full=false,bites=0){
    const day=document.body.classList.contains('day'),leaf=day?'#4c7c34':'#a0c27c',orange=day?'#bb6225':'#e9a160';
    const sway=Math.sin(time*2+x)*1.2;
    if(growth<.15){glyph('.',x,y,leaf,.7);return;}
    art(growth<.65?['\\|/']:['\\ | /',' \\|/'],x-cw*2+sway,y-u*(growth<.65?1:2),leaf);
    if(full){
      const rows=[' /===\\',' \\ --/','  \\ /','   V'];
      art(rows.slice(Math.floor(bites*3)),x-cw*3,y-u*.1,orange);
    }else if(growth>.8)art(['(__)'],x-cw*1.5,y,orange);
  }
  function drawBunny(x,y){
    const day=document.body.classList.contains('day'),fur=day?'#4d5245':'#e7e4d3',pink=day?'#ad6571':'#dca2b0';
    const hop=mode==='run'?Math.abs(Math.sin(bunny.phase))*u*1.2:mode==='pull'?Math.sin(timer*13)*2:0;
    const bx=x-cw*8,by=y-u*12-hop;
    const ears=mode==='run'&&Math.sin(bunny.phase)<0?['  /\\   /\\',' / /   | |','/ /    | |','\\/_____\\/']:['  /\\   /\\','  | |  | |','  | |  | |','  \\/___\\/'];
    art(ears,bx+cw*3,by,fur);
    const chew=mode==='eat'&&Math.floor(time*7)%2;
    art(['   /       \\','  (  o   o  )',chew?'   \\   w   /':'   \\   Y   /',"    `-._.-'",' .--(     )--.','( o (     )   )'," `--(_____)--'"],bx,by+u*4,fur);
    art(['|','|'],bx+cw*6,by+u,pink);art(['|','|'],bx+cw*10,by+u,pink);
    art([mode==='run'&&Math.sin(bunny.phase)>0?'   (_/   \\_)':'   (__) (__)'],bx,by+u*11,fur);
    if(mode==='pull'||mode==='eat'){
      const lift=mode==='pull'?clamp(timer/1.3,0,1):1;
      const px=target.x+(x+cw*5-target.x)*lift,py=target.y+(y-u*4-target.y)*lift;
      carrot(px,py,1,true,mode==='eat'?timer/2.5:0);
      if(mode==='eat')glyph(chew?'хрум':'хрум-хрум',x-cw*3,y-u*14,pink,.8);
    }
  }
  function draw(){
    if(!w||panel.hidden)return;
    ctx.clearRect(0,0,w,h);ctx.font=`${u}px "Courier New",monospace`;ctx.textBaseline='middle';
    const day=document.body.classList.contains('day'),grass=day?'#6f8b56':'#6d8b63',soil=day?'#9b7955':'#77634a';
    for(let row=80;row<h-50;row+=u*2)for(let x=22;x<w-20;x+=cw*4){
      const n=Math.sin(x*12.98+row*78.23)*43758.54,seed=n-Math.floor(n);
      if(seed>.72)glyph(seed>.94?'"':seed>.85?'v':'.',x,row,grass,.18);
    }
    for(const p of plots){
      art(['. . _ _ . .'],p.x-cw*5,p.y+u*.9,soil);
      if(p!==target||!['pull','eat'].includes(mode))carrot(p.x,p.y,p.growth);
      else if(mode==='pull'&&timer<.5){glyph('.',p.x+cw*3,p.y-timer*20,soil);glyph("'",p.x-cw*3,p.y-timer*25,soil);}
    }
    glyph('( _ _ _ _ _ )',bunny.x-cw*6,bunny.y+u*.3,soil,.3);
    drawBunny(bunny.x,bunny.y);
    canvas.dataset.state=paused?'paused':mode;canvas.dataset.eaten=String(eaten);
    canvas.dataset.ready=String(plots.filter(p=>p.growth>=1).length);
  }
  function choose(){
    target=plots.filter(p=>p.growth>=1).sort((a,b)=>Math.hypot(a.x-bunny.x,a.y-bunny.y)-Math.hypot(b.x-bunny.x,b.y-bunny.y))[0]||null;
    if(target){mode='run';say('Зайчик бежит к морковке');}else say('Ждёт, пока подрастёт морковка');
  }
  function update(dt){
    time+=dt;
    for(const p of plots){
      if(p===target&&['pull','eat'].includes(mode))continue;
      if(p.cooldown>0)p.cooldown-=dt;else p.growth=Math.min(1,p.growth+dt/5);
    }
    if(mode==='seek'){choose();return;}
    if(mode==='run'){
      const tx=clamp(target.x+(target.x>w*.5?-cw*8:cw*8),cw*9,w-cw*10),ty=target.y+u*.4;
      const dx=tx-bunny.x,dy=ty-bunny.y,dist=Math.hypot(dx,dy),step=Math.min(dist,dt*(w<600?130:185));
      if(dist>1){bunny.x+=dx/dist*step;bunny.y+=dy/dist*step;bunny.phase+=dt*12;}
      if(dist<2){mode='pull';timer=0;say('Тянет морковку из земли…');}
    }else{
      timer+=dt;
      if(mode==='pull'&&timer>=1.3){mode='eat';timer=0;target.growth=0;say('Хрум-хрум! Морковный обед');}
      else if(mode==='eat'&&timer>=2.5){
        eaten++;document.querySelector('#carrot-count').textContent=String(eaten);
        target.cooldown=3+Math.random()*3;target.growth=0;target=null;mode='seek';timer=0;
      }
    }
  }
  function plant(point){
    const nearby=plots.find(p=>Math.hypot(p.x-point.x,p.y-point.y)<cw*6);
    if(nearby===target&&['pull','eat'].includes(mode))return;
    if(nearby&&nearby.growth>=1){target=nearby;mode='run';timer=0;say('Заметил вашу морковку!');}
    else if(nearby){nearby.cooldown=0;nearby.growth=Math.max(.2,nearby.growth);say('Росток скоро превратится в морковку');}
    else{
      const p={x:clamp(point.x,35,w-35),y:clamp(point.y,185,h-67),growth:.2,cooldown:0};p.nx=p.x/w;p.ny=p.y/h;
      if(plots.length>=16){say('Грядка полна — скоро можно собирать урожай');return;}
      plots.push(p);say('Посадили морковку. Пусть растёт!');
    }
    draw();
  }
  function setPaused(){pauseButton.textContent=paused?'Продолжить':'Пауза';pauseButton.setAttribute('aria-pressed',String(paused));last=0;say(paused?'Перерыв на грядке':'Зайчик ищет морковку');draw();}
  pauseButton.addEventListener('click',()=>{paused=!paused;setPaused();});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=canvas.getBoundingClientRect();plant({x:e.clientX-r.left,y:e.clientY-r.top});});
  const plantRandom=()=>{
    const empty=plots.find(p=>p.growth<1&&p!==target);
    if(empty){empty.cooldown=0;empty.growth=Math.max(.3,empty.growth);say('Новая морковка уже растёт');draw();}
    else plant({x:35+Math.random()*(w-70),y:h*(.55+Math.random()*.25)});
  };
  document.querySelector('#plant-carrot').addEventListener('click',plantRandom);
  canvas.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();paused=!paused;setPaused();}if(e.key==='Enter'){e.preventDefault();plantRandom();}});
  window.addEventListener('scenechange',()=>{if(!panel.hidden)resize();last=0;});
  new ResizeObserver(()=>{if(!panel.hidden)resize();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;});
  function tick(now){const dt=last?Math.min((now-last)/1000,.04):0;last=now;if(!panel.hidden&&!document.hidden){if(!paused)update(dt);draw();}requestAnimationFrame(tick);}
  setPaused();if(!panel.hidden)resize();requestAnimationFrame(tick);
})();
