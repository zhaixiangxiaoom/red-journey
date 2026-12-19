// 以落蹄点为基准做跟拍。镜头逐渐追上马，整个开场和常态共用一步态时钟。
function runInPath(turns,ax,art,step){
  const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>v*v*(3-2*v);
  const gx=836/1536,gy=905/1536,grade=Math.tan(.164);
  const small=.74, length=ax/art+gx-.5+small*.46+.044;
  const coast=.38,normal=1-coast/2,mean=(small+1)/2;
  const strideWidth=step*.927*Math.cos(.164)/1536;
  // 按屏宽算起跑距离，入画前已经进入正常步频。超宽屏给横移速度留出余量。
  const cycles=Math.min(4.38,length/(mean*normal*strideWidth));
  const u=clamp(turns/cycles),v=clamp((u-1+coast)/coast);
  const tracking=smooth(v);
  // 平滑变速曲线的积分。前段位移等于落蹄距离，后段由跟拍吸收前进速度。
  const q=clamp((u-coast*v**3*(1-v/2))/normal);
  const scale=small+(1-small)*smooth(q);
  const progress=(small*q+(1-small)*q**3*(1-q/2))/mean;
  const r=Math.max(0,length*(1-progress));
  const bend=.037;
  const ground=d=>d*(grade-bend*d/length);
  return {u,tracking,progress,length,scale,gx,gy,ground,dx:-r,dy:ground(r),
    angle:-Math.atan(grade-2*bend*r/length)};
}
// 入画途中的飞白留在坡面上，马经过后从左向右收笔。
function approachTrail(canvas,path){
  const {gx,gy,length,ground}=path;
  const width=length+.05,height=ground(length)+.19;
  const r=Math.min(870,2700/width);
  canvas.width=Math.round(width*r);canvas.height=Math.round(height*r);
  const c=canvas.getContext('2d'),{rnd,brush,splash}=inkTools(c,581);
  canvas.style.left=(gx-length)*100+'%';
  canvas.style.top=(gy-.082)*150+'%';
  canvas.style.width=width*100+'%';canvas.style.height=height*150+'%';
  const y=x=>(.082+ground(length-x))*r;
  for(const [start,end,offset,fat,color,alpha,strokes] of [
    [0,0,.013,.049,'#8f6e51',.095,105],
    [0,.15,.008,.018,'#191719',.23,78],
    [.04,.23,.021,.008,'#d46a2b',.27,48],
    [0,.035,.017,.006,'#ffba4f',.49,34],
    [0,.27,-.008,.023,'#45362d',.14,65]
  ]){
    const x1=start*length,x2=length*(1-end);
    const middle=y((x1+x2)/2)-(y(x1)+y(x2))/2;
    brush(x1*r,y(x1)+r*offset,x2*r,y(x2)+r*offset,middle,fat*r,color,alpha,strokes);
  }
  for(let i=0;i<510;i++){
    const x=length*rnd();
    splash(x*r,y(x)+(.45-rnd())*.098*r*rnd(),r*(.00062+.0037*rnd()**5),
      i%6===0?'#dd6319':'#2c231e',.11+.53*rnd());
  }
}
function inkScroll(cover,wake){
  const holder=cover.querySelector('.ink-scene'),wash=holder.querySelector('.sweep');
  const trail=holder.querySelector('.approach'),horse=holder.querySelector('.ink-horse');
  const hit=cover.querySelector('.enter-horse');
  const drawing=holder.querySelector('.painted'),ctx=drawing.getContext('2d');
  const clamp=x=>Math.min(1,Math.max(0,x));
  paintRidge(wash);
  const motion=horseMotion();
  let trailLength=0,tracking=0;
  const {tau,distance,wrap}=motion;
  const contact=[],lastContacts=new Set();
  const render=paintGallop(motion,wake);
  let strides=motion.start;
  const ripples=[];
  const targetSize=width=>Math.min(.69,Math.max(.38,width*devicePixelRatio*1.16/1536));
  const tracks=Array.from({length:64},(_,i)=>[i/64,(Math.sin(i*112.7)*.5+.5),Math.cos(i*49)*.5+.5]);
  function ground(c,pose,travel){
    c.save();
    // 短笔触沿坡面后掠，接触时与蹄底保持相对静止。
    for(const [f,g,k] of tracks){
      const u=wrap(f-strides),xx=(u-.5)*distance;
      if(Math.abs(xx)>740)continue;
      c.globalAlpha=.49*(1-(xx/740)**2)**2;
      c.strokeStyle=k<.43?'#34221a':k<.72?'#e46f19':'#fff1bb';
      c.lineWidth=1+g*2.6;
      const yy=(g-.5)*67;
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-15-66*k,yy+1.4);c.stroke();
    }
    for(let i=ripples.length-1;i>=0;i--){
      const r=ripples[i],age=strides-r.start;
      const x=r.x-age*distance;
      if(age>.45||x< -810){ripples.splice(i,1);continue}
      const life=1-age/.45;
      c.save();c.translate(x,r.y);c.scale(1,.119);
      const alpha=clamp((x+810)/310)*life;
      const spread=42+162*(1-life*life);
      c.globalAlpha=.30*alpha;
      const ink=c.createRadialGradient(0,0,2,0,0,spread);
      ink.addColorStop(0,'#201919');ink.addColorStop(.56,'#35272390');ink.addColorStop(1,'#32242300');
      c.fillStyle=ink;c.fillRect(-spread,-spread,spread*2,spread*2);
      c.lineCap='round';c.globalAlpha=.54*alpha;
      c.strokeStyle='#302420';c.lineWidth=15*life;
      c.beginPath();c.arc(0,0,spread,.54,4.91);c.stroke();
      c.lineWidth=9*life;c.strokeStyle='#d55f19';
      c.beginPath();c.arc(0,0,spread*.71,-1.08,2.5);c.stroke();
      c.restore();
    }
    for(const [i,leg] of pose.legs.entries()){
      const {x,y}=leg;
      if(leg.contact){
        c.globalAlpha=.52;c.fillStyle='#31241a';
        c.beginPath();c.ellipse(x-9,y+2,48,5,0,0,tau);c.fill();
        if(!lastContacts.has(i)&&travel>0){
          lastContacts.add(i);
          ripples.push({start:strides,x,y});
          for(let n=0;n<17;n++)contact.push({start:strides,x,y,r:1.2+Math.random()**2*6.7,
            speed:90+Math.random()*370,lift:280+Math.random()*875,
            color:n%5===0?'#c74a12':n%4===0?'#faad28':'#25201d'});
        }
      }else lastContacts.delete(i);
    }
    c.restore();
  }
  function droplets(c){
    c.save();
    for(let i=contact.length-1;i>=0;i--){
      const d=contact[i],age=strides-d.start;
      const x=d.x-age*(distance+d.speed),y=d.y-age*d.lift+age*age*2220;
      if(age>.34||y>18||x< -842){contact.splice(i,1);continue}
      c.fillStyle=d.color;c.globalAlpha=.87*(1-age/.34)*clamp((x+842)/270);
      c.beginPath();c.ellipse(x,y,d.r*1.34,d.r,-.57,0,tau);c.fill();
    }
    c.restore();
  }
  function run(travel,art,groundAngle){
    const pose=motion.pose(strides);
    const z=targetSize(art);
    const width=Math.round(z*1824),height=Math.round(z*1344);
    if(drawing.width!==width||drawing.height!==height){
      drawing.width=width;drawing.height=height;
    }
    const xscale=width/1824,yscale=height/1344;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    ctx.setTransform(xscale,0,0,yscale,144*xscale,164*yscale);
    ctx.save();ctx.translate(836,905);ctx.rotate(groundAngle);ctx.scale(.927,.927);
    ground(ctx,pose,travel);render(ctx,pose);droplets(ctx);
    ctx.restore();
  }
  function draw({t,x,y,hot,journey,still,dt,art,ax}){
    if(t===0){
      strides=motion.start;contact.length=0;ripples.length=0;lastContacts.clear();tracking=0;
    }
    const travel=still?0:dt*(1.65-.15*tracking+.24*hot*tracking+.45*journey);
    strides+=travel;
    const path=runInPath(still?Infinity:strides-motion.start,ax,art,distance);
    const {dx,dy,scale,angle,gx,gy,length,u}=path;
    tracking=path.tracking;
    run(travel,art,angle);
    const v=still?0:Math.sin(t*.72);
    const push=1+(hot*.043+.009*v)*tracking+journey*.48;
    const mx=(1.7*x+hot*1.12)*tracking+journey*31;
    const my=(-y*1.36-hot*.94)*tracking-journey*27;
    holder.style.transform='translate(-50%,-50%) translate('+mx+'%,'+my+'%) scale('+push+')';
    horse.style.transformOrigin=(gx*100)+'% '+(gy*150)+'%';
    horse.style.transform='translate('+dx*100+'%,'+dy*150+'%) scale('+scale+')';
    const bx=mx+push*(dx+(gx-.5)*(1-scale))*100;
    const by=my+push*(dy+(gy-1/3)*(1-scale))*150;
    hit.style.transform='translate(-50%,-50%) translate('+bx+'%,'+by+'%) scale('+scale*push+')';
    // 只控制路面笔迹的显隐。马身从第一帧起就是完整画面。
    if(u<1){
      if(trailLength!==length){approachTrail(trail,path);trailLength=length}
      const tip=gx+dx+.32*scale;
      const p=d=>(tip-gx+length+d)*100/(length+.05)+'%';
      trail.style.maskImage='linear-gradient(90deg,transparent '+p(-1.13)+',black '+p(-.62)+',black '+p(-.13)+',transparent '+p(.01)+')';
      trail.style.opacity=1-tracking;
      const edge=(tip+.18667+.48*tracking)*75;
      wash.style.maskImage='linear-gradient(90deg,black '+(edge-9)+'%,transparent '+(edge+1)+'%)';
    }else{
      trail.style.opacity=0;
      wash.style.maskImage='none';
    }
    return {bx,by,scale:push*scale,show:clamp(u*1.68),u,tracking,
      tail:ax+art*(bx*.01-.48*scale*push)};
  }
  draw.settled=()=>{strides=motion.start+5;tracking=1};
  draw.ready=()=>render.ready;
  return draw;
}
