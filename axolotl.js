(() => {
  'use strict';
  const canvas=document.querySelector('#axolotl-scene'),ctx=canvas.getContext('2d');
  const panel=document.querySelector('#axolotl-view'),status=document.querySelector('#axolotl-status');
  const pauseButton=document.querySelector('#axolotl-pause'),counter=document.querySelector('#axolotl-count');
  const pet={x:0,y:0,dir:1,phase:0,chew:0};
  let w=0,h=0,u=14,cw=8,last=0,time=0,food=[],eaten=0,target=null;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rand=(a,b)=>a+Math.random()*(b-a);
  function say(s){if(status.textContent!==s)status.textContent=s;}
  function bounds(p){p.x=clamp(p.x,cw*19,w-cw*19);p.y=clamp(p.y,145,h-110);return p;}
  function resize(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const ow=w,oh=h;w=r.width;h=r.height;u=w<600?11:14;cw=u*.61;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!ow){pet.x=w*.5;pet.y=h*.57;}
    else{pet.x*=w/ow;pet.y*=h/oh;for(const f of food){f.x=clamp(f.x*w/ow,cw*19,w-cw*19);f.y=Math.min(f.y*h/oh,h-125);}}
    bounds(pet);draw();
  }
  function glyph(ch,x,y,color,alpha=1){ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);ctx.globalAlpha=1;}
  function art(rows,x,y,color,alpha=1){rows.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]!==' ')glyph(row[c],x+c*cw,y+r*u,color,alpha);});}
  function animal(colors){
    const x=pet.x,y=pet.y+Math.sin(time*2)*2;
    const a=(rows,px,py,color=colors.skin)=>art(rows,x+px*cw,y+py*u,color);
    const wave=Math.sin(pet.phase)*u*.2;
    // The tail and all four tiny feet belong to one low, salamander-like body.
    if(pet.dir>0)a(['    __..--~.'," .-'  _..--'",'(  .-\''," `-._"],-18,.5+wave/u,colors.fins);
    else a([' .~--..__'," `--.._  `-.","       `-.  )", "       _.-'"] ,8,.5-wave/u,colors.fins);
    a(['     .--------.',"  .-'          `.",' (    .----.     )',"  `--'      `---'"],-10,0);
    const step=Math.sin(pet.phase)*.6;
    a(['\\|/'], -8+step,3.8,colors.fins);a(['\\|/'],3-step,3.8,colors.fins);
    a(['/|\\'], -7-step,1.9,colors.fins);a(['/|\\'],4+step,1.9,colors.fins);
    // Six external feathery gills frame a broad smiling face.
    const sway=Math.sin(time*3)*.22;
    a(['\\|/',' \\_\\','--<',' /_/','/|\\'],-11,-5.7+sway,colors.gills);
    a(['\\|/','/_/',' >--','\\_\\','/|\\'],8,-5.7-sway,colors.gills);
    const blink=pet.chew>0||Math.sin(time*.85)>.997;
    a(['  .--------.',' /          \\',blink?'(  -      -  )':'(  o      o  )','|     ..     |',pet.chew>0?' \\    ()    /':' \\   \\__/   /',"  `--------'"],-7,-6);
    if(pet.chew>0)glyph('*',x+cw*9,y-u*7,colors.gills,.8);
  }
  function draw(){
    if(!w||panel.hidden)return;
    const day=document.body.classList.contains('day');
    const colors=day?{skin:'#9b526d',gills:'#b7567b',fins:'#bc7b8f',water:'#709b9c',plant:'#588166',sand:'#aa9475',food:'#a97730'}:{skin:'#edc1d0',gills:'#e58baa',fins:'#ba8fba',water:'#6e9a9e',plant:'#7caa8c',sand:'#98866f',food:'#e8bf79'};
    ctx.clearRect(0,0,w,h);ctx.font=`${u}px "Courier New",monospace`;ctx.textBaseline='middle';
    const floor=h-65,waterY=66;
    // Glass edges, a shifting waterline, and a gravel bottom are all characters.
    for(let x=22;x<w-22;x+=cw){glyph('~',x,waterY+Math.sin(x*.025+time)*2,colors.water,.4);glyph('_',x,floor,colors.sand,.35);}
    for(let y=waterY;y<=floor;y+=u){glyph('|',21,y,colors.water,.3);glyph('|',w-28,y,colors.water,.3);}
    for(let x=30;x<w-35;x+=cw*2){const n=Math.sin(x*12.98)*43758.54,s=n-Math.floor(n);art([s>.5?'o .':'. :',s>.4?'. o':'o .'],x,floor+u,colors.sand,.3);}
    for(const [nx,seed] of [[.09,2],[.16,4],[.86,8],[.93,6]]){
      const base=w*nx,stems=3;
      for(let j=0;j<stems;j++){
        const height=5+(seed+j)%5;
        for(let r=0;r<height;r++){
          const sway=Math.sin(time*.8+r*.5+seed)*cw*.7;
          glyph(r%2?'(':')',base+j*cw+sway,floor-r*u,colors.plant,.4);
          if(r%2===0)glyph(j%2?'/':'\\',base+j*cw+sway-cw,floor-r*u,colors.plant,.4);
        }
      }
    }
    art(['   ____'," .'/  /`.",'(________)'],w*.23,floor-u*2,colors.sand,.5);
    for(let i=0;i<12;i++){
      const travel=(time*(15+i%3*3)+i*31)%(floor-waterY-10);
      const x=w*(i%2?.91:.07)+Math.sin(time+i)*6;
      glyph(i%3?'o':'O',x,floor-travel,colors.water,.3+(i%3)*.08);
    }
    for(let row=waterY+u*2;row<floor-u;row+=u*2)for(let x=40;x<w-40;x+=cw*6){
      if(Math.sin(x*19+row*13)>.9)glyph('.',x,row,colors.water,.12);
    }
    for(const f of food)glyph(':',f.x,f.y,colors.food,.9);
    animal(colors);
    canvas.dataset.state=paused?'paused':food.length?'feeding':'swimming';
    canvas.dataset.eaten=String(eaten);canvas.dataset.food=String(food.length);
  }
  function feed(p){
    if(paused){paused=false;syncPause();}
    if(food.length>=25){say('Корм ещё есть — аксолотль скоро его найдёт');return;}
    const x=clamp(p.x,cw*19,w-cw*19),y=clamp(p.y,95,h-125);
    for(let i=0;i<5;i++)food.push({x:clamp(x+rand(-23,23),cw*19,w-cw*19),y:Math.min(y+rand(-6,6),h-125),born:time,sink:rand(9,14)});
    say('Корм медленно опускается — аксолотль заметил!');draw();
  }
  function update(dt){
    time+=dt;pet.chew=Math.max(0,pet.chew-dt);
    food=food.filter(f=>time-f.born<65);
    for(const f of food)f.y=Math.min(h-125,f.y+f.sink*dt);
    if(target&&!food.includes(target))target=null;
    if(!target&&food.length)target=[...food].sort((a,b)=>Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y))[0];
    if(pet.chew>0)return;
    const goal=bounds(target?{x:target.x,y:target.y+u*2.5}:{x:w*.5+Math.sin(time*.16)*w*.16,y:h*.59+Math.cos(time*.21)*h*.12});
    const dx=goal.x-pet.x,dy=goal.y-pet.y,dist=Math.hypot(dx,dy),step=Math.min(dist,dt*(target?66:23));
    if(dist>1){pet.x+=dx/dist*step;pet.y+=dy/dist*step;pet.phase+=dt*(target?5:2);if(Math.abs(dx)>3)pet.dir=dx>0?1:-1;}
    if(target&&Math.hypot(target.x-pet.x,target.y-(pet.y-u*2.5))<u*2.8){
      food=food.filter(f=>f!==target);target=null;pet.chew=.65;eaten++;counter.textContent=String(eaten);
      say(food.length?'Ам! Ещё один кусочек':'Всё съел и снова улыбается');
    }
  }
  function syncPause(){pauseButton.textContent=paused?'Продолжить':'Пауза';pauseButton.setAttribute('aria-pressed',String(paused));last=0;say(paused?'Тихая минутка в аквариуме':'Аксолотль исследует аквариум');draw();}
  const randomFeed=()=>feed({x:w*(.25+Math.random()*.5),y:h*.35});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=canvas.getBoundingClientRect();if(e.clientY-r.top<66||e.clientY-r.top>h-65)return;feed({x:e.clientX-r.left,y:e.clientY-r.top});});
  canvas.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();randomFeed();}if(e.code==='Space'){e.preventDefault();paused=!paused;syncPause();}});
  document.querySelector('#feed-axolotl').addEventListener('click',randomFeed);
  pauseButton.addEventListener('click',()=>{paused=!paused;syncPause();});
  window.addEventListener('scenechange',()=>{if(!panel.hidden)resize();last=0;});
  new ResizeObserver(()=>{if(!panel.hidden)resize();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;});
  function tick(now){const dt=last?Math.min((now-last)/1000,.04):0;last=now;if(!panel.hidden&&!document.hidden){if(!paused)update(dt);draw();}requestAnimationFrame(tick);}
  syncPause();if(!panel.hidden)resize();requestAnimationFrame(tick);
})();
