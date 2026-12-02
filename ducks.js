(() => {
  'use strict';
  const canvas=document.querySelector('#ducks-scene'),ctx=canvas.getContext('2d');
  const panel=document.querySelector('#ducks-view'),status=document.querySelector('#ducks-status');
  const pauseButton=document.querySelector('#ducks-pause');
  const flock=Array.from({length:5},(_,i)=>({x:0,y:0,dir:1,target:null,peck:0,index:i,wake:0}));
  let w=0,h=0,u=13,cw=8,last=0,time=0,eaten=0,grains=[],rings=[],wakes=[],route=[];
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rand=(a,b)=>a+Math.random()*(b-a);
  function say(s){if(status.textContent!==s)status.textContent=s;}
  function point(p){p.x=clamp(p.x,45,w-45);p.y=clamp(p.y,h*.38,h-80);return p;}
  function duckBounds(d){d.x=clamp(d.x,cw*9,w-cw*9);d.y=clamp(d.y,h*.3+u*5,h-52);}
  function resize(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const ow=w,oh=h;w=r.width;h=r.height;u=w<600?11:14;cw=u*.61;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!ow){
      flock.forEach((d,i)=>{d.x=w*(.76-i*.145);d.y=h*.61+Math.sin(i)*8;duckBounds(d);});
      route=[...flock].reverse().map(d=>({x:d.x,y:d.y}));
    }
    else{
      for(const d of flock){d.x*=w/ow;d.y*=h/oh;d.target=null;duckBounds(d);}
      for(const g of grains){g.x*=w/ow;g.y*=h/oh;point(g);}rings=[];wakes=[];route=[...flock].reverse().map(d=>({x:d.x,y:d.y}));
    }
    draw();
  }
  function glyph(ch,x,y,color,alpha=1){ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);ctx.globalAlpha=1;}
  const swaps={'/':'\\','\\':'/','(':")",')':'(','<':'>','>':'<',"'":'`','`':"'"};
  function art(rows,x,y,color,dir=1,alpha=1){rows.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]!==' ')glyph(dir<0?(swaps[row[c]]||row[c]):row[c],x+dir*c*cw,y+r*u,color,alpha);});}
  function circle(x,y,rx,ry,color,alpha){
    for(let i=0;i<30;i++){const a=i/30*Math.PI*2;glyph(Math.abs(Math.cos(a))>.9?(Math.cos(a)>0?')':'('):'~',x+Math.cos(a)*rx,y+Math.sin(a)*ry,color,alpha);}
  }
  function duck(d,colors){
    const adult=d.index===0,bob=Math.sin(time*2.7+d.index)*1.5;
    const x=d.x,y=d.y+bob,dir=d.dir;
    const dip=d.peck>0?Math.sin((.6-d.peck)/.6*Math.PI)*u*1.1:0;
    const rows=adult?['         __','        ( o)>','   _____/  |','  /   .--. |',' (   (___) /',"  `-------'"]:['   _','  (o)>',' (___)'];
    const ox=x-dir*cw*(adult?6:2),oy=y-u*(adult?5:2);
    // Broken reflections and small wakes sit in the same character grid as the lake.
    art(adult?["  .-------.",'   ~ ~ ~']:[' ~~~'],ox+Math.sin(time*2+d.index)*cw,y+u*.8,colors.water,dir,.18);
    if(adult){
      art(rows.slice(2),ox,oy+u*2,colors.mother,dir);
      art(rows.slice(0,2),ox,oy+dip,colors.head,dir);
      glyph(dir>0?'>':'<',ox+dir*cw*12,oy+u+dip,colors.gold);
    }else{
      art(rows,ox,oy+dip*.5,colors.baby,dir);
      glyph(dir>0?'>':'<',ox+dir*cw*5,oy+u+dip*.5,colors.gold);
    }
    if(d.peck>0)glyph('.',x+dir*cw*(adult?6:3),y-u*(adult?2:1),colors.gold,.7);
  }
  function draw(){
    if(!w||panel.hidden)return;
    const day=document.body.classList.contains('day');
    const colors=day?{water:'#6d9290',mother:'#596953',head:'#42736b',baby:'#a87c2e',gold:'#ae6e32',reed:'#688059'}:{water:'#6e9790',mother:'#d3d9bd',head:'#9cc2ac',baby:'#f0d48b',gold:'#e8ac63',reed:'#8ea57a'};
    ctx.clearRect(0,0,w,h);ctx.font=`${u}px "Courier New",monospace`;ctx.textBaseline='middle';
    const horizon=h*.27;
    for(let y=horizon;y<h-38;y+=u)for(let x=15;x<w-15;x+=cw*2){
      const n=Math.sin(x*12.98+y*78.23)*43758.54,s=n-Math.floor(n),wave=Math.sin(x*.025+y*.08+time*.65);
      if(s>.66&&wave>.25)glyph(wave>.8?'~':'-',x,y,colors.water,.12+(y/h)*.1);
    }
    for(let x=20;x<w-20;x+=cw)if(Math.sin(x*3)>.1)glyph('_',x,horizon+Math.sin(x*.01)*4,colors.reed,.3);
    for(const nx of [.04,.09,.89,.95]){
      const x=w*nx;art(['  |',' /|','/ |','  |'],x,horizon-u*3,colors.reed,1,.32);
    }
    for(const r of rings){const a=time-r.born;circle(r.x,r.y,5+a*24,2+a*6,colors.water,Math.max(0,.35-a*.09));}
    for(const p of wakes){const a=time-p.born;circle(p.x,p.y,5+a*6,1+a*2,colors.water,Math.max(0,.2-a*.08));}
    for(const g of grains){
      const age=time-g.born,flight=Math.max(0,1-age/.4),arc=Math.sin((1-flight)*Math.PI)*35;
      glyph(g.char,g.x,g.y-arc+Math.sin(time*2+g.x)*1.2,colors.gold,clamp((40-age)/4,.25,1));
    }
    [...flock].sort((a,b)=>a.y-b.y).forEach(d=>duck(d,colors));
    canvas.dataset.eaten=String(eaten);canvas.dataset.grains=String(grains.length);
    canvas.dataset.state=paused?'paused':grains.length?'feeding':'following';
  }
  function feed(p){
    if(paused){paused=false;syncPause();}
    point(p);
    if(grains.length>100){say('Зёрнышек уже много — утята ещё доедают');return;}
    for(let i=0;i<12;i++){
      const a=rand(0,Math.PI*2),r=rand(5,w<600?30:45),g=point({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r*.5});
      grains.push({...g,born:time,char:i%3===0?':':'.'});
    }
    rings.push({x:p.x,y:p.y,born:time});say('Угощение на воде — утята спешат!');draw();
  }
  function update(dt){
    time+=dt;grains=grains.filter(g=>time-g.born<40);
    rings=rings.filter(r=>time-r.born<4);wakes=wakes.filter(p=>time-p.born<2.5);
    const claimed=new Set(flock.map(d=>d.target).filter(g=>grains.includes(g)));
    for(const d of flock){
      d.peck=Math.max(0,d.peck-dt);
      if(d.peck>0)continue;
      if(d.target&&!grains.includes(d.target))d.target=null;
      if(!d.target&&grains.length){
        const available=grains.filter(g=>!claimed.has(g));
        d.target=available.sort((a,b)=>Math.hypot(a.x-d.x,a.y-d.y)-Math.hypot(b.x-d.x,b.y-d.y))[0]||null;
        if(d.target)claimed.add(d.target);
      }
      let tx,ty;
      if(d.target){
        const dir=d.target.x>=d.x?1:-1;
        tx=d.target.x-dir*cw*(d.index===0?4:2);ty=d.target.y+u*(d.index===0?2:1);
      }else if(d.index===0){tx=w*.5+Math.sin(time*.13)*w*.29;ty=h*.58+Math.cos(time*.17)*h*.13;}
      else{
        let distance=cw*(10+(d.index-1)*8),p=route.at(-1)||flock[0];
        for(let i=route.length-2;i>=0;i--){const q=route[i],segment=Math.hypot(p.x-q.x,p.y-q.y);
          if(segment>=distance){const t=segment?distance/segment:0;p={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};break;}
          distance-=segment;p=q;
        }
        tx=p.x;ty=p.y+Math.sin(time*.9-d.index)*u*.3;
      }
      const dest={x:tx,y:ty};duckBounds(dest);tx=dest.x;ty=dest.y;
      const dx=tx-d.x,dy=ty-d.y,dist=Math.hypot(dx,dy),speed=d.target?(d.index===0?66:83):(d.index===0?28:40);
      if(dist>3){const step=Math.min(dist,dt*speed);d.x+=dx/dist*step;d.y+=dy/dist*step;if(Math.abs(dx)>2)d.dir=dx>0?1:-1;
        if(time-d.wake>.65){wakes.push({x:d.x,y:d.y,born:time});d.wake=time;}}
      if(d.index===0){const prev=route.at(-1);if(!prev||Math.hypot(d.x-prev.x,d.y-prev.y)>4){route.push({x:d.x,y:d.y});if(route.length>400)route.shift();}}
      if(d.target&&dist<8&&time-d.target.born>.4){
        const g=d.target;grains=grains.filter(item=>item!==g);d.target=null;d.peck=.6;eaten++;
        document.querySelector('#grain-count').textContent=String(eaten);
        rings.push({x:g.x,y:g.y,born:time});
        if(!grains.length)say('Всё склевали! Утята снова плывут за мамой');
      }
    }
  }
  function syncPause(){pauseButton.textContent=paused?'Продолжить':'Пауза';pauseButton.setAttribute('aria-pressed',String(paused));last=0;say(paused?'Тихая минутка на озере':'Утята плывут за мамой');draw();}
  const randomFeed=()=>feed({x:w*(.2+Math.random()*.6),y:h*(.43+Math.random()*.32)});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=canvas.getBoundingClientRect();if(e.clientY-r.top<h*.27)return;feed({x:e.clientX-r.left,y:e.clientY-r.top});});
  canvas.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();randomFeed();}if(e.code==='Space'){e.preventDefault();paused=!paused;syncPause();}});
  document.querySelector('#feed-ducks').addEventListener('click',randomFeed);
  pauseButton.addEventListener('click',()=>{paused=!paused;syncPause();});
  window.addEventListener('scenechange',()=>{if(!panel.hidden)resize();last=0;});
  new ResizeObserver(()=>{if(!panel.hidden)resize();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;});
  function tick(now){const dt=last?Math.min((now-last)/1000,.04):0;last=now;if(!panel.hidden&&!document.hidden){if(!paused)update(dt);draw();}requestAnimationFrame(tick);}
  syncPause();if(!panel.hidden)resize();requestAnimationFrame(tick);
})();
