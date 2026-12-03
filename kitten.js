(() => {
  'use strict';
  const canvas = document.querySelector('#kitten-scene');
  const ctx = canvas.getContext('2d');
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panel = document.querySelector('#kitten-view');
  const pauseButton = document.querySelector('#kitten-pause');
  const status = document.querySelector('#kitten-status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, unit = 14, cw = 8.4, active = false;
  let paused = reducedMotion, last = 0, clock = 0, catches = 0, catchable = true;
  let drag = null, pointer = null, target = null, flight = null, moving = false;
  let trail = [], prints = [], sparks = [], lastPrint = 0, blink = 0;
  let autoAt = 3, userUntil = 0, autoplays = 0;
  const cat = {x:0,y:0,vx:0,vy:0,direction:1,phase:0,pounce:0};
  const yarn = {x:0,y:0,vx:0,vy:0,spin:0};
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const rand = (a,b) => a + Math.random()*(b-a);
  function say(text){ if(status.textContent!==text)status.textContent=text; }
  function bounds(p, margin){
    p.x=clamp(p.x,margin,width-margin);
    p.y=clamp(p.y,Math.max(p===cat?unit*18+22:unit*13+42,height*.45),height-66);
    return p;
  }
  function setPaused(value){
    paused=value; pauseButton.textContent=paused?'Продолжить':'Пауза';
    pauseButton.setAttribute('aria-pressed',String(paused));
    document.body.classList.toggle('kitten-paused',paused);
    say(paused?'Маленький перерыв':catchable?'Котёнок ищет клубок':'Мур-р. Сейчас снова поиграем.');
    last=0; draw();
  }
  const scenes={
    pond:{title:'Побыть у воды.',description:'Цапля идёт своим шагом.<br>Вода помнит каждое касание.'},
    kitten:{title:'Ещё один клубок.',description:'Сам себе охотник.<br>Но с вами играть ещё интереснее.'},
    rabbit:{title:'Морковка сама себя не съест.',description:'Найти. Вытащить. Схрумкать.<br>А потом ещё одну.'},
    dog:{title:'Ну брось ещё раз!',description:'Бордер-колли всегда готов.<br>Особенно если у вас косточка.'},
    ducks:{title:'Все утята — за мамой.',description:'Тихое озеро, маленькая стайка.<br>И зёрнышки, ради которых стоит свернуть.'},
    axolotl:{title:'Привет из-под воды.',description:'Никуда не спешит.<br>Шевелит жабрами. Немножко улыбается.'}
  };
  function selectScene(name,updateHash=true){
    if(!scenes[name])name='pond';
    active=name==='kitten';
    for(const key of Object.keys(scenes))document.querySelector('#'+key+'-view').hidden=key!==name;
    tabs.forEach(t=>{const selected=t.id===name+'-tab';t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;});
    document.body.classList.toggle('kitten-active',active);
    document.querySelector('#scene-title').textContent=scenes[name].title;
    document.querySelector('#scene-description').innerHTML=scenes[name].description;
    if(updateHash)history.replaceState(null,'',name==='pond'?location.pathname+location.search:'#'+name);
    if(active)resize();else endDrag();
    window.dispatchEvent(new CustomEvent('scenechange',{detail:name}));last=0;
  }
  tabs.forEach((tab,index)=>{
    const name=tab.id.replace('-tab','');
    tab.addEventListener('click',()=>selectScene(name));
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      selectScene(tabs[next].id.replace('-tab',''));tabs[next].focus();
    });
  });
  window.addEventListener('hashchange',()=>selectScene(location.hash.slice(1),false));
  function resize(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const oldWidth=width,oldHeight=height; width=rect.width;height=rect.height;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    unit=width<600?10:13;cw=unit*.61;
    if(!oldWidth){cat.x=width*.32;cat.y=height*.67;yarn.x=width*.69;yarn.y=height*.69;}
    else{
      for(const p of [cat,yarn]){p.x*=width/oldWidth;p.y*=height/oldHeight;}
      if(target){target.x*=width/oldWidth;target.y*=height/oldHeight;}
      flight=null;trail=[];prints=[];sparks=[];
    }
    bounds(cat,cw*15);bounds(yarn,unit*4.8);if(target)bounds(target,unit*4.8);draw();
  }
  function glyph(ch,x,y,color,alpha=1){
    ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);ctx.globalAlpha=1;
  }
  function textArt(rows,x,y,color,alpha=1,mirror=false){
    const swaps={'/':'\\','\\':'/','(':")",')':'(','<':'>','>':'<',"'":'`','`':"'"};
    rows.forEach((row,r)=>[...row].forEach((char,c)=>{
      if(char!==' ')glyph(mirror?(swaps[char]||char):char,x+(mirror?-c:c)*cw,y+r*unit,color,alpha);
    }));
  }
  function drawKitten(x,y,running,day){
    const dir=cat.direction;
    const outline=day?'#5a4938':'#e4d1ab';
    const stripe=day?'#9a7952':'#927b58';
    const nose=day?'#b75f7c':'#efadc4';
    const art=(rows,px,py,color=outline)=>textArt(rows,x+dir*px*cw,y+py*unit,color,1,dir<0);
    const sway=Math.sin(clock*3)*.45;
    art([' .-.','(  /','| |','| |','| |','|  \\', ' \\  `-.',"  `---'"],-15+sway,-16);
    art([
      '      .-""""-.',
      '   .-\'        `-.',
      ' .\'              `.',
      '/                  \\',
      '(                   `-.',
      ' \\     .----.          )',
      '  `-.__/      \\_____.-\''
    ],-12,-10);
    art(['  / /',' / /      / /','         / /'], -7,-9,stripe);
    // Open spaces keep the face and individual paws readable at small sizes.
    art([
      ' /\\     /\\',
      '/  \\___/  \\',
      '(         )',
      blink>0?'|  -   -  |':'|  o   o  |',
      '=\\   ^   /=',
      '  `-.w.-\''
    ],6,-12);
    art(['^'],11,-8,nose);
    const step=running?Math.sin(cat.phase):0;
    art(step>.2?[' / /','(_/']:[' | |','(__)'],-8,-3);
    art(step<-.2?[' / /','(_/']:[' | |','(__)'],-5,-3,stripe);
    art(step<-.2?['  / /',' (_/___']:['  | |','  (___)'],6,-3);
    art(step>.2?[' / /','(_/']:[' | |','(__)'],9,-3,stripe);
  }
  function yarnHeight(){return flight?Math.sin(Math.PI*clamp(flight.age/flight.duration,0,1))*Math.min(90,height*.2):0;}
  function draw(){
    if(!width||!active)return;
    const day=document.body.classList.contains('day');
    const floor=day?'#72836b':'#64806a',warm=day?'#b8547d':'#ee9fbf';
    ctx.clearRect(0,0,width,height);ctx.font=`${unit}px "Courier New",monospace`;ctx.textBaseline='middle';
    // The whole room is typeset, including the carpet and the loose thread.
    for(let y=height*.32;y<height-40;y+=unit*2){
      for(let x=24;x<width-20;x+=cw*3){
        const n=Math.sin(x*12.989+y*78.233)*43758.54,seed=n-Math.floor(n);
        if(seed>.69)glyph(seed>.9?':':'.',x,y,floor,.15+(y/height)*.12);
      }
    }
    for(let x=26;x<width-25;x+=cw)glyph('_',x,height*.27+Math.sin(x*.008)*3,floor,.22);
    const rugY=height*.82;
    for(let x=36;x<width-36;x+=cw*2)glyph('-',x,rugY,floor,.14);
    for(const p of prints)glyph(p.side?'·':':',p.x,p.y,floor,Math.max(0,1-p.age/3)*.5);
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i],distance=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.ceil(distance/cw);
      for(let j=0;j<steps;j++){const t=j/Math.max(1,steps);glyph('~',a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,warm,.12+.22*i/trail.length);}
    }
    if(target){
      const alpha=.25+.12*Math.sin(clock*6);glyph('+',target.x-3,target.y,floor,alpha);
      if(flight)glyph('(   )',target.x-18,target.y+8,warm,.25);
    }
    const speed=Math.hypot(cat.vx,cat.vy),running=speed>12&&!paused&&!drag?.cat;
    const bob=running?Math.abs(Math.sin(cat.phase))*4:Math.sin(clock*2)*1.2;
    const hop=cat.pounce>0?Math.sin((1-cat.pounce/.48)*Math.PI)*16:0;
    const catY=cat.y-bob-hop;
    glyph('._ _ _ _ _ _ _ _.',cat.x-cw*7,cat.y+unit*.65,floor,.2);
    drawKitten(cat.x,catY,running,day);
    const lift=yarnHeight();
    glyph('( _ _ _ _ _ )',yarn.x-cw*6,yarn.y+unit*.5,floor,.22);
    const ball = Math.floor(yarn.spin)%2===0?[
      '    .-~~~~-.',
      '  .\' / /\\  `.',
      ' / / /  \\ \\ \\',
      '| | / /\\ \\ | |',
      '| \\ \\ \\/ / / |',
      '|  \\_\\__/ /  |',
      ' \\  / /  /  /',
      '  `._/__/_.\'',
      '     `--\''
    ]:[
      '    .-~~~~-.',
      '  .\' \\ \\/ /`.',
      ' / \\ \\  / / \\',
      '| | \\ \\/ / | |',
      '| / / /\\ \\ \\ |',
      '|  / /__\\_\\  |',
      ' \\  \\ \\  \\  /',
      '  `._\\__\\_.\'',
      '     `--\''
    ];
    textArt(ball,yarn.x-cw*6.5,yarn.y-unit*7.5-lift,warm,1);
    for(const p of sparks){
      const age=clock-p.born;glyph(p.ch,p.x+p.vx*age,p.y+p.vy*age+35*age*age,warm,Math.max(0,1-age/.9));
    }
    if(cat.pounce>0)glyph(!catchable?'purrr':'mrr?',cat.x-cw*2,catY-unit*17,warm,.7);
    canvas.dataset.catX=String(Math.round(cat.x));canvas.dataset.catY=String(Math.round(cat.y));
    canvas.dataset.yarnX=String(Math.round(yarn.x));canvas.dataset.yarnY=String(Math.round(yarn.y));
    canvas.dataset.catches=String(catches);canvas.dataset.state=paused?'paused':drag?'dragging':flight?'throwing':moving?'chasing':'resting';
    canvas.dataset.autoplays=String(autoplays);
  }
  function startChase(){
    catchable=true;cat.pounce=0;
    say('Котёнок бежит за клубком');
  }
  function throwTo(point){
    userUntil=clock+4;
    if(paused)setPaused(false);
    const dest=bounds({...point},unit*4.8),from={x:yarn.x,y:yarn.y};
    target=dest;flight={from,to:dest,age:0,duration:clamp(Math.hypot(dest.x-from.x,dest.y-from.y)/650,.3,.85)};
    yarn.vx=0;yarn.vy=0;trail=[];startChase();
  }
  function throwRandom(){
    // Place it far enough away to get a proper chase, even on a phone.
    const x=cat.x<width*.5?rand(width*.65,width-unit*5):rand(unit*5,width*.35);
    throwTo({x,y:rand(Math.max(unit*13+42,height*.48),height-75)});
  }
  function playByHimself(){
    const direction=yarn.x>width*.5?-1:1;
    yarn.vx=direction*rand(width<600?230:330,width<600?360:520);
    yarn.vy=rand(-65,65);flight=null;target=null;trail=[];
    startChase();cat.pounce=.48;autoplays++;autoAt=Infinity;
    say('Поддел лапкой — и вдогонку!');
  }
  function update(dt){
    clock+=dt;blink=Math.sin(clock*1.1)>0.996?.12:Math.max(0,blink-dt);
    cat.pounce=Math.max(0,cat.pounce-dt);
    prints=prints.filter(p=>(p.age+=dt)<3);sparks=sparks.filter(p=>clock-p.born<.9);
    if(flight){
      const f=flight;f.age+=dt;const t=clamp(f.age/f.duration,0,1),ease=1-(1-t)**2;
      yarn.x=f.from.x+(f.to.x-f.from.x)*ease;yarn.y=f.from.y+(f.to.y-f.from.y)*ease;yarn.spin+=dt*15;
      if(t>=1){flight=null;target=null;}
    }else if(!drag?.yarn){
      yarn.x+=yarn.vx*dt;yarn.y+=yarn.vy*dt;
      const prev={x:yarn.x,y:yarn.y};bounds(yarn,unit*4.8);
      if(prev.x!==yarn.x)yarn.vx*=-.5;if(prev.y!==yarn.y)yarn.vy*=-.5;
      const decay=Math.exp(-3.3*dt);yarn.vx*=decay;yarn.vy*=decay;
      yarn.spin+=Math.hypot(yarn.vx,yarn.vy)*dt*.025;
    }
    if(!trail.length||Math.hypot(yarn.x-trail.at(-1).x,yarn.y-trail.at(-1).y)>8){trail.push({x:yarn.x,y:yarn.y});if(trail.length>36)trail.shift();}
    const dx=yarn.x-cat.x,dy=yarn.y-cat.y,distance=Math.hypot(dx,dy);
    const stop=cw*24;
    moving=catchable&&distance>stop;
    if(!drag?.cat){
      const maxSpeed=width<600?190:245;
      const velocity=moving?Math.min(maxSpeed,(distance-stop)*3.6):0;
      const smooth=1-Math.exp(-9*dt);
      cat.vx+=((distance?dx/distance*velocity:0)-cat.vx)*smooth;
      cat.vy+=((distance?dy/distance*velocity:0)-cat.vy)*smooth;
      cat.x+=cat.vx*dt;cat.y+=cat.vy*dt;bounds(cat,cw*15);
      if(Math.abs(dx)>8)cat.direction=dx>0?1:-1;
      const speed=Math.hypot(cat.vx,cat.vy);cat.phase+=speed*dt*.07;
      if(speed>30&&clock-lastPrint>.13){
        prints.push({x:cat.x,y:cat.y+unit*.3,age:0,side:Math.floor(cat.phase)%2});lastPrint=clock;
      }
      if(distance<stop+5&&catchable&&!flight&&!drag?.yarn&&Math.hypot(yarn.vx,yarn.vy)<60){
        catchable=false;catches++;cat.pounce=.48;moving=false;autoAt=clock+rand(1.7,3.2);
        document.querySelector('#catch-count span').textContent=String(catches);
        say('Поймал! Мур-р. Сейчас подденет лапкой.');
        for(let i=0;i<7;i++)sparks.push({x:yarn.x,y:yarn.y-unit*2,born:clock,vx:rand(-45,45),vy:rand(-65,-20),ch:i%2?'+':'.'});
      }
    }
    if(!catchable&&!drag&&clock>=autoAt&&clock>=userUntil)playByHimself();
  }
  function position(e){const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};}
  function endDrag(){
    if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
    drag=null;pointer=null;canvas.style.cursor='crosshair';
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();canvas.focus({preventScroll:true});
    userUntil=clock+4;
    const p=position(e),ballDistance=Math.hypot(p.x-yarn.x,p.y-(yarn.y-unit*4-yarnHeight()));
    const catHit=Math.abs(p.x-cat.x)<cw*17&&p.y>cat.y-unit*17&&p.y<cat.y+unit;
    if(ballDistance<unit*4.5||catHit){
      const isYarn=ballDistance<unit*4.5;
      if(paused)setPaused(false);
      const subject=isYarn?yarn:cat;
      drag={id:e.pointerId,yarn:isYarn,cat:!isYarn,offsetX:subject.x-p.x,offsetY:subject.y-p.y,moved:false};
      pointer={x:p.x,y:p.y,at:performance.now()};canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor='grabbing';flight=null;target=null;yarn.vx=0;yarn.vy=0;cat.vx=0;cat.vy=0;
      if(isYarn)startChase();else say('Котёнок у вас на руках');
    }else throwTo(p);
    draw();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    userUntil=clock+4;
    const p=position(e),now=performance.now(),dt=Math.max(.012,(now-pointer.at)/1000);
    const subject=drag.yarn?yarn:cat;
    subject.x=p.x+drag.offsetX;subject.y=p.y+drag.offsetY;bounds(subject,drag.yarn?unit*4.8:cw*15);
    if(drag.yarn){
      yarn.vx=clamp((p.x-pointer.x)/dt,-1100,1100);yarn.vy=clamp((p.y-pointer.y)/dt,-700,700);yarn.spin+=.2;
    }
    if(Math.hypot(p.x-pointer.x,p.y-pointer.y)>2)drag.moved=true;
    pointer={...p,at:now};draw();
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    userUntil=clock+4;
    if(drag.yarn&&performance.now()-pointer.at>90){yarn.vx=0;yarn.vy=0;}
    const wasCat=drag.cat;endDrag();if(wasCat)startChase();draw();
  });
  canvas.addEventListener('pointercancel',()=>{endDrag();yarn.vx=0;yarn.vy=0;});
  canvas.addEventListener('lostpointercapture',()=>{drag=null;pointer=null;canvas.style.cursor='crosshair';});
  canvas.addEventListener('keydown',e=>{
    const arrows={ArrowLeft:[-45,0],ArrowRight:[45,0],ArrowUp:[0,-35],ArrowDown:[0,35]};
    if(arrows[e.key]){e.preventDefault();const d=arrows[e.key];throwTo({x:(target?.x??yarn.x)+d[0],y:(target?.y??yarn.y)+d[1]});}
    else if(e.code==='Space'){e.preventDefault();setPaused(!paused);}
    else if(e.key==='Escape')endDrag();
  });
  pauseButton.addEventListener('click',()=>{endDrag();setPaused(!paused);});
  document.querySelector('#throw-yarn').addEventListener('click',throwRandom);
  new ResizeObserver(()=>{if(active)resize();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)endDrag();});
  function tick(now){
    const dt=last?Math.min((now-last)/1000,.035):0;last=now;
    if(active&&!document.hidden){if(!paused)update(dt);draw();}
    requestAnimationFrame(tick);
  }
  setPaused(paused);selectScene(location.hash.slice(1),false);requestAnimationFrame(tick);
})();
