// Whole silhouette painter. Distances, pigmentation and dry-brush grain are continuous
// across the breast, shoulders, hip, elbow, stifle, hocks and cannons.
const {pose,mix,tau,clamp,ease}=require('./motion.cjs');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const R=3.5,W=1505,H=980,left=112;
const A=(p,x,y)=>[p[0]+x,p[1]+y],L=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)];
const plate=()=>createCanvas(W,H);
function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const random=rng(68123);
const hash=Float32Array.from({length:256*256},()=>random()*2-1);
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y);
 const u=(x-i)*(x-i)*(3-2*(x-i)),v=(y-j)*(y-j)*(3-2*(y-j));
 const a=(j&255)<<8,b=((j+1)&255)<<8,c=i&255,d=(i+1)&255;
 return mix(mix(hash[a+c],hash[a+d],u),mix(hash[b+c],hash[b+d],u),v);
}
function newField(){
 const ink=new Float32Array(W*H),shade=new Float32Array(W*H);
 function clear(){ink.fill(-1100);shade.fill(0)}
 // A pressure stroke can contribute to the outline or only to the concentration of ink.
 function stroke(P,Q,r,q=r,soft=3,mode=0){
   const dx=Q[0]-P[0],dy=Q[1]-P[1],length=Math.hypot(dx,dy)||.00001;
   const ux=dx/length,uy=dy/length,dr=(q-r)/length;
   const factor=dr/(Math.sqrt(Math.max(.08,1-dr*dr)));
   const m=Math.max(q,r)+soft+2;
   const lo=Math.max(0,Math.floor((Math.min(P[0],Q[0])-left-m)*R));
   const hi=Math.min(W,Math.ceil((Math.max(P[0],Q[0])-left+m)*R));
   const top=Math.max(0,Math.floor((Math.min(P[1],Q[1])-m)*R));
   const end=Math.min(H,Math.ceil((Math.max(P[1],Q[1])+m)*R));
   for(let y=top;y<end;y++){
     const yy=y/R-P[1];
     for(let x=lo;x<hi;x++){
       const xx=x/R+left-P[0],k=y*W+x;
       const along=xx*ux+yy*uy,across=xx*uy-yy*ux;
       let t=along+Math.abs(across)*factor;
       t=t<0?0:t>length?length:t;
       const u=along-t,rad=r+t*dr;
       const D=rad-Math.sqrt(across*across+u*u);
       if(mode){
         if(D>0)shade[k]+=mode*ease(D/(rad*.93));
       }else{
         const prev=ink[k],delta=soft-Math.abs(D-prev);
         ink[k]=Math.max(D,prev)+(delta>0?.25*delta*delta/soft:0);
       }
     }
   }
 }
 function oval(P,rx,ry,angle,soft=4,mode=0){
   const rad=Math.max(rx,ry)+soft+2,x0=P[0],y0=P[1],ca=Math.cos(angle),sa=Math.sin(angle);
   const low=Math.max(0,Math.floor((x0-left-rad)*R)),high=Math.min(W,Math.ceil((x0-left+rad)*R));
   const start=Math.max(0,Math.floor((y0-rad)*R)),end=Math.min(H,Math.ceil((y0+rad)*R));
   for(let j=start;j<end;j++){
     const dy=j/R-y0;
     for(let i=low;i<high;i++){
       const dx=i/R+left-x0,u=(dx*ca+dy*sa)/rx,v=(dy*ca-dx*sa)/ry;
       const f=1-Math.sqrt(u*u+v*v),index=j*W+i;
       if(mode){if(f>0)shade[index]+=mode*ease(f);continue}
       const D=f*Math.min(rx,ry),prev=ink[index],delta=soft-Math.abs(D-prev);
       ink[index]=Math.max(D,prev)+(delta>0?.25*delta*delta/soft:0);
     }
   }
 }
 const wash=(a,b,r,q,s)=>stroke(a,b,r,q,1,s);
 function limb(leg,root){
   const [joint,knee,ankle,toe]=leg.pts;
   const fw=leg.front,m=leg.near?1.123:1.02;
   // Broaden the upper limb into the moving torso before narrowing to the joint.
   const base=L(root,joint,.32);
   stroke(root,base,(fw?23:28)*m,(fw?19.2:23)*m,10);
   stroke(base,joint,(fw?18:22)*m,(fw?10.2:12)*m,7);
   const mid=L(joint,knee,.33),sh=L(joint,knee,.8);
   stroke(joint,mid,(fw?11:13)*m,(fw?9:10.6)*m,4.2);
   stroke(mid,sh,(fw?9:10.3)*m,5.4*m,3);
   stroke(sh,knee,5.3*m,5.7*m,2);
   oval(knee,6.35*m,6.55*m,.17,1.8);
   const thin=L(knee,ankle,.52);
   stroke(knee,thin,5.15*m,3.45*m,1.7);
   stroke(thin,ankle,3.45*m,4.4*m,1.35);
   oval(ankle,5.6*m,5.4*m,.15,1.8);
   const v=[toe[0]-ankle[0],toe[1]-ankle[1]],len=Math.hypot(...v)||1;
   const nx=v[0]/len,ny=v[1]/len;
   
   let angle=Math.atan2(-nx,ny)-.48;
   if(angle< -Math.PI)angle+=tau;
   angle=Math.max(-2.12,Math.min(1.25,angle))*leg.roll;
   const grade=leg.near?262:256;
   const off=Math.max(0,toe[1]+8.5*Math.abs(Math.sin(angle))-grade);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   function hoof(x,y){return A(toe,ca*x-sa*y,sa*x+ca*y-off)}
   const heel=hoof(2,-8.3);
   stroke(ankle,L(ankle,heel,.51),4.3*m,3.55*m,1.1);
   stroke(L(ankle,heel,.51),heel,3.55*m,4.6*m,1.45);
   stroke(hoof(-2,-5.9),hoof(3.25,-5.9),3.85*m,4.6*m,1);
   stroke(hoof(-5.9,-2.15),hoof(5.05,-2.15),2.65*m,2.7*m,1.8);
   stroke(hoof(-4.9,-2.35),hoof(-1,-7),2.45*m,2.83*m,1.4);
   wash(hoof(-6,-3),hoof(-3,-8),1.28,1.7,58);
   wash(A(knee,2,0),A(ankle,2,0),2.4,1.9,28);
   wash(A(mid,-3,0),A(knee,-1,-3),4.3,2.3,36);
   wash(base,mid,14,7,-32);
   wash(knee,ankle,6,6,-13);
   wash(A(ankle,-2,0),heel,1.5,1.15,44);
 }
 function field(g,pose,far){
   clear();
   const {shoulder:S,hip:B,withers:F,neck:N,belly:Y,legs}=pose;
   const [ex,ey]=N;
   const frontRoot=leg=>A(S,(leg.pts[0][0]-250)*.31+(leg.near?0:5),2);
   const backRoot=leg=>A(B,(leg.pts[0][0]-361)*.16,3);
   if(!far){
     const elbow=legs[3].pts[0],stifle=legs[1].pts[0];
     const low=[S[0]+26,Y-24],rump=A(B,-4,-6);
     const T=A(N,25,34);
     // Neck, ribcage, pectorals, loin, pelvic girdle and the two limbs share one field.
     const barrel=[292+(S[0]-237)*.45,Y-39];
     oval(barrel,54,38,-.18,6);
     oval(A(barrel,15,-11),56,25,-.12,6);
     oval(A(B,-31,-1),35,29,-.21,6);
     oval(B,38.6,37,.08,6);
     oval(L(B,stifle,.37),29,30,.03,6);
     oval(L(S,F,.37),34,39,.2,7);
     oval(A(S,4,1),27,32,.04,7);
     oval(A(low,1,-7),29,28,.13,5);
     oval(A(F,7,10),23,17,.08,5);
     stroke(T,A(F,-8,20),22.8,30,8);
     stroke(A(N,12,13),T,16,23,6);
     stroke(A(N,17,18),A(S,0,-5),17,20,5);
     stroke(A(N,7,14),A(N,-1,29),12,12,2);
     stroke(A(N,0,19),A(N,-9,25),15,12,4);
     limb(legs[1],backRoot(legs[1]));
     limb(legs[3],frontRoot(legs[3]));
     // Broad wet washes follow the spine and belly. The short marks identify the muscles,
     // and travel with the shoulder and hip rather than sliding over the outline.
     oval(A(barrel,4,10),68,43,-.27,1,76);
     oval(A(barrel,8,24),55,30,-.18,1,50);
     oval(A(B,-27,1),29,28,-.08,1,59);
     oval(A(B,13,1),30,24,-.87,1,42);
     oval(A(B,2,2),23,18,-.84,1,-25);
     oval(A(S,2,0),30,34,.55,1,33);
     oval(A(S,12,-12),17,42,.55,1,35);
     wash(A(F,-5,-1),A(S,-5,17),9,14,-28);
     wash(A(F,14,7),A(S,5,20),13,6,39);
     wash(A(F,1,18),A(elbow,3,-8),9,3,25);
     wash(A(B,24,-19),A(stifle,12,-8),12,7,41);
     wash(A(B,-16,-27),A(stifle,-3,-6),11,8,-19);
     wash(A(B,-29,-22),A(B,-10,-31),7,3.5,36);
     wash(A(B,-26,-19),A(B,-12,-22),6.6,3,26);
     wash(A(N,14,23),A(S,13,-24),10,11,59);
     wash(A(N,11,31),A(S,-8,-14),5,6,39);
     wash(A(S,-14,-13),A(S,-20,6),6,1.4,46);
     wash(A(F,16,-1),A(F,36,6),2.8,4.5,58);
   }else{
     limb(legs[0],backRoot(legs[0]));
     limb(legs[2],frontRoot(legs[2]));
   }
   const pix=g.createImageData(W,H),pixels=pix.data;
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const k=j*W+i,d=ink[k];
     if(d< -2)continue;
     const x=i/R+left,y=j/R;
     const u=x-B[0],v=y-Y+(B[1]-S[1])*.12;
     const layer=noise(.16*u,.18*v);
     const fuzz=noise(i*.83,j*.82),medium=noise(u*.62,v*.6);
     const f=d+.27*medium+.28*fuzz+.37*layer;
     if(f<-.42)continue;
     const a=clamp((f+.42)*1.89);
     const cloud=noise(u*.047+v*.018,v*.049);
     const moisture=noise((x*.091-y*.038),v*.079+u*.029)*.54+.46*cloud;
     const tone=clamp((y-Y+27)/55);
     const gray=shade[k]+(far?51:36)-tone*19+moisture*(far?39:56)+
       layer*21+medium*9+fuzz*6+Math.max(0,2.1-f)*9;
     // 远腿的淡墨直接画在纸色上，保证躯干和四肢不受背后景物染色。
     const dry=Math.max(13,Math.min(250,gray));
     const value=far?mix(dry,229,.13):dry;
     const l=4*k;
     pixels[l]=value+2;pixels[l+1]=value;pixels[l+2]=value-1;
     pixels[l+3]=a*255;
   }
   g.putImageData(pix,0,0);
 }
 return field;
}
function renderer(image){
 const tissue=newField(),lit=plate(),fog=plate(),out=plate();
 const bg=fog.getContext('2d'),fg=lit.getContext('2d'),c=out.getContext('2d');
 // Keep the original horse's expression, drawn as a single moving profile.
 const profile=createCanvas(365,292),face=profile.getContext('2d');
 face.save();face.translate(-1064,0);
 face.clip(new Path2D('M1064 -5H1426V281L1131 255L1109 157L1064 98Z'));
 face.drawImage(image,0,0);face.restore();
 face.globalCompositeOperation='destination-in';
 const join=face.createLinearGradient(34,27,88,31);
 join.addColorStop(0,'#0000');join.addColorStop(1,'#000');
 face.fillStyle=join;face.fillRect(0,0,365,292);
 const dissolve=face.createLinearGradient(100,72,33,130);
 dissolve.addColorStop(0,'#000');dissolve.addColorStop(1,'#0000');
 face.fillStyle=dissolve;face.fillRect(0,0,365,292);
 face.globalCompositeOperation='source-atop';
 const wet=face.createLinearGradient(85,40,303,173);
 wet.addColorStop(0,'#131115b8');wet.addColorStop(.62,'#16151a70');wet.addColorStop(1,'#100f0e0d');
 face.fillStyle=wet;face.fillRect(0,0,365,292);
 function brush(p,q,u,v,r0,r1,color,alpha){
   const dx=v[0]-p[0],dy=v[1]-p[1],d=Math.hypot(dx,dy)||1;
   const n=(p,t)=>A(p,-dy/d*t,dx/d*t);
   c.fillStyle=color;c.globalAlpha=alpha;
   c.beginPath();c.moveTo(...n(p,-r0*.6));
   c.bezierCurveTo(...n(q,-r0),...n(u,-r1),...v);
   c.bezierCurveTo(...n(u,r1),...n(q,r0),...n(p,r0*.6));
   c.closePath();c.fill();
 }
 function flow(m,hind){
   const {neck:N,hip:B,withers:F,a}=m;
   const rand=rng(hind?98:318);
   const origin=hind?A(B,22,-20):A(N,4,4);
   const length=hind?118:99;
   c.save();
   for(let i=0;i<(hind?116:164);i++){
     const u=rand(),w=rand(),d=rand(),f=rand(),shape=(i%7)*.13;
     const pulse=Math.sin(a-.81-shape),ripple=Math.sin(a-1.83-shape);
     const root=hind?A(origin,u*6,vary(u,9)):L(origin,A(F,-8,7),u*.97);
     const spread=hind?u*27-12+24*(f-.5):(u-.65)*29+16*(f-.5);
     const knot=1.7*Math.sin(12*u+3*f);
     const twist=Math.sin(a-2.83+f+u*2)*14;
     const reach=length*(.62+d*.45)*(hind?1:1-.31*u);
     const stem=hind?A(root,27+10*w,-14+spread*.7+9*pulse+knot*4):A(root,13+u*7,-10-17*w+6*pulse+knot*4);
     const bend=hind?A(root,56+10*u,50+spread+33*ripple+twist):A(root,42+8*u,6+spread+11*ripple+knot*7);
     const end=hind?A(root,reach,20+spread+25*ripple+24*(w-.4)+twist):
       A(root,reach,-13+spread+10*Math.sin(a-2.43-shape)+15*(w-.4)+twist*.6);
     const thick=i%6===0;
     // The fine strands drift farther than dense groups of wet hair.
     if(thick && !hind)end[1]=Math.max(end[1]+5,13);
     if(thick && hind)end[0]-=5;
     const size=thick?3.1+4.3*f:.14+2.6*f*f;
     const shade=i%13===0?'#b2aaa0':i%4===1?'#56514c':'#151417';
     brush(root,stem,bend,end,size,size*(thick?.59:.27),shade,(thick?.68:.48)*(1-.6*d));
   }
   for(let i=0;i<25;i++){
     const u=rand(),e=rand();
     const root=hind?A(origin,2,2*u):L(origin,F,u*.84);
     const q=hind?A(root,43,-15-15*u):A(root,25,-18-18*u);
     const bend=A(root,length*.65,-16+32*e+Math.sin(a-1.57)*16);
     const end=A(root,length*(1.0+.12*e),hind?20+Math.sin(a-1.8)*30+19*e:-17+19*e+10*Math.sin(a-u));
     brush(root,q,bend,end,.57,.31,'#231e20',.38);
   }
   c.restore();
 }
 function vary(u,d){return (u-.5)*d}
// Pigment streaks gathered along bony landmarks and directions of muscle tension.
 function accents(m){
   const {hip:B,shoulder:S,withers:F,neck:N,legs,belly:Y}=m;
   const D=legs[1].pts[0],E=legs[3].pts[0],M=[294,Y-5];
   const r=rng(7399);
   c.save();
   function mark(p,q,t,e,width,strength,dark=false){
     const color=dark?'#100e0e':'#efeae4';
     strength*=dark?.66:.231;
     brush(p,q,t,e,width*.4,width*.57,color,.28*strength);
     for(let j=0;j<24;j++){
       const k=r()-.5,x=width*k*(r()*2-.75),y=width*k*1.22;
       const a=A(p,.38*x,.45*y),b=A(q,x,y),u=A(t,1.3*x,.88*y),v=A(e,x*.6,y*.27);
       brush(L(a,b,.64*r()),b,u,L(v,u,.62*r()**2),.08+.51*r(),.15+r()*.8,color,strength*(r()**2+.12)*.69);
     }
   }
   mark(A(N,1,9),A(N,24,3),A(F,-29,-6),A(F,12,2),9,.35,true);
   mark(A(N,5,13),A(N,27,10),A(F,-27,-4),A(F,5,1),2,.58);
   mark(A(N,3,32),A(N,15,31),A(S,-26,-20),A(S,-17,6),4,.31);
   mark(A(N,8,26),A(N,15,24),A(F,-33,9),A(F,-6,20),11,.45,true);
   mark(A(F,2,-4),A(F,31,8),A(M,18,-74),A(B,-14,-30),5,.33);
   mark(A(B,-20,-28),A(B,-5,-35),A(B,21,-37),A(B,29,-17),5,.45);
   mark(A(B,-23,-25),A(B,-12,-5),A(B,-18,3),A(D,-9,5),11,.58,true);
   mark(A(B,-11,-19),A(B,14,-35),A(B,40,2),A(D,8,8),13,.26,true);
   mark(A(B,10,-20),A(B,25,-13),A(B,33,9),A(D,5,12),4.4,.23);
   mark(A(B,-22,-15),A(B,-9,-2),A(B,-25,10),A(D,-9,-1),4,.4);
   mark(A(F,0,-6),A(F,12,-2),A(S,26,1),A(E,8,8),15,.36,true);
   mark(A(F,12,-2),A(F,20,8),A(S,35,-7),A(E,12,-3),6,.25);
   mark(A(S,-20,-22),A(S,-33,-4),A(S,-17,30),A(E,-1,2),6,.58);
   mark(A(S,-19,4),A(S,-14,20),A(S,2,19),A(E,-6,0),7,.45,true);
   mark(A(S,-4,-22),A(S,9,-42),A(S,25,-35),A(F,13,5),14,.48,true);
   mark(A(S,-6,-19),A(S,6,-35),A(S,12,-34),A(F,7,7),4,.25);
   mark(A(S,20,18),A(M,-6,1),A(M,20,3),A(B,-29,6),10,.46);
   mark(A(S,17,18),A(M,-4,-8),A(M,22,5),A(B,-30,8),5,.24,true);
   mark(A(M,-17,-28),A(M,5,-57),A(M,27,-55),A(B,-26,-13),14,.29,true);
   c.restore();
 }
 function draw(time){
   const m=pose(time);
   tissue(bg,m,true);tissue(fg,m,false);
   c.resetTransform();c.clearRect(0,0,W,H);
   c.drawImage(fog,0,0);
   c.setTransform(R,0,0,R,-left*R,0);
   flow(m,true);flow(m,false);
   c.resetTransform();c.drawImage(lit,0,0);
   c.setTransform(R,0,0,R,-left*R,0);
   accents(m);c.save();c.translate(...m.neck);c.scale(-.247,.247);c.rotate(m.angle*Math.PI/180);
   c.drawImage(profile,-126,-81);c.restore();
   return out;
 }
 return draw;
}
module.exports={renderer,W,H,R,left};
