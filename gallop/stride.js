// 每一帧是整匹马的透明水墨画，落蹄和地面反馈共用帧号。
function horseMotion(){
  const pack=/* FRAMES */null;
  const count=pack.frames.length,wrap=t=>t-Math.floor(t);
  const start=pack.opening/count;
  function pose(t){
    const index=Math.round(wrap(t)*count)%count;
    return {index,legs:pack.feet[index]};
  }
  return {pack,wrap,pose,start,distance:pack.distance,tau:Math.PI*2};
}
function paintGallop(motion,wake){
  const {frames,rect,opening}=motion.pack;
  const frameset=new Array(frames.length);
  let settled=0;
  function render(ctx,{index}){
    const image=frameset[index]||frameset[opening];
    if(!image)return;
    ctx.save();ctx.scale(-1,1);
    ctx.drawImage(image,...rect);
    ctx.restore();
  }
  render.ready=false;
  function finish(){
    if(++settled!==frames.length)return;
    // 如果个别图片没有解码成功，取时间上最接近的一帧，保持其余步幅连续。
    const valid=frameset.slice();
    for(let i=0;i<frames.length;i++){
      for(let n=1;!frameset[i]&&n<=frames.length/2;n++){
        frameset[i]=valid[(i+n)%frames.length]||valid[(i+frames.length-n)%frames.length];
      }
    }
    render.ready=true;
    wake();
  }
  for(let j=0;j<frames.length;j++){
    const i=(j+opening)%frames.length;
    const image=new Image();
    image.decoding='async';
    image.onload=async()=>{
      try{if(image.decode)await image.decode()}catch{}
      frameset[i]=image;
      finish();
    };
    image.onerror=finish;
    image.src='data:image/webp;base64,'+frames[i];
  }
  return render;
}
