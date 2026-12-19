(() => {
  const root=document.documentElement,cover=document.querySelector('#cover');
  const stage=cover.querySelector('.premiere'),hit=cover.querySelector('.enter-horse');
  const curtain=document.querySelector('.curtain');
  const canvas=cover.querySelector('#embers'),c=canvas.getContext('2d');
  const motion=document.querySelector('#motion'), full=document.querySelector('#full');
  const paused=()=>reducedMotion.matches||root.hasAttribute('data-paused');
  const isCover=()=>root.dataset.scene==='cover'&&!document.querySelector('dialog[open]');
  let w,h,compact,art,ax,ay,frame=0,last,time=0,transition=0,stageTime=0,px=0,py=0,x=0,y=0,hot=0,hover=0;
  const trail=[],{rnd}=inkTools(c,117);
  const dust=Array.from({length:84},()=>Array.from({length:6},rnd));
  const draw=inkScroll(cover,wake);
  const title=cover.querySelector('.cover-content');
  let waiting=true,skipArrival=false,titleLeft,titleWidth;
  function size(){
    w=innerWidth;h=innerHeight;
    compact=w/h<=1.2&&h>520;
    art=hit.offsetWidth;ax=hit.offsetLeft;ay=hit.offsetTop;
    titleLeft=title.offsetLeft;titleWidth=title.offsetWidth;
    const dpr=Math.min(devicePixelRatio,1.65,2550/w);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    wake();
  }
  const clamp=a=>Math.min(1,Math.max(0,a));
  function geese(t,show){
    const unit=art/600;
    c.save();c.translate(ax-art*(compact?.37:.415)+Math.sin(t*.32)*art*.047+x*9,
      ay-art*(compact?.195:.26)+4*Math.sin(t*.74)-y*8);
    c.scale(unit,unit);
    for(const [k,[a,b,r]] of [[-54,22,.55],[-21,4,.76],[8,14,.68],[43,-5,.96],[76,-14,.72]].entries()){
      const flap=Math.sin(4.7*t+2.4*k)*6.5-2;
      c.save();c.translate(a+5*Math.sin(t*.73+k),b+3*Math.sin(t*1.2+k));c.scale(r,r);
      c.fillStyle='#503425';c.globalAlpha=(.44+r*.34)*clamp((show-.2)*1.8);
      c.beginPath();c.moveTo(-15,flap+3);c.quadraticCurveTo(-5,flap-3,0,0);
      c.quadraticCurveTo(3,flap-4,12,flap-3);
      c.quadraticCurveTo(4,flap,2,1);c.lineTo(6,1.4);c.lineTo(-3,2.3);
      c.quadraticCurveTo(-6,flap,-15,flap+3);c.fill();c.restore();
    }
    c.restore();
  }
  function scatter(pose,t){
    const {bx,by,scale,show}=pose;
    const q=art*scale/1200;
    c.save();
    c.translate(ax+art*bx*.01,ay+art*by/150);
    c.scale(q,q);c.translate(-600,-400);
    for(let i=0;i<dust.length;i++){
      const [a,b,e,r,s,f]=dust[i];
      const phase=(a+stageTime*(.11+b*.15))%1;
      const mode=i%4;
      const hX=[288,793,149,414][mode],hY=[760,205,447,740][mode];
      const dx=hX-((mode===1?355:236)+144*hover)*phase;
      const dy=hY+phase*(mode===1?-134:mode===2?64:-32)+(e-.5)*(86+160*phase)+13*Math.sin(t*1.3+s*6);
      const size=1.3+r**3*4.9;
      const density=clamp((show-.28)*1.65)*Math.sin(phase*Math.PI)*(mode===1?.54:.78);
      c.save();c.translate(dx,dy);c.rotate(t*f+s*6);
      c.globalAlpha=density;
      c.fillStyle=i%5===0?'#2f241e':i%3===1?'#cd4b18':'#e9a433';
      c.beginPath();c.moveTo(0,size);c.lineTo(size*.64,-size*.91);c.lineTo(-size*.84,-size*.12);c.closePath();c.fill();
      c.restore();
    }
    c.restore();
    c.save();
    for(const z of trail){
      const k=(t-z.at)/.71;
      if(k>=1||k<0)continue;
      const x=z.x-k*z.speed,y=z.y-k*z.lift+k*k*24;
      c.globalAlpha=(1-k)*.7;c.fillStyle=z.c;
      c.beginPath();c.ellipse(x,y,z.r*(1-k)*1.55,z.r*(1-k),-.44,0,6.29);c.fill();
    }
    c.restore();
    while(trail.length&&trail[0].at<t-.71)trail.shift();
  }
  function paint(now){
    frame=0;
    if(!isCover()||document.hidden)return;
    if(!art)size();
    if(waiting){
      // 首次加载和重播从相同的画外位置开始。解码时间不计入行程。
      if(!draw.ready())return;
      waiting=false;
      cover.classList.remove('preparing');
      if(!skipArrival)cover.classList.add('opening');
      last=now;
    }
    const still=paused(),dt=still?0:Math.min(.075,Math.max(0,(now-last)/1000||0));last=now;
    time+=dt;stageTime+=dt*(1+1.85*hover);
    const d=1-Math.exp(-dt*6);
    x+=(px-x)*d;y+=(py-y)*d;hover+=(hot-hover)*d;
    const journey=transition?clamp((now-transition)/830)**2:0;
    cover.style.setProperty('--mx',-x*(compact?2:14)+'px');
    cover.style.setProperty('--my',y*9+'px');
    cover.style.setProperty('--tx',x*10+'px');
    cover.style.setProperty('--ty',-y*6+'px');
    c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,w,h);
    const pose=draw({t:time,x,y,hot:hover,journey,still:skipArrival,dt,art,ax});
    // 横屏等马尾越过标题前段再落笔。竖屏的文字在马下方，可提前题字。
    if(!skipArrival&&!cover.classList.contains('inscribe')&&
       ((compact?pose.u>.37:pose.tail>w*.22)||pose.u>=.87))cover.classList.add('inscribe');
    // 水平题字的最右端始终落在马尾之后，即使设备偶尔丢帧。
    if(!compact&&!skipArrival&&pose.u<1){
      const edge=pose.tail-titleLeft-x*10-(.014+.055*(1-pose.tracking))*art;
      const feather=Math.min(38,titleWidth*.075);
      title.style.maskImage=edge>=titleWidth+feather?'none':
        'linear-gradient(90deg,black '+(edge-feather)+'px,transparent '+edge+'px)';
    }else if(title.style.maskImage)title.style.removeProperty('mask-image');
    geese(time,pose.show);
    scatter(pose,time);
    if(!still||transition)wake();
  }
  function wake(){if(!frame&&isCover())frame=requestAnimationFrame(paint)}
  function play(){
    px=py=x=y=hover=hot=stageTime=transition=time=0;trail.length=0;last=undefined;
    skipArrival=paused();
    waiting=true;
    cover.classList.remove('opening','inscribe');
    cover.classList.add('preparing');
    void cover.offsetWidth;
    size();
  }
  function enter(event){
    event?.preventDefault();
    if(transition||!isCover())return;
    if(paused()){location.hash='assessment';return}
    inkCurtain(curtain);
    transition=performance.now();
    stage.animate([{transform:'none'},{transform:'scale(1.53) rotate(-5deg)'}],{duration:865,easing:'cubic-bezier(.62,.04,.92,.5)'});
    cover.querySelector('.cover-content').animate([{opacity:1},{opacity:0,translate:'-34% 3%',rotate:'-10deg'}],{duration:400,fill:'forwards'});
    setTimeout(()=>{ if(transition && isCover())location.hash='assessment';transition=0 },780);
  }
  function onRoute(){
    transition=0;
    cover.querySelector('.cover-content').getAnimations().forEach(a=>a.cancel());
    if(isCover())play();
    else if(root.dataset.scene==='assessment' && !paused()){
      document.querySelector('#workbench').animate([
        {opacity:.1, transform:'perspective(1200px) translateZ(-490px) rotateX(17deg) rotateY(-15deg) rotateZ(6deg)'},
        {opacity:1,transform:'none'}
      ],{duration:910,easing:'cubic-bezier(.12,.74,.14,1)'});
    }
  }
  function label(button,name,path){
    button.setAttribute('aria-label',name);button.title=name;button.querySelector('path').setAttribute('d',path);
  }
  motion.addEventListener('click',()=>{
    if(transition)return;
    const stop=root.toggleAttribute('data-paused');
    last=undefined;
    if(stop){
      trail.length=0;
      if(waiting||time<.26)play();
    }else if(skipArrival){
      // 暂停状态回到封面已显示完整构图，恢复时接着原位置奔跑。
      skipArrival=false;
      time=Math.max(time,2.6);
      draw.settled();
    }
    label(motion, stop?'继续动效':'暂停动效',stop?'M6 4v16l13-8z':'M8 5v14m8-14v14');
    wake();
  });
  document.querySelector('#replay').onclick=()=>{if(transition)return;if(paused()&&!reducedMotion.matches)motion.click();play()};
  full.hidden=!document.fullscreenEnabled;
  full.onclick=()=> (document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>{full.hidden=true});
  document.addEventListener('fullscreenchange',()=>label(full,document.fullscreenElement?'退出全屏':'全屏',
    document.fullscreenElement?'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'));
  cover.addEventListener('pointermove',e=>{
    if(paused())return;
    px=e.clientX/w*2-1;py=1-e.clientY/h*2;
    hot=Number(!!e.target.closest('.enter-horse,.enter-assessment'));
    if(!e.target.closest('.film-head,.dossiers')&&trail.length<115){
      trail.push({x:e.clientX,y:e.clientY,at:time,speed:rnd()*42,lift:18+rnd()*55,r:.9+rnd()*2.8,c:['#311812','#9d421e','#faa228'][Math.floor(rnd()*3)]});
    }
  });
  cover.onpointerleave=()=>{px=py=hot=0};
  cover.querySelectorAll('a[href="#assessment"],.enter-horse').forEach(a=>a.addEventListener('click',enter));
  let delta=0, wheel=0, touch;
  cover.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||e.deltaY<=Math.abs(e.deltaX))return;
    e.preventDefault();if(e.timeStamp-wheel>170)delta=0;wheel=e.timeStamp;
    if((delta+=e.deltaY*(e.deltaMode?20:1))>30)enter();
  },{passive:false});
  cover.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0].clientY:null};
  cover.ontouchend=e=>{if(touch!=null && touch-e.changedTouches[0].clientY>48)enter();touch=null};
  addEventListener('keydown',e=>{
    if(isCover()&&!e.defaultPrevented&&['ArrowDown','PageDown'].includes(e.key))enter(e);
  });
  function preferences(){
    motion.hidden=reducedMotion.matches;
    document.querySelector('#replay').hidden=reducedMotion.matches;
    play();
  }
  addEventListener('hashchange',onRoute);
  addEventListener('resize',size);
  addEventListener('pageshow',wake);
  document.addEventListener('visibilitychange',()=>{ last=undefined;wake() });
  document.querySelector('#observatory').addEventListener('close',()=>{last=undefined;wake()});
  reducedMotion.addEventListener('change',preferences);
  preferences();
})();
