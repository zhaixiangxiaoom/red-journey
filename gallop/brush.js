// 纸上飞白和渗开的墨点。随机数固定，重播和调整窗口时笔画形状不变。
function inkTools(c,seed=21) {
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function splash(x,y,r,color,alpha){
    c.fillStyle=color;c.globalAlpha=alpha;
    const steps=7+Math.ceil(r*1.1),ecc=.68+.45*rnd();
    c.beginPath();
    for(let k=0;k<steps;k++){
      const theta=2*Math.PI*k/steps,rad=r*(.79+.41*rnd());
      c.lineTo(x+rad*Math.cos(theta),y+rad*Math.sin(theta)*ecc);
    }
    c.closePath();c.fill();
  }
  // 一束笔锋沿着二次曲线运动，随提按逐渐分叉。
  function brush(x1,y1,x2,y2,arc,thick,color,alpha,count=116){
    const len=Math.hypot(x2-x1,y2-y1),dx=(y1-y2)/len,dy=(x2-x1)/len;
    c.strokeStyle=color;c.lineCap='round';
    for(let n=0;n<count;n++){
      const offset=rnd()-.5, bend=arc*(.72+.56*rnd()),wave=rnd()*6.28;
      const begin=rnd()**3*.23,end=1-rnd()**1.9*.36-Math.abs(offset)*.15;
      const opacity=alpha*(.15+.85*rnd())*(n%8===0?.38:1);
      c.globalAlpha=opacity;
      c.lineWidth=thick*(n%8===0?.095:.005+.023*rnd())+.3;
      c.beginPath();
      for(let k=0;k<=48;k++){
        const t=begin+(end-begin)*k/48;
        const pressure=Math.sin(t**.78*Math.PI);
        const cross=(offset*thick*(.14+.86*pressure)+bend*4*t*(1-t)+Math.sin(wave+15*t)*thick*.026+(rnd()-.5)*1.7);
        const x=x1+(x2-x1)*t+dx*cross,y=y1+(y2-y1)*t+dy*cross;
        if(!k||rnd()<.05)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.stroke();
    }
  }
  return {rnd,brush,splash};
}
function paintRidge(canvas){
  canvas.width=1920;canvas.height=528;
  const c=canvas.getContext('2d');
  c.scale(1.2,1.2);
  // 以马图的左上角为原点，长边为 1200。
  c.translate(224,-472);
  const {rnd,brush,splash}=inkTools(c);
  brush(-211,889,909,678,-33,72,'#9a6852',.10,140);
  brush(-136,845,1079,638,-4,96,'#423a34',.14,137);
  brush(-138,862,901,688,15,28,'#393028',.26,87);
  brush(-163,848,653,731,7,19,'#17191b',.53,85);
  brush(12,817,398,744,-9,31,'#131717',.51,79);
  brush(89,874,1250,584,38,18,'#e85616',.45,84);
  brush(84,887,1346,578,38,10,'#d99b35',.62,48);
  brush(467,791,1292,569,30,8,'#fff0ad',.64,36);
  for(let i=0;i<620;i++){
    const u=rnd()**1.85;
    const x=u*1140-36, y=815-u*193+(rnd()-.53)*154*rnd()**.72;
    const radius=(.52+6.4*rnd()**6)*(1-u*.65);
    splash(x,y,radius,['#282524','#6a4731','#cc5315','#f9b355','#151818'][i%5],.19+rnd()*.57);
  }
  for(let i=0;i<112;i++){
    const t=rnd()**2,x=86-175*t+(rnd()-.5)*118,y=789-179*t+(rnd()-.62)*66;
    splash(x,y,(1.43-t)*(.48+5*rnd()**3),i%6?'#292322':'#d05224',.31+rnd()*.6);
  }
}
// 扫墨过场单独覆盖整张画，在切换路由的瞬间遮住两个场景的接缝。
function inkCurtain(overlay){
  const el=overlay.querySelector('canvas');
  if(!el.width||el.width!==2000){
    el.width=2000;el.height=1040;
    const c=el.getContext('2d'),{rnd,brush,splash}=inkTools(c,654);
    const grad=c.createLinearGradient(0,0,1980,0);
    grad.addColorStop(0,'#fff2da');grad.addColorStop(.52,'#fff1d9');
    grad.addColorStop(.65,'#f6b352');grad.addColorStop(.78,'#db4814');grad.addColorStop(1,'#ad2b12');
    c.fillStyle=grad;
    c.beginPath();c.moveTo(0,0);
    for(let y=0;y<=1060;y+=8)c.lineTo(1770-.39*y+rnd()*58+26*Math.cos(.024*y),y);
    c.lineTo(0,1060);c.fill();
    for(let k=0;k<49;k++){
      const y=k*26-80,x=1980-.4*y;
      brush(x-780,y-140,x,y,-12,42+51*rnd(),['#ad3215','#cf3211','#ff9318','#b72c13'][k%4],.74,40);
    }
    for(let i=0;i<560;i++){
      const y=1040*rnd();splash(1740-.39*y+240*rnd(),y,rnd()**4*13+1,'#c44011',.62);
    }
  }
  overlay.animate([
    {opacity:0,transform:'translateX(-221%)',offset:0},
    {opacity:1,transform:'translateX(-207%)',offset:.19},
    {opacity:1,transform:'translateX(-7%)',offset:.56},
    {opacity:1,transform:'translateX(0)',offset:.64},
    {opacity:0,transform:'translateX(0)',offset:1}
  ],{duration:1310,easing:'linear'});
}
