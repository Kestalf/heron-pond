(() => {
  'use strict';
  const canvas = document.querySelector('#scene');
  const ctx = canvas.getContext('2d');
  const pauseButton = document.querySelector('#pause');
  const speedInput = document.querySelector('#speed');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, cellW = 9, cellH = 13, cols = 0, rows = 0;
  let time = 0, last = 0, paused = reducedMotion, day = false, lastStep = -1;
  let ripples = [], frame = 0;
  const palettes = {
    night: {water:[79,116,96],bird:[220,229,194],reeds:[101,132,102],gold:[178,169,109]},
    day: {water:[99,133,111],bird:[46,72,55],reeds:[94,122,84],gold:[124,101,47]}
  };
  let palette = palettes.night;
  const head = [
    '                   __',
    '                 .\'  `.',
    '                 |  o  `--------.',
    '                 `-.  .--------\'',
    '                   |  |',
    '                   /  /',
    '                  /  /',
    '                 /  /',
    '                /  /',
    '                |  |',
    '                 \\  \\',
    '                  \\  \\',
    '          __..-----\'  /',
    '      _.-\'  . : :   /',
    '   .-\'   . : : :   /',
    ' <___.. . : : :  .\'',
    '      `--._____.-\'',
    '          \\  \\'
  ];
  const fract = n => n - Math.floor(n);
  const random = (x,y) => fract(Math.sin(x*127.1+y*311.7)*43758.5453);
  function resize() {
    const r=canvas.getBoundingClientRect(); width=r.width; height=r.height;
    if (!width || !height) return;
    const dpr=Math.min(devicePixelRatio||1,2); canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    cellH = width < 600 ? 10.3 : Math.min(14, height / 34);
    cellW = cellH * .61; cols=Math.ceil(width/cellW); rows=Math.ceil(height/cellH);
    ctx.font=`${cellH}px "Courier New",monospace`; ctx.textBaseline='middle';
    render();
  }
  function glyph(ch,x,y,color,alpha=1){
    if(alpha<=.015||x < -1||x>cols+1||y<-1||y>rows+1)return;
    ctx.fillStyle=`rgba(${color[0]},${color[1]},${color[2]},${Math.min(1,alpha)})`;
    ctx.fillText(ch,Math.round(x*cellW),Math.round(y*cellH));
  }
  function line(x1,y1,x2,y2,color,alpha=1,char){
    const dx=x2-x1,dy=y2-y1,n=Math.max(Math.abs(dx),Math.abs(dy))*1.3;
    const ch=char|| (Math.abs(dx)<.4?'|':dx*dy>0?'\\':'/');
    for(let i=0;i<=n;i++){const p=n?i/n:0;glyph(ch,Math.round(x1+dx*p),Math.round(y1+dy*p),color,alpha);}
  }
  function addRipple(x,y,strength=1){ripples.push({x,y,born:time,strength});if(ripples.length>35)ripples.shift();}
  function feet(x,y,phase){
    return [0,1].map(i=>{
      const a=phase+i*Math.PI, swing=Math.sin(a), lift=Math.max(0,Math.cos(a));
      return {hipX:x+10+i*2,hipY:y+17, x:x+10+i*2+swing*2.8, y:y+26-lift*2.1, kneeX:x+10+i*2+swing*1.2-1.2,kneeY:y+21.6, i};
    });
  }
  function render(){
    ctx.clearRect(0,0,width,height);
    const waterline=rows*.41;
    // A field of characters: still air above, flowing water below.
    for(let r=3;r<rows-2;r++)for(let c=2;c<cols-2;c++){
      const seed=random(c,r), water=r>waterline;
      if(!water){if(seed>.978)glyph('.',c,r,palette.water,.13+seed*.08);continue;}
      const wave=Math.sin(c*.17+r*.79+time*.34)+Math.sin(c*.071-r*.66-time*.24);
      const near=(r-waterline)/(rows-waterline);
      if(seed>.72 && wave>.15)glyph(wave>1.25?'~':'-',c,r,palette.water,.14+near*.2);
      else if(seed>.92)glyph('.',c,r,palette.water,.23);
    }
    // Distant shoreline and small stands of reeds, all made of type.
    for(let c=3;c<cols-3;c++){
      let y=rows*.40+Math.sin(c*.035)*.65;
      if(random(c,3)>.18)glyph(random(c,8)>.8?'~':'_',c,y,palette.reeds,.24);
    }
    for(const [location,seed] of [[.075,2],[.14,8],[.85,4],[.93,12]]){
      const rx=cols*location, ry=rows*.405;
      for(let j=0;j<6;j++){
        const h=2+random(j,seed)*5, sway=Math.sin(time*.6+seed+j*.4)*.65;
        line(rx+j*.8,ry,rx+j*.8+sway,ry-h,palette.reeds,.27,j%2?'/':'|');
        if(j%2===0)glyph(':',rx+j*.8+sway,ry-h-.5,palette.reeds,.4);
      }
    }
    // Each footfall creates a persistent expanding ellipse in the water plane.
    ripples=ripples.filter(p=>time-p.born<7.5);
    for(const p of ripples){
      const age=time-p.born;
      for(let ring=0;ring<2;ring++){
        const a=age-ring*.45;if(a<0)continue;
        const rx=1+a*3.7*p.strength,ry=.3+a*.78*p.strength;
        for(let c=Math.floor(p.x-rx);c<=p.x+rx;c++){
          const k=(c-p.x)/rx;if(Math.abs(k)>1)continue;
          const yy=ry*Math.sqrt(1-k*k),fade=(1-age/7.5)*(.48-ring*.13);
          glyph(Math.abs(k)>.9?(k>0?')':'('):'~',c,p.y+yy,palette.water,fade);
          glyph('~',c,p.y-yy,palette.water,fade*.65);
        }
      }
    }
    const travel=Math.sin(time*.085)*Math.min(cols*.14,22);
    const x=cols*.49-14+travel, y=Math.max(3,rows*.69-26)+Math.sin(time*2.2)*.10;
    const phase=time*2.2, birdFeet=feet(x,y,phase);
    const step=Math.floor((phase+Math.PI/2)/Math.PI);
    if(step!==lastStep){
      if(lastStep>=0){const f=birdFeet[(step-1)%2];addRipple(f.x,f.y+.4);}
      lastStep=step;
    }
    // Soft, broken reflection, distorted by the very same water motion.
    const mirror=y+26.8;
    for(let r=6;r<head.length;r++)for(let c=0;c<head[r].length;c++){
      const ch=head[r][c];if(ch===' '||random(c,r)<.30)continue;
      const yy=mirror+(head.length-r)*.43;
      glyph(ch,x+c+Math.sin(yy*1.3+time*1.7)*1.3,yy,palette.bird,.055+(r/head.length)*.07);
    }
    for(const f of birdFeet){
      const a=f.i===0?.6:.95;
      line(f.hipX,f.hipY,f.kneeX,f.kneeY,palette.gold,a);
      line(f.kneeX,f.kneeY,f.x,f.y,palette.gold,a);
      glyph('_',f.x,f.y,palette.gold,a);glyph('_',f.x+1,f.y,palette.gold,a);
    }
    for(let r=0;r<head.length;r++)for(let c=0;c<head[r].length;c++){
      const ch=head[r][c];if(ch===' ')continue;
      const sway=r<12?Math.sin(time*.68)*.42*(1-r/15):0;
      const gold=(r===2&&c>24)||(r===3&&c>24);
      glyph(ch,x+c+sway,y+r,gold?palette.gold:palette.bird,ch==='o'?1:.88);
    }
  }
  function tick(now){
    const dt=last?Math.min((now-last)/1000,.05):0; last=now;
    const active=!document.querySelector('#pond-view').hidden && !document.hidden;
    if(!paused && active)time+=dt*Number(speedInput.value);
    if(active && (!paused || frame===0))render();
    frame++; requestAnimationFrame(tick);
  }
  function updatePause(){
    document.body.classList.toggle('paused',paused);
    pauseButton.setAttribute('aria-label',paused?'Продолжить анимацию':'Приостановить анимацию');
    pauseButton.setAttribute('aria-pressed',String(paused));
    document.querySelector('#pause-label').textContent=paused?'Продолжить':'Пауза';
    document.querySelector('#status').textContent=paused?'Мгновение тишины':'Цапля гуляет';
    document.querySelector('#pause-icon').innerHTML=paused?'<path d="m6 3 11 7-11 7z"/>':'<path d="M5 4h3v12H5zm7 0h3v12h-3z"/>';
  }
  pauseButton.addEventListener('click',()=>{paused=!paused;updatePause();});
  document.querySelector('#theme').addEventListener('click',()=>{
    day=!day;document.body.classList.toggle('day',day);palette=day?palettes.day:palettes.night;
    document.querySelector('#time-label').textContent=day?'УТРО НА МЕЛКОВОДЬЕ':'НОЧЬ НА МЕЛКОВОДЬЕ';
    document.querySelector('#theme').setAttribute('aria-label',day?'Включить ночной свет':'Включить дневной свет');
    document.querySelector('meta[name="theme-color"]').content=day?'#e6eddf':'#0b1715';
    render();
  });
  canvas.addEventListener('pointerdown',e=>{
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/cellW,y=(e.clientY-rect.top)/cellH;
    if(y<rows*.4)return;
    addRipple(x,y,1.5);render();
  });
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body&&!document.querySelector('#pond-view').hidden){e.preventDefault();paused=!paused;updatePause();}});
  document.addEventListener('visibilitychange',()=>{last=0;});
  new ResizeObserver(resize).observe(canvas);
  updatePause();resize();requestAnimationFrame(tick);
})();
