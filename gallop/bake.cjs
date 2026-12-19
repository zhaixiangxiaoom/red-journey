'use strict';
const {renderer,W,H,R,left}=require('./paint.cjs');
const {pose,travel}=require('./motion.cjs');
const {loadImage}=require('@napi-rs/canvas'),sharp=require('sharp');
const fs=require('node:fs'),path=require('node:path');
const file=n=>path.join(__dirname,n);
const F=4.12,O=327,ground=262,N=80;
async function bake(){
  const draw=renderer(await loadImage(file('ink-horse.png')));
  const pack={frames:[],feet:[],distance:travel*F,
    rect:[(left-O)*F,-ground*F,W/R*F,H/R*F],opening:60};
  const w=860,h=560;
  for(let i=0;i<N;i++){
    const phase=i/N;
    const ctx=draw(phase).getContext('2d');
    const rgba=Buffer.from(ctx.getImageData(0,0,W,H).data.buffer);
    const small=await sharp(rgba,{raw:{width:W,height:H,channels:4}})
       .resize(w,h).raw().toBuffer();
    // 在浓密的鬃尾和面部笔触下面留一层中性纸色。保留细丝、飞白与抗锯齿边缘。
    const paper=[207,204,197];
    for(let j=0;j<small.length;j+=4){
      const a=small[j+3]/255;
      if(a===0||a===1)continue;
      const t=Math.min(1,a/.68);
      const dense=t*t*(3-2*t);
      const solid=a+(1-a)*dense;
      const ink=a/solid;
      for(let k=0;k<3;k++)small[j+k]=Math.round(small[j+k]*ink+paper[k]*(1-ink));
      small[j+3]=Math.round(255*solid);
    }
    const image=await sharp(small,{raw:{width:w,height:h,channels:4}})
       .webp({quality:88,alphaQuality:100,effort:4}).toBuffer();
    pack.frames.push(image.toString('base64'));
    pack.feet.push(pose(phase).legs.map(({pts,contact})=>({
      contact,x:+((O-pts[3][0])*F).toFixed(3),y:+((pts[3][1]-ground)*F).toFixed(3)
    })));
    if((i+1)%20===0)console.log(i+1,'of',N);
  }
  fs.writeFileSync(file('sequence.json'),JSON.stringify(pack));
  console.log('sequence.json',fs.statSync(file('sequence.json')).size,'bytes');
}
bake().catch(e=>{console.error(e);process.exitCode=1});
