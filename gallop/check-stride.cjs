'use strict';
const {pose,travel}=require('./motion.cjs'),pack=require('./sequence.json');
const assert=require('node:assert/strict'),sharp=require('sharp');
const n=pack.frames.length;
function diff(a,b){
  let d=0;
  for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);
  return d;
}
async function test(){
  assert.deepEqual(pose(0).legs,pose(1).legs);
  const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'horse.js'),'utf8');
  const flight=new Function(code+';return runInPath;')();
  for(const [ax,w] of [[893,598],[191,331],[2050,855],[600,379]]){
    let last=flight(0,ax,w,pack.distance);
    assert(ax/w+last.gx-.5+last.dx+.46*last.scale<0);
    for(let j=1;j<=500;j++){
      const next=flight(j/100,ax,w,pack.distance);
      assert(next.dx+1e-9>=last.dx&&next.dy<=last.dy+1e-9&&next.scale>=last.scale-1e-9);
      assert(next.dx-last.dx<.011&&Math.abs(next.scale-last.scale)<.004);
      last=next;
    }
    assert(Math.abs(last.dx)<1e-6&&Math.abs(last.dy)<1e-6&&last.scale===1);
  }
  let solid=0;
  const contacts=[0,0,0,0],delta=[];
  let last,first,air=0,joints=0;
  for(let i=0;i<n;i++){
    const now=pose(i/n),prev=pose((i-1)/n);
    if(!now.legs.some(l=>l.contact))air++;
    const {data:mask,info:{width:w,height:h}}=await sharp(Buffer.from(pack.frames[i],'base64')).extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
    if(last)delta.push(diff(last,mask));else first=mask;
    last=mask;
    // Flood from the rib cage across painted pixels. Ignore flyaway hairs and flecks.
    const px=([x,y])=>Math.round((x-112)*w/430)+Math.round(y*h/280)*w;
    // 旭日穿过肩颈和腹部时，实墨区域的透明度必须保持为 255。
    for(const [x,y] of [now.hip,now.shoulder,[293,135],[now.neck[0]+18,now.neck[1]+27],
        ...now.legs.flatMap(l=>l.pts.slice(0,3))]){
      for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
        assert.equal(mask[px([x,y])+j*w+k],255,'background bleed at '+[i,x,y].join('/'));
        solid++;
      }
    }
    const q=new Int32Array(w*h),seen=new Uint8Array(w*h);
    let size=1;q[0]=px([285,132]);seen[q[0]]=1;
    for(let k=0;k<size;k++){
      const p=q[k];
      for(let a of [p-1,p+1,p-w,p+w])if(mask[a]>130&&!seen[a]){seen[a]=1;q[size++]=a}
    }
    for(const [k,l] of now.legs.entries()){
      for(const p of l.pts.slice(0,3)){
        assert(seen[px(p)],'detached joint '+[i,k,p].join('/'));joints++;
      }
      const [x,y]=l.pts[3],old=prev.legs[k];
      assert(pack.feet[i][k].contact===l.contact);
      if(l.contact){
        assert.equal(y,k%2?262:256);
        if(!old.contact)contacts[k]++;
        else assert(Math.abs(x-old.pts[3][0]-travel/n)<1e-6);
      }
      for(let j=0;j<4;j++)assert(Math.hypot(...l.pts[j].map((a,b)=>a-old.pts[j][b]))<9);
      assert(Math.abs(l.roll-old.roll)<.2);
    }
  }
  const loop=diff(last,first);
  assert(loop<=1.25*Math.max(...delta));
  assert.deepEqual(contacts,[1,1,1,1]);assert(air>0);
  console.log({frames:n,solid,joints,contacts,air,loop,otherDeltas:[Math.min(...delta),Math.max(...delta)]});
}
test().catch(e=>{console.error(e);process.exitCode=1});
